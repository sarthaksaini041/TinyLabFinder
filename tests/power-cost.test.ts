import assert from "node:assert/strict";
import { test } from "node:test";
import { readPowerInput, powerCost } from "../lib/power-cost";

test("a constant watt is 8.76 kWh in a 365-day year", () => {
  assert.equal(powerCost(1, 24, null).yearlyKwh, 8.76);
});

test("different schedules and tariffs yield monthly and annual estimates", () => {
  assert.deepEqual(powerCost(20, 24, .3), { yearlyKwh: 175.2, monthlyKwh: 14.6, yearlyCost: 52.559999999999995, monthlyCost: 4.38 });
  assert.equal(powerCost(16, 8, .3).yearlyKwh, 46.72);
  assert.equal(powerCost(0, 24, 0).yearlyCost, 0);
  assert.equal(powerCost(16, 0, null).yearlyCost, null);
});

test("validates blanks, decimal separators and limits without mistaking blanks for zero", () => {
  for (const v of ["", " ", "24.001", "-1", "NaN", "24x", "1e1", "1,2.5"]) {
    assert.equal(readPowerInput(v, 24), null);
  }
  assert.equal(readPowerInput("0", 24), 0);
  assert.equal(readPowerInput("24", 24), 24);
  assert.equal(readPowerInput(" 0,35 ", 24), .35);
  assert.equal(readPowerInput(".4", 24), .4);
});
