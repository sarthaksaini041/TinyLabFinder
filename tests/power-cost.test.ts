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

test("meter input converts observed kWh and actual duration without importing the daily schedule", async () => {
  const { readPowerMeter } = await import("../lib/power-cost");
  const averageMeterWatts = (kwh: number, hours: number) => readPowerMeter(String(kwh), String(hours)).watts;
  assert.equal(averageMeterWatts(0.48, 24), 20);
  assert.equal(averageMeterWatts(0.125, 2.5), 50);
  assert.equal(averageMeterWatts(0, 12), 0);
  assert.equal(readPowerMeter("11.3", "1.13").watts, 10_000);
  assert.equal(readPowerMeter("0011,300", "01.13000").watts, 10_000);
  assert.equal(readPowerMeter("11.3000000000000001", "1.13").watts, null);
  assert.equal(readPowerMeter("11.3001", "1.13").watts, null);
  assert(readPowerMeter("11.2999", "1.13").watts! < 10_000);
  assert.equal(readPowerMeter("1.", ".1").watts, 10_000);
  assert.equal(readPowerMeter(".1", ".01").watts, 10_000);
  assert.equal(readPowerMeter(".10001", ".01").watts, null);

  for (const [kwh, elapsedHours] of [[0, 0], [1, 0], [1, -1], [-1, 1], [Infinity, 5], [200, 1]] as const) {
    assert.equal(averageMeterWatts(kwh, elapsedHours), null);
  }
  assert.equal(powerCost(averageMeterWatts(.125, 2.5)!, 12, .3).yearlyKwh, 219);
});

test("split mode assigns each hour exactly once without assuming unknown standby is zero", async () => {
  const { dailyModeCost } = await import("../lib/power-cost");
  const split = dailyModeCost("30", "2", "8", .25);
  assert.ok(split);
  assert.ok(Math.abs(split.yearlyKwh - 99.28) < 1e-9);
  assert.ok(Math.abs(split.yearlyCost! - 24.82) < 1e-9);
  assert.equal(dailyModeCost("30", "", "8", null), null);
  assert.equal(dailyModeCost("30", "", "24", null)?.yearlyKwh, powerCost(30, 24, null).yearlyKwh);
  assert.equal(dailyModeCost("", "2", "0", 0)?.yearlyCost, 0);
  assert.equal(dailyModeCost("30", "0", "8", null)?.yearlyCost, null);
  assert.equal(dailyModeCost("30", "2", "24.01", null), null);
});

test("whole-unit limits reject pasted decimals just above the cap before rounding", () => {
  for (const max of [24, 8760, 10000, 87600]) {
    assert.equal(readPowerInput(max + ".0000000000000001", max), null);
    assert.equal(readPowerInput("00" + max + ",00000", max), max);
    assert.notEqual(readPowerInput((max - 1) + ".9999999999999999", max), null);
  }
});
