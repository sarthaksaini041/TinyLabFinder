"use client";

import { useEffect, useMemo, useState } from "react";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { useMarketplace } from "./MarketSelector";
import type { Price } from "../lib/finder";
import { PRICE_FRESH_HOURS } from "../lib/prices/config";

export interface ListingImage { imageUrl: string; listingUrl: string | null }

interface Market {
  prices: Record<string, Price>;
  images: Record<string, ListingImage>;
  market: MarketplaceId;
}

export function useMarketPrices(initial: Market) {
  const { marketplace, setMarketplace } = useMarketplace();
  const [market, setMarket] = useState(initial);
  const [checked, setChecked] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    setChecked(false);
    setNow(Date.now());
    fetch(`/api/prices?market=${marketplace}`, { cache: "no-store", signal: abort.signal })
      .then((r) => r.ok ? r.json() : null)
      .then((j) => {
        if (!abort.signal.aborted && j?.prices && !j.degraded && j.market === marketplace) setMarket(j);
      })
      .catch(() => {})
      .finally(() => { if (!abort.signal.aborted) setChecked(true); });
    return () => abort.abort();
  }, [marketplace]);

  const prices = useMemo(() => {
    if (market.market !== marketplace) return {};
    if (now === null) return market.prices;
    const currency = MARKETPLACES[market.market].currency;
    return Object.fromEntries(Object.entries(market.prices).filter(([, p]) => {
      const observed = Date.parse(p.at);
      return p.currency === currency && p.n >= 3 && observed <= now && observed > now - PRICE_FRESH_HOURS * 3600_000
        && Number.isFinite(p.min) && p.min > 0 && Number.isFinite(p.median) && p.median >= p.min;
    }));
  }, [market, now, marketplace]);

  return { prices, images: market.images, marketplace, setMarketplace, checked };
}
