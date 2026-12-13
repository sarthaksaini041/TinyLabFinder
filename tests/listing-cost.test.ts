import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_COSTS, boundedCostInput, budgetDelta, listingPriceCap, partsBudget, partsBreakEven, readCost, summarizeListing } from "../lib/listing-cost";

test("listing amounts distinguish unknown costs, explicit zero and invalid formats", () => {
  assert.deepEqual(readCost(" "), { status: "blank" });
  assert.deepEqual(readCost("0"), { status: "valid", units: 0 });
  assert.deepEqual(readCost(" 149,95 "), { status: "valid", units: 14995 });
  assert.deepEqual(readCost("0.1"), { status: "valid", units: 10 });
  for (const value of ["-3", "1e3", "1,200", "1,200.05", "£10", "Infinity", "00000000", "10000000", "0.001"]) {
    assert.deepEqual(readCost(value), { status: "invalid" }, value);
  }
});

test("listing subtotals never assume unknown costs are zero or report a total for an invalid amount", () => {
  const partial = summarizeListing({ ...EMPTY_COSTS, price: "100", parts: "19.07" });
  assert.deepEqual(partial, { unknown: ["shipping", "fees"], invalid: [], subtotal: 11907, total: null });
  assert.equal(summarizeListing({ ...EMPTY_COSTS, shipping: "0" }).subtotal, null);
  const complete = { price: "99.99", shipping: "0.01", parts: "0", fees: "0" };
  assert.equal(summarizeListing(complete).total, 10000);
  assert.equal(summarizeListing({ ...complete, fees: "unknown" }).total, null);
  assert.equal(summarizeListing({ ...complete, fees: "unknown" }).subtotal, null);
});

test("all-in budget gives an inclusive price cap before the sticker price is known", () => {
  const listing = { ...EMPTY_COSTS, shipping: "12,50", parts: "19.99", fees: "7.51" };
  assert.deepEqual(listingPriceCap("150", listing), { kind: "ready", maxPrice: 11000 });
  assert.deepEqual(listingPriceCap("40", listing), { kind: "ready", maxPrice: 0 });
  assert.equal(summarizeListing({ ...listing, price: "110" }).total, 15000);
  assert.equal(summarizeListing({ ...listing, price: "110.01" }).total, 15001);
  assert.deepEqual(listingPriceCap("0",{ ...listing, fees:"0", shipping:"0", parts:"0" }), { kind: "ready", maxPrice: 0 });
});

test("budget never treats missing costs as free, but can prove a known overrun", () => {
  assert.deepEqual(listingPriceCap("10", { ...EMPTY_COSTS, shipping:"9.99" }), { kind: "unknownExtra" });
  assert.deepEqual(listingPriceCap("10", { ...EMPTY_COSTS, shipping:"10.01" }), { kind: "over", minimumOver: 1 });
  assert.deepEqual(listingPriceCap("10", { ...EMPTY_COSTS, shipping:"11", fees:"oops" }), { kind: "invalidExtra" });
  assert.deepEqual(listingPriceCap("bogus", EMPTY_COSTS), { kind: "invalid" });
  assert.deepEqual(listingPriceCap("", EMPTY_COSTS), { kind: "blank" });
});

test("listing budget feedback only proves headroom when all costs are known", () => {
  const all = { price:"99.99", shipping:"0.01", parts:"0", fees:"0" };
  assert.deepEqual(budgetDelta("100", all), { remaining:0, incomplete:false });
  assert.deepEqual(budgetDelta("100,01", all), { remaining:1, incomplete:false });
  assert.deepEqual(budgetDelta("99.99", all), { remaining:-1, incomplete:false });
  assert.deepEqual(budgetDelta("0", { ...all, price:"0", shipping:"0" }), { remaining:0, incomplete:false });
  assert.deepEqual(budgetDelta("99.99", { ...all, parts:"" }), { remaining:-1, incomplete:true });
  assert.equal(budgetDelta("100", { ...all, parts:"" }), null);
  assert.equal(budgetDelta("101", { ...all, parts:"" }), null);
  assert.equal(budgetDelta("0", { ...all, price:"" }), null);
  assert.equal(budgetDelta("", all), null);
  assert.equal(budgetDelta("bad", all), null);
  assert.equal(budgetDelta("1", { ...all, parts:"bad" }), null);
});

test("pasted listing and budget amounts retain exact cents or remain invalid", () => {
  for (const spaces of [5, 60, 300]) {
    const raw = " ".repeat(spaces) + "1234567.89";
    assert.deepEqual(readCost(boundedCostInput(raw)), {status: "valid", units: 123456789});
  }
  for (const raw of ["100.00" + " ".repeat(9) + "5", "100.00" + " ".repeat(300) + "5", "9".repeat(400)]) {
    assert.equal(readCost(boundedCostInput(raw)).status, "invalid");
    assert.ok(boundedCostInput(raw).length <= 64);
  }
});

test("shipping and budget accept fractional currency without a leading zero, but not grouped digits", () => {
  const listing = { price: "100", shipping: ".50", parts: "0", fees: ",5" };
  assert.equal(summarizeListing(listing).total, 10100);
  assert.deepEqual(listingPriceCap(",99", listing), { kind: "over", minimumOver: 1 });
  for (const value of [",", ".", ",500", ".001", "1,000"]) assert.equal(readCost(value).status, "invalid");
});

test("parts break-even uses landed costs in either order, including zero and negative margins", () => {
  const bare = { price: "100", shipping: "8,25", parts: "", fees: ".50" };
  const a = summarizeListing(bare);
  const complete = (price: string) => summarizeListing({ price, shipping: "0", parts: "0", fees: "0" });
  assert.deepEqual(partsBreakEven(a, complete("150")), { name: "A", difference: 4125 });
  assert.deepEqual(partsBreakEven(complete("150"), a), { name: "B", difference: 4125 });
  assert.deepEqual(partsBreakEven(a, complete("108.75")), { name: "A", difference: 0 });
  assert.deepEqual(partsBreakEven(a, complete("108.74")), { name: "A", difference: -1 });
  assert.equal(summarizeListing({ ...bare, parts: "41.25" }).total, complete("150").total);
  assert.equal(partsBreakEven(complete("100"), complete("150")), null);
  assert.equal(partsBreakEven(a, a), null);
  for (const change of [{ price: "" }, { shipping: "" }, { fees: "" }, { parts: "1,000" },
      { parts: "0", shipping: "" }, { price: "bad" }]) {
    assert.equal(partsBreakEven(summarizeListing({ ...bare, ...change }), complete("150")), null);
  }
});

test("a single barebones listing gives an inclusive parts allowance without treating unknown costs as free", () => {
  const bare = { price: "100", shipping: "8,25", parts: "", fees: ".50" };
  assert.equal(partsBudget("150", bare), 4125);
  assert.equal(partsBudget("108.75", bare), 0);
  assert.equal(partsBudget("108.74", bare), null);
  assert.equal(partsBudget("0", { price: "0", shipping: "0", parts: "", fees: "0" }), 0);
  for (const budget of ["", "1,000", "-1"]) assert.equal(partsBudget(budget, bare), null);
  for (const change of [{ price: "" }, { fees: "" }, { shipping: "" }, { shipping: "oops" },
      { price: "100.001" }, { parts: "0" }, { parts: "bad" }]) {
    assert.equal(partsBudget("150", { ...bare, ...change }), null);
  }
  assert.deepEqual(budgetDelta("150", { ...bare, parts: "41.25" }), { remaining: 0, incomplete: false });
  assert.deepEqual(budgetDelta("150", { ...bare, parts: "41.26" }), { remaining: -1, incomplete: false });
});
