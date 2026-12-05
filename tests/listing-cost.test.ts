import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_COSTS, readCost, summarizeListing } from "../lib/listing-cost";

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
