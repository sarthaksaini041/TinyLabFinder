import assert from "node:assert/strict";
import { test } from "node:test";
import { planMemory } from "../lib/vm-plan";

const exact = { host: "16", reserve: "4096", existing: "4096", each: "2048", count: "4" };
test("a larger host reserve changes whole-guest capacity, never rounding up", () => {
  assert.deepEqual(planMemory(exact), { kind: "ready", required: 16384, remaining: 0, capacity: 4, belowMinimum: false });
  assert.deepEqual(planMemory({ ...exact, reserve: "4097" }), { kind: "ready", required: 16385, remaining: -1, capacity: 3, belowMinimum: false });
  assert.deepEqual(planMemory({ ...exact, reserve: "16384" }), { kind: "ready", required: 28672, remaining: -12288, capacity: 0, belowMinimum: false });
});
test("blank differs from no existing guests, invalid entries suppress stale plans", () => {
  assert.equal(planMemory({ ...exact, existing: "" }).kind, "incomplete");
  assert.equal(planMemory({ ...exact, existing: "0" }).capacity, 6);
  assert.equal(planMemory({ ...exact, reserve: "1024" }).belowMinimum, true);
  assert.equal(planMemory({ ...exact, reserve: "1907" }).belowMinimum, true);
  assert.equal(planMemory({ ...exact, reserve: "1908" }).belowMinimum, false);
  for (const each of ["1,000", "-1", "0", ".5", "1e3", "12345678"]) {
    assert.deepEqual(planMemory({ ...exact, each }), { kind: "invalid", invalid: ["each"] });
  }
});

test("plan before choosing a listing: a single MiB above the boundary changes the example", () => {
  const buy = { ...exact, host: "" };
  assert.deepEqual(planMemory(buy), { kind: "size", required: 16384, minGiB: 16, example: 16, belowMinimum: false });
  assert.deepEqual(planMemory({ ...buy, reserve: "4097" }), { kind: "size", required: 16385, minGiB: 17, example: 32, belowMinimum: false });
  assert.equal(planMemory({ ...buy, count: "29" }).example, undefined);
  assert.equal(planMemory({ ...buy, existing: "" }).kind, "incomplete");
  assert.equal(planMemory({ ...buy, existing: "0" }).required, 12288);
  assert.equal(planMemory({ ...buy, reserve: "1907" }).belowMinimum, true);
  assert.equal(planMemory({ ...buy, host: "0" }).kind, "invalid");
});
