export const POWER_INPUT_LIMITS = { watts: 10_000, hours: 24, tariff: 10_000, meterKwh: 87_600, measuredHours: 8_760 } as const;

export function readPowerInput(value: string, max: number): number | null {
  // Accept one decimal separator, not thousands separators or scientific notation.
  const text = value.trim();
  if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) return null;
  const number = Number(text.replace(",", "."));
  return Number.isFinite(number) && number <= max ? number : null;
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

/** Average whole-system wall draw across the actual meter interval. */
export function averageMeterWatts(kwh: number, elapsedHours: number): number | null {
  if (!Number.isFinite(kwh) || kwh < 0 || !Number.isFinite(elapsedHours) || elapsedHours <= 0) return null;
  const watts = kwh * 1000 / elapsedHours;
  return watts <= POWER_INPUT_LIMITS.watts ? watts : null;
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
