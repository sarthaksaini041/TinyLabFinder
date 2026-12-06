import { NOT_A_UNIT } from "./prices/ebay";
import { MARKETPLACES, type MarketplaceId } from "./listings";

// eBay Browse API (active fixed-price listings). Sold-price history needs eBay's
// Marketplace Insights API, which requires separate approval, so alerts are based on
// current asking prices.

let cached: { token: string; expires: number } | null = null;

async function appToken(): Promise<string> {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const id = process.env.EBAY_CLIENT_ID;
  const secret = process.env.EBAY_CLIENT_SECRET;
  if (!id || !secret) throw new Error("EBAY_CLIENT_ID / EBAY_CLIENT_SECRET not configured");
  const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
    },
    signal: AbortSignal.timeout(8_000),
    body: new URLSearchParams({ grant_type: "client_credentials", scope: "https://api.ebay.com/oauth/api_scope" }),
  });
  if (!res.ok) throw new Error(`eBay token request failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, expires: Date.now() + j.expires_in * 1000 };
  return cached.token;
}

export interface Listing { title: string; price: number; currency: string; url: string }

export async function findListingsUnder(query: string, maxPrice: number, market: MarketplaceId): Promise<Listing[]> {
  const token = await appToken();
  const { currency } = MARKETPLACES[market];
  const params = new URLSearchParams({
    q: query,
    limit: "20",
    sort: "price",
    filter: `price:[..${maxPrice}],priceCurrency:${currency},buyingOptions:{FIXED_PRICE},conditionIds:{2000|2010|2020|2030|2500|3000}`,
  });
  const res = await fetch(`https://api.ebay.com/buy/browse/v1/item_summary/search?${params}`, {
    headers: { Authorization: `Bearer ${token}`, "X-EBAY-C-MARKETPLACE-ID": market },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`eBay search failed: ${res.status}`);
  const j = (await res.json()) as { itemSummaries?: Array<{ title: string; price?: { value: string; currency: string }; itemWebUrl: string }> };
  return (j.itemSummaries || []).flatMap((item) => {
    const price = Number(item.price?.value);
    if (!Number.isFinite(price) || price <= 0 || price > maxPrice || item.price?.currency !== currency || NOT_A_UNIT.test(item.title)) return [];
    try {
      const url = new URL(item.itemWebUrl);
      if (url.protocol !== "https:" || url.hostname !== MARKETPLACES[market].host) return [];
      return [{ title: item.title, price, currency, url: url.href }];
    } catch {
      return [];
    }
  });
}

export const ebayConfigured = () => Boolean(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET);
