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
