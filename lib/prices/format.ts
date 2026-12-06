import { MARKETPLACES, type MarketplaceId } from "../listings";

const LOCALES: Record<MarketplaceId, string> = { EBAY_US: "en-US", EBAY_GB: "en-GB", EBAY_DE: "de-DE" };
const moneyFormats = new Map<MarketplaceId, Intl.NumberFormat>();
const dateFormats = new Map<MarketplaceId, Intl.DateTimeFormat>();

export function marketMoney(price: number, market: MarketplaceId) {
  let format = moneyFormats.get(market);
  if (!format) {
    format = new Intl.NumberFormat(LOCALES[market], { style: "currency", currency: MARKETPLACES[market].currency });
    moneyFormats.set(market, format);
  }
  return format.format(price);
}

export function marketDate(at: string, market: MarketplaceId) {
  let format = dateFormats.get(market);
  if (!format) {
    format = new Intl.DateTimeFormat(LOCALES[market], { dateStyle: "medium", timeZone: "UTC" });
    dateFormats.set(market, format);
  }
  return format.format(new Date(at));
}
