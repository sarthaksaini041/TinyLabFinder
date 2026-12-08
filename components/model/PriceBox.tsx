"use client";
import { useEffect, useRef, useState } from "react";
import { MARKETPLACES, type MarketplaceId } from "../../lib/listings";
import { PRICE_FRESH_HOURS } from "../../lib/prices/config";
import { marketDate } from "../../lib/prices/evidence";
import { MarketSelector, useMarketplace } from "../MarketSelector";
import { PriceChart } from "./PriceChart";

type Initial = { min: number; median: number; max?: number; currency: string; n: number; at: string };
type Observation = { marketplace: MarketplaceId; currency: string; minPrice: number; medianPrice: number; maxPrice?: number; sampleSize: number; observedAt: string; fresh: boolean };
type ResponseData = {
  latest: Observation[]; degraded: boolean; historyMarketplace: MarketplaceId;
  history: { day: string; minPrice: number; currency: string }[];
};

export function PriceBox({ slug, initial }: { slug: string; initial?: Initial | null }) {
  const { marketplace, setMarketplace } = useMarketplace();
  const box = useRef<HTMLDivElement>(null);
  const [showingPrices, setShowingPrices] = useState(false);
  const [result, setResult] = useState<{ slug: string; data: ResponseData } | null>(null);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    if (typeof IntersectionObserver !== "function") {
      setShowingPrices(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShowingPrices(true);
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!showingPrices) return;
    const abort = new AbortController();
    fetch(`/api/prices/${slug}?market=${marketplace}`, { signal: abort.signal })
      .then(async (res) => {
        if (res.ok) {
          const data: ResponseData = await res.json();
          if (!abort.signal.aborted) setResult({ slug, data });
        }
      }).catch(() => {});
    return () => abort.abort();
  }, [slug, marketplace, showingPrices]);
  const data = result?.slug === slug && result.data.historyMarketplace === marketplace ? result.data : null;
  const observed = data?.latest.find((p) => p.marketplace === marketplace && p.fresh);
  const sample = observed ? { min: observed.minPrice, median: observed.medianPrice, max: observed.maxPrice, n: observed.sampleSize, at: observed.observedAt }
    : (!data || data.degraded) && marketplace === "EBAY_US" ? initial : null;
  const price = sample && Math.abs(Date.now() - Date.parse(sample.at)) < PRICE_FRESH_HOURS * 3600_000 && Date.parse(sample.at) <= Date.now() ? sample : null;
  const market = MARKETPLACES[marketplace];
  const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: market.currency }).format(n);
  return <div className="panel price-box" ref={box}>
    <MarketSelector value={marketplace} onChange={(market) => {
      setShowingPrices(true);
      setMarketplace(market);
    }} />
    {price ? <>
      <p><strong>{price.max !== undefined ? `${money(price.min)}–${money(price.max)}` : `From ${money(price.min)}`}</strong> on {market.label}.
        Median about {money(price.median)} across {price.n} listings. Checked <time dateTime={price.at}>{marketDate(price.at)}</time>.</p>
      <p className="small muted">Active fixed-price listings vary by CPU, memory, storage and included accessories.</p>
    </> : <p>No current price sample for {market.label}.</p>}
    {data && data.history.length >= 30 && <PriceChart points={data.history} marketplace={market.label} />}
  </div>;
}
