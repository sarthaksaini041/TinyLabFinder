export const COST_FIELDS = ["price", "shipping", "parts", "fees"] as const;
export type CostField = typeof COST_FIELDS[number];
export type ListingCosts = Record<CostField, string>;
export const EMPTY_COSTS: ListingCosts = { price: "", shipping: "", parts: "", fees: "" };

export function readCost(value: string) {
  const input = value.trim();
  if (!input) return { status: "blank" } as const;
  const match = /^([0-9]{1,7})(?:[.,]([0-9]{1,2}))?$/.exec(input);
  if (!match) return { status: "invalid" } as const;
  // Integer hundredths keep sums and differences exact (including decimal commas).
  const units = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return { status: "valid", units } as const;
}

export function summarizeListing(values: ListingCosts) {
  const fields = COST_FIELDS.map((key) => ({ key, cost: readCost(values[key]) }));
  const unknown = fields.flatMap(({ key, cost }) => cost.status === "blank" ? [key] : []);
  const invalid = fields.flatMap(({ key, cost }) => cost.status === "invalid" ? [key] : []);
  const amount = fields.reduce((sum, { cost }) => sum + (cost.status === "valid" ? cost.units : 0), 0);
  return {
    unknown,
    invalid,
    subtotal: invalid.length === 0 && !unknown.includes("price") ? amount : null,
    total: invalid.length === 0 && unknown.length === 0 ? amount : null,
  };
}
