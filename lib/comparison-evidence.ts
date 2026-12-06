import { hasInternalSecondEthernet, hasLan, type ModelView } from "./catalog";
import { isFreshUsPrice, type MarketSummary } from "./prices/evidence";

export const COMPARISON_MIN_DIFFERENCES = 3;
export const COMPARISON_MIN_PRICE_DELTA = 20;

export function comparisonPriceDelta(a: MarketSummary | undefined, b: MarketSummary | undefined, now = Date.now()) {
  if (!isFreshUsPrice(a, now) || !isFreshUsPrice(b, now)) return null;
  return Math.round((b.median - a.median) * 100) / 100;
}

export function meaningfulDifferences(a: ModelView, b: ModelView) {
  const ramKnown = !a.ram.capacityDisagreement && !b.ram.capacityDisagreement && a.confidence === "high" && b.confidence === "high";
  return [
    [a.storage.m2Nvme !== b.storage.m2Nvme || a.storage.sata25 !== b.storage.sata25, "Internal drive layout"],
    [a.pcieSlot !== b.pcieSlot, "PCIe expansion"],
    [hasInternalSecondEthernet(a) !== hasInternalSecondEthernet(b) || hasLan(a, "10GbE") !== hasLan(b, "10GbE") || hasLan(a, "2.5GbE") !== hasLan(b, "2.5GbE"), "Ethernet options"],
    [a.ram.type !== b.ram.type || (ramKnown && a.ram.maxOfficialGB !== b.ram.maxOfficialGB), "Memory upgrade path"],
    [a.maxThreads !== b.maxThreads, "Maximum listed CPU threads"],
    [a.hevc10 !== b.hevc10 || a.av1 !== b.av1, "Hardware video decoding"],
  ].filter(([different]) => different).map(([, label]) => String(label));
}

export function comparisonIndexable(verdict: string | undefined, a: ModelView, b: ModelView, prices: Record<string, MarketSummary>, now = Date.now()) {
  if (verdict && verdict.trim().length >= 70) return true;
  if (meaningfulDifferences(a, b).length < COMPARISON_MIN_DIFFERENCES) return false;
  const delta = comparisonPriceDelta(prices[a.slug], prices[b.slug], now);
  return delta !== null && Math.abs(delta) >= COMPARISON_MIN_PRICE_DELTA;
}

export function workloadWinners(a: ModelView, b: ModelView) {
  const proxmox = (m: ModelView) => (m.ram.capacityDisagreement ? 0 : m.ram.maxOfficialGB / 16) + m.storage.m2Nvme * 3 + Math.min(m.maxThreads, 16) / 4;
  const media = (m: ModelView) => Number(m.av1) * 2 + Number(m.hevc10);
  const network = (m: ModelView) => Number(hasInternalSecondEthernet(m)) + Number(hasLan(m, "2.5GbE")) + Number(hasLan(m, "10GbE")) * 2;
  return [
    { label: "Proxmox", rationale: "Official memory ceiling where undisputed, NVMe slots and listed CPU threads.", score: proxmox },
    { label: "Plex / Jellyfin", rationale: "10-bit HEVC and AV1 hardware decoding on qualifying CPUs.", score: media },
    { label: "Routing", rationale: "Recorded internal Ethernet options and their supported link speeds.", score: network },
  ].map(({ label, rationale, score }) => {
    const difference = score(a) - score(b);
    return { label, rationale, winner: difference === 0 ? null : (difference > 0 ? a : b) };
  });
}
