"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Model } from "../data/models";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { ListingLinks } from "./ListingLinks";

const MarketContext = createContext<MarketplaceId>("EBAY_US");
const markets = Object.keys(MARKETPLACES) as MarketplaceId[];

export function ComparisonMarketplace({ children }: { children: ReactNode }) {
  const [market, setMarket] = useState<MarketplaceId>("EBAY_US");
  // The server renders US links. Do not offer another market until both links can follow.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <MarketContext.Provider value={market}>
      <label className="comparison-marketplace">
        <span>Marketplace for both listings</span>
        <select disabled={!ready} value={market} onChange={(e) => setMarket(e.currentTarget.value as MarketplaceId)}>
          {markets.map((id) => <option key={id} value={id}>{MARKETPLACES[id].label}</option>)}
        </select>
      </label>
      {children}
    </MarketContext.Provider>
  );
}

export function ComparisonListingLinks({ model }: { model: Model }) {
  const market = useContext(MarketContext);
  return <ListingLinks model={model} market={market} placement="comparison" />;
}
