import assert from "node:assert/strict";
import { test } from "node:test";
import { alwaysOnBudget, readPowerInput, powerCost, electricityPayback } from "../lib/power-cost";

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

test("grouped watts and meter inputs cannot silently shrink by a factor of 1000", () => {
  for (const value of ["1,000", "12,345", " 123,450 "]) assert.equal(readPowerInput(value, 10000), null);
  for (const [value, number] of [["0,125", .125], [",5", .5], ["1,25", 1.25], ["1.000", 1], ["1000", 1000]] as const) {
    assert.equal(readPowerInput(value, 10000), number);
  }
});

test("electricity payback accounts for which setup actually costs more, without rounding annual savings", () => {
  const a = powerCost(20, 24, .2), b = powerCost(10, 24, .2);
  const difference = a.yearlyKwh - b.yearlyKwh;
  for (const [left, right, delta, name] of [["120", "155.04", difference, "B"], ["155,04", "120", -difference, "A"]] as const) {
    const result = electricityPayback(left, right, delta, .2);
    assert.equal(result.kind, "estimate");
    assert.equal(result.pricier, name);
    assert.equal(result.premium, 35.04);
    assert.ok(Math.abs(result.years - 2) < 1e-12);
  }
  const tiny = electricityPayback("0", "0.01", 0.001, .25);
  assert.equal(tiny.kind, "estimate");
  assert.equal(tiny.years, 40);
});

test("electricity payback never presents a break-even date without a real tradeoff", () => {
  assert.equal(electricityPayback("0", "", 10, 1).kind, "missing");
  assert.equal(electricityPayback("0", "1,000", 10, 1).kind, "invalid");
  assert.equal(electricityPayback("0", "100", null, 1).kind, "schedule");
  assert.equal(electricityPayback("0", "100", 10, null).kind, "schedule");
  assert.equal(electricityPayback("0", "0", 10, 1).kind, "samePrice");
  assert.equal(electricityPayback("120", "100", 10, 1).kind, "noSavings");
  assert.equal(electricityPayback("120", "100", -10, 0).kind, "noSavings");
  assert.equal(electricityPayback("100", "120", 0, 1).kind, "noSavings");
});

import { ownershipEstimate } from "../lib/power-cost";

test("read the full pasted measurement or reject it, not a truncated prefix", () => {
  assert.equal(readPowerInput(" ".repeat(30) + "125", 10000), 125);
  assert.equal(readPowerInput("0".repeat(32) + "5", 10000), null);
  assert.equal(readPowerInput(" ".repeat(30) + "125", 24), null);
});

test("the lower-cost PC can change with the ownership period", () => {
  const a = powerCost(20, 24, .25).yearlyCost;
  const b = powerCost(10, 24, .25).yearlyCost;
  assert.deepEqual(ownershipEstimate("2", "100", "150", a, b), { kind: "ready", years: 2, totalA: 18760, totalB: 19380 });
  assert.deepEqual(ownershipEstimate("3", "100", "150", a, b), { kind: "ready", years: 3, totalA: 23140, totalB: 21570 });
  assert.deepEqual(ownershipEstimate("3", "0", "0,01", .004, 0), { kind: "ready", years: 3, totalA: 1, totalB: 1 });
  assert.equal(ownershipEstimate("20", "", "0", 0, 0).kind, "incomplete");
  assert.equal(ownershipEstimate("1", "0", "0", 0, null).kind, "incomplete");
  for (const y of ["0", "-1", "21", "1.5", "1e1"]) assert.equal(ownershipEstimate(y, "0", "0", 0, 0).kind, "invalid");
});

test("shared listing parser keeps fractional purchase prices exact and rejects grouped digits", () => {
  assert.deepEqual(ownershipEstimate("1", ".50", ",75", 1, 0), { kind: "ready", totalA: 150, totalB: 75, years: 1 });
  assert.equal(ownershipEstimate("1", "1,000", "0", 0, 0).kind, "incomplete");
});

test("24/7 budget floors exact watts, using a 365-day year", () => {
  assert.deepEqual(alwaysOnBudget("7.30", ".2"), { kind: "ready", watts: 50 });
  assert.deepEqual(alwaysOnBudget("7,29", ",20"), { kind: "ready", watts: 49 });
  assert.deepEqual(alwaysOnBudget("7.30", "0.20000000000000000001"), { kind: "ready", watts: 49 });
  assert.deepEqual(alwaysOnBudget("0", "0.12"), { kind: "ready", watts: 0 });
  assert.deepEqual(alwaysOnBudget("7300", "1"), { kind: "ready", watts: 10000 });
  assert.equal(alwaysOnBudget("7301", "1").kind, "above");
});

test("24/7 budget distinguishes missing, invalid and free inputs", () => {
  assert.equal(alwaysOnBudget("", ".2").kind, "blank");
  assert.equal(alwaysOnBudget("1,000", ".2").kind, "invalid");
  assert.equal(alwaysOnBudget("5", "").kind, "rate");
  assert.equal(alwaysOnBudget("5", "1,000").kind, "rate");
  assert.equal(alwaysOnBudget("5", "0").kind, "free");
});
