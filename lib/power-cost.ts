import { readCost } from "./listing-cost";

export const POWER_INPUT_LIMITS = { watts: 10_000, hours: 24, tariff: 10_000, meterKwh: 87_600, measuredHours: 8_760 } as const;

export function readPowerInput(value: string, max: number): number | null {
  // Accept one decimal separator, not thousands separators or scientific notation.
  const text = value.trim();
  if (text.length > 32) return null;
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) return null;
  // A grouped whole number like "1,000" otherwise becomes one watt or one kWh.
  if (/^[1-9]\d{0,2},\d{3}$/.test(text)) return null;
  const number = Number(text.replace(",", "."));
  if (!Number.isFinite(number) || number > max) return null;
  if (number === max) {
    const input = decimalMagnitude(text), limit = decimalMagnitude(String(max));
    if (input.place > limit.place || (input.place === limit.place && input.digits > limit.digits)) return null;
  }
  return number;
}

export function powerCost(watts: number, hours: number, tariff: number | null) {
  const yearlyKwh = watts * hours * 365 / 1000;
  const yearlyCost = tariff === null ? null : yearlyKwh * tariff;
  return {
    yearlyKwh,
    monthlyKwh: yearlyKwh / 12,
    yearlyCost,
    monthlyCost: yearlyCost === null ? null : yearlyCost / 12,
  };
}

/** Compare normalized decimal digits, shifting the decimal point without floating-point rounding. */
function decimalMagnitude(text: string, shift = 0) {
  const [whole, fraction = ""] = text.trim().replace(",", ".").split(".");
  const all = whole + fraction;
  const first = all.search(/[1-9]/);
  return first < 0
    ? { place: -Infinity, digits: "" }
    : { place: whole.length - first + shift, digits: all.slice(first).replace(/0+$/, "") };
}

/** Average whole-system wall draw across the actual meter interval. */
export function readPowerMeter(energy: string, hours: string) {
  const kwh = readPowerInput(energy, POWER_INPUT_LIMITS.meterKwh);
  const duration = readPowerInput(hours, POWER_INPUT_LIMITS.measuredHours);
  let watts: number | null = null;
  if (kwh !== null && duration !== null && duration > 0) {
    // The 10,000 W limit is exactly 10 kWh per hour. Compare before division.
    const used = decimalMagnitude(energy);
    const limit = decimalMagnitude(hours, 1);
    if (used.place < limit.place || (used.place === limit.place && used.digits <= limit.digits)) {
      watts = Math.min(POWER_INPUT_LIMITS.watts, kwh * 1000 / duration);
    }
  }
  return { watts, kwh, duration };
}

/** A repeated 24-hour day, with each hour assigned to one measured state. */
export function dailyModeCost(active: string, standby: string, activeHours: string, tariff: number | null) {
  const h = readPowerInput(activeHours, 24);
  if (h === null) return null;
  const wattsFor = (value: string, hours: number) => !value.trim() && hours === 0 ? 0 : readPowerInput(value, POWER_INPUT_LIMITS.watts);
  const a = wattsFor(active, h);
  const b = wattsFor(standby, 24 - h);
  if (a === null || b === null) return null;
  return powerCost((a * h + b * (24 - h)) / 24, 24, tariff);
}

/** A minus B in kWh/year; calculate from the unrounded difference, not the displayed costs. */
export function electricityPayback(priceA: string, priceB: string, difference: number | null, tariff: number | null) {
  const a = readCost(priceA), b = readCost(priceB);
  if (a.status === "invalid" || b.status === "invalid") return { kind: "invalid" } as const;
  if (a.status !== "valid" || b.status !== "valid") return { kind: "missing" } as const;
  if (difference === null || tariff === null) return { kind: "schedule" } as const;
  const premium = Math.abs(a.units - b.units) / 100;
  if (premium === 0) return { kind: "samePrice" } as const;
  const pricier = a.units > b.units ? "A" : "B";
  const savedKwh = pricier === "A" ? -difference : difference;
  if (savedKwh < 1e-9 || tariff === 0) return { kind: "noSavings", pricier } as const;
  const savings = savedKwh * tariff;
  return { kind: "estimate", pricier, premium, savings, years: premium / savings } as const;
}

/** Undiscounted, constant-rate scenario. Round each setup's electricity only once
 * at the end, then compare integer hundredths so the displayed totals reconcile. */
export function ownershipEstimate(period: string, priceA: string, priceB: string,
  annualA: number | null, annualB: number | null) {
  const raw = period.trim();
  if (!raw) return { kind: "blank" } as const;
  if (!/^([1-9]|1[0-9]|20)$/.test(raw)) return { kind: "invalid" } as const;
  const years = Number(raw);
  const a = readCost(priceA), b = readCost(priceB);
  if (a.status !== "valid" || b.status !== "valid" || annualA === null || annualB === null)
    return { kind: "incomplete" } as const;
  function cents(annual: number) {
    const value = annual * years * 100;
    // Allow for floating-point error at a half-cent boundary.
    return Math.round(value + 8 * Number.EPSILON * value);
  }
  const totalA = a.units + cents(annualA);
  const totalB = b.units + cents(annualB);
  return { kind: "ready", totalA, totalB, years } as const;
}

/** Invert the 365-day estimate for a constant load. Divide exact decimal
 * amounts as integers so rounding never adds a watt above the budget. */
export function alwaysOnBudget(monthly: string, rate: string) {
  const budget = readCost(monthly);
  if (budget.status === "blank") return { kind: "blank" } as const;
  if (budget.status === "invalid") return { kind: "invalid" } as const;
  const tariff = readPowerInput(rate, POWER_INPUT_LIMITS.tariff);
  if (tariff === null) return { kind: "rate" } as const;
  if (tariff === 0) return { kind: "free" } as const;
  const [whole, fraction = ""] = rate.trim().replace(",", ".").split(".");
  // Hundredths of currency × 12 months × 1000 W/kW ÷ 100.
  const watts = BigInt(budget.units) * 120n * 10n ** BigInt(fraction.length)
    / (BigInt(whole + fraction) * 8760n);
  if (watts > BigInt(POWER_INPUT_LIMITS.watts)) return { kind: "above" } as const;
  return { kind: "ready", watts: Number(watts) } as const;
}
