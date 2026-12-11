export const POWER_INPUT_LIMITS = { watts: 10_000, hours: 24, tariff: 10_000, meterKwh: 87_600, measuredHours: 8_760 } as const;

export function readPowerInput(value: string, max: number): number | null {
  // Accept one decimal separator, not thousands separators or scientific notation.
  const text = value.trim();
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) return null;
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
