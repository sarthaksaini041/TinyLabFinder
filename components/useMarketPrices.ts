"use client";

import { useEffect, useState } from "react";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { useMarketplace } from "./MarketSelector";
import type { Price } from "../lib/finder";
import { PRICE_FRESH_HOURS } from "../lib/prices/config";

export interface ListingImage { imageUrl: string; listingUrl: string | null }

interface Market {
  prices: Record<string, Price>;
  images?: Record<string, ListingImage>;
  market: MarketplaceId;
}

const empty: Record<string, Price> = {};
const noImages: Record<string, ListingImage> = {};

function fresh(prices: Record<string, Price>, market: MarketplaceId, now: number) {
  const currency = MARKETPLACES[market].currency;
  const entries = Object.entries(prices);
  const current = entries.filter(([, p]) => {
    const observed = Date.parse(p.at);
    return p.currency === currency && p.n >= 3 && observed <= now && observed > now - PRICE_FRESH_HOURS * 3600_000
      && Number.isFinite(p.min) && p.min > 0 && Number.isFinite(p.median) && p.median >= p.min;
  });
  return current.length === entries.length ? prices : Object.fromEntries(current);
}

export function useMarketPrices(initial: Market) {
  const { marketplace, setMarketplace } = useMarketplace();
  const [market, setMarket] = useState(initial);
  const { prices: initialPrices, images: initialImages, market: initialMarket } = initial;

  useEffect(() => {
    const now = Date.now();
    if (marketplace === initialMarket && Object.keys(initialPrices).length > 0) {
      const prices = fresh(initialPrices, initialMarket, now);
      if (prices === initialPrices) {
        setMarket((current) => current.market === marketplace && current.prices === prices
          ? current : { prices, images: initialImages, market: initialMarket });
        return;
      }
      setMarket({ prices, images: initialImages, market: initialMarket });
    }

    const abort = new AbortController();
    fetch(`/api/prices?market=${marketplace}`, { cache: "no-store", signal: abort.signal })
      .then((r) => r.ok ? r.json() : null)
      .then((j: Market & { degraded?: boolean } | null) => {
        if (!abort.signal.aborted && j?.prices && !j.degraded && j.market === marketplace) {
          setMarket({ ...j, prices: fresh(j.prices, marketplace, Date.now()) });
        }
      })
      .catch(() => {});
    return () => abort.abort();
  }, [marketplace, initialPrices, initialImages, initialMarket]);

  return { prices: market.market === marketplace ? market.prices : empty, images: market.images ?? noImages, marketplace, setMarketplace };
}
