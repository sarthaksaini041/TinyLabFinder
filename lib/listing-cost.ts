export const COST_FIELDS = ["price", "shipping", "parts", "fees"] as const;
export type CostField = typeof COST_FIELDS[number];
export type ListingCosts = Record<CostField, string>;
export const EMPTY_COSTS: ListingCosts = { price: "", shipping: "", parts: "", fees: "" };

/** Keep pasted text bounded without turning a truncated prefix into a valid amount. */
export function boundedCostInput(raw: string): string {
  if (raw.length <= 64) return raw;
  const text = raw.trim();
  return text.length <= 64 ? text : text.slice(0, 63) + "…";
}

export function readCost(value: string) {
  const input = value.trim().replace(/^(?=[.,][0-9])/, "0");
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

/** Budget and amounts are integer hundredths. A blank price is valid for planning before shopping. */
export function listingPriceCap(budgetText: string, listing: ListingCosts) {
  const budget = readCost(budgetText);
  if (budget.status !== "valid") return { kind: budget.status } as const;
  const extras = (["shipping", "parts", "fees"] as const).map((key) => readCost(listing[key]));
  if (extras.some((cost) => cost.status === "invalid")) return { kind: "invalidExtra" } as const;
  const known = extras.reduce((sum, cost) => sum + (cost.status === "valid" ? cost.units : 0), 0);
  if (known > budget.units) return { kind: "over", minimumOver: known - budget.units } as const;
  if (extras.some((cost) => cost.status === "blank")) return { kind: "unknownExtra" } as const;
  return { kind: "ready", maxPrice: budget.units - known } as const;
}

/** Positive delta is money left. Incomplete costs can only prove a minimum overrun. */
export function budgetDelta(budgetText: string, listing: ListingCosts) {
  const budget = readCost(budgetText);
  const { subtotal, total } = summarizeListing(listing);
  if (budget.status !== "valid" || subtotal === null) return null;
  const remaining = budget.units - subtotal;
  return total !== null || remaining < 0 ? { remaining, incomplete: total === null } : null;
}

// Only the parts bill can be missing. This is a spending limit for the whole
// upgrade, not an estimate of whether suitable parts are available.
export function partsBudget(budgetText: string, listing: ListingCosts): number | null {
  const budget = readCost(budgetText);
  const { subtotal, unknown } = summarizeListing(listing);
  if (budget.status !== "valid" || subtotal === null || subtotal > budget.units ||
      unknown.length !== 1 || unknown[0] !== "parts") return null;
  return budget.units - subtotal;
}

// A signed difference in hundredths, not a budget or an estimated parts price.
// Only compare when exactly one parts bill is the sole missing amount.
export function partsBreakEven(a: ReturnType<typeof summarizeListing>, b: ReturnType<typeof summarizeListing>) {
  for (const [name, listing, other] of [["A", a, b], ["B", b, a]] as const) {
    if (other.total !== null && listing.subtotal !== null &&
        listing.unknown.length === 1 && listing.unknown[0] === "parts") {
      return { name, difference: other.total - listing.subtotal };
    }
  }
  return null;
}
