import type { MarketplaceId } from "../listings";
import { PRICE_FRESH_HOURS } from "./config";

export interface MarketSummary {
  min: number;
  median: number;
  max?: number;
  currency: string;
  n: number;
  at: string;
  marketplace: MarketplaceId;
}

export function isFreshUsPrice(price: MarketSummary | null | undefined, now = Date.now()): price is MarketSummary {
  if (!price || price.marketplace !== "EBAY_US" || price.currency !== "USD") return false;
  const at = Date.parse(price.at);
  return at <= now && now - at < PRICE_FRESH_HOURS * 3600_000 && Number.isInteger(price.n) && price.n >= 3
    && Number.isFinite(price.min) && price.min > 0 && Number.isFinite(price.median) && price.median >= price.min;
}

export const usMoney = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

export const marketDate = (at: string) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(at));
