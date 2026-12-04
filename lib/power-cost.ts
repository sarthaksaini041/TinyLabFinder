export const POWER_INPUT_LIMITS = { watts: 10_000, hours: 24, tariff: 10_000 } as const;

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
