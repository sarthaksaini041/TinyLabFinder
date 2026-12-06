"use client";
import { useSyncExternalStore } from "react";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";

const key = "tlf-price-market";
const event = "tlf-market-change";
let memory: MarketplaceId = "EBAY_US";
function read(): MarketplaceId {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored && Object.hasOwn(MARKETPLACES, stored)) return stored as MarketplaceId;
  } catch { /* Keep the preference in memory if storage is blocked. */ }
  return memory;
}
function setMarketplace(value: MarketplaceId) {
  memory = value;
  try { window.localStorage.setItem(key, value); } catch { /* The in-memory choice still applies. */ }
  window.dispatchEvent(new Event(event));
}
function subscribe(listener: () => void) {
  window.addEventListener(event, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(event, listener);
    window.removeEventListener("storage", listener);
  };
}
export function useMarketplace() {
  return { marketplace: useSyncExternalStore(subscribe, read, (): MarketplaceId => "EBAY_US"), setMarketplace };
}
export function MarketSelector({ value, onChange }: { value: MarketplaceId; onChange: (value: MarketplaceId) => void }) {
  return <label>Price market <select value={value} onChange={(e) => onChange(e.target.value as MarketplaceId)}>
    {Object.entries(MARKETPLACES).map(([id, m]) => <option key={id} value={id}>{m.label} ({m.currency})</option>)}
  </select></label>;
}
