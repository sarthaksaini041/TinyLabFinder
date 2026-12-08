import Link from "next/link";
import type { ReactNode } from "react";
import { genRange, measuredIdle, networkingLabel, onlyGraphicsExpansionDocumented, pcieLabel, type ModelView } from "../lib/catalog";

export type Col = "threads" | "media" | "price" | "gen" | "ram" | "ramType" | "nvme" | "drives" | "pcie" | "network" | "vpro" | "released" | "idle" | "why";

const HEAD: Record<Col, string> = {
  threads: "Max listed threads", media: "Video decoding", price: "US asking price", gen: "CPU generations", ram: "Max RAM", ramType: "Memory", nvme: "M.2 NVMe", drives: "Drives (NVMe + 2.5\")",
  pcie: "PCIe", network: "Internal networking options", vpro: "vPro", released: "Year", idle: "Measured idle", why: "Why it matches",
};

function cell(m: ModelView, c: Col, why?: (m: ModelView) => ReactNode): ReactNode {
  switch (c) {
    case "threads": return m.maxThreads;
    case "media": return m.av1 ? "HEVC and AV1" : m.hevc10 ? "10-bit HEVC" : "Check the source codec";
    case "gen": return genRange(m);
    case "ram": return m.ram.capacityDisagreement ? `${m.ram.maxOfficialGB}–${m.ram.capacityDisagreement.otherGB} GB (sources differ)`
      : `${m.ram.maxOfficialGB} GB (${m.confidence === "high" ? "official" : "verify"})`;
    case "ramType": return `${m.ram.slots}× ${m.ram.type}${m.ram.speedByCpu ? " (speed varies by CPU)" : `-${m.ram.speedMTs}`}`;
    case "nvme": return String(m.storage.m2Nvme);
    case "drives": return `${m.storage.m2Nvme} + ${m.storage.sata25}`;
    case "pcie": return pcieLabel(m.pcieSlot);
    case "network": return (m.lanUpgrades ?? []).length || onlyGraphicsExpansionDocumented(m) ? networkingLabel(m)
      : m.extraNicOption ?? "No extra internal port documented";
    case "vpro": return m.vpro === "some-skus" ? "Select configurations" : m.vpro === "no" ? "No" : "Unverified";
    case "released": return String(m.released);
    case "idle": {
      const reading = measuredIdle(m, 15);
      return reading ? <a href={reading.source.url}>{reading.label}</a> : "No qualifying measurement";
    }
    case "why": return why ? why(m) : "";
  }
}

/** Data-driven table of models for guides and use-case pages. */
export function ModelTable({ models, cols, why, caption, price }: { models: ModelView[]; cols: Col[]; why?: (m: ModelView) => ReactNode; caption?: string; price?: (m: ModelView) => ReactNode }) {
  return (
    <div className="table-scroll panel" tabIndex={caption ? 0 : undefined} role={caption ? "region" : undefined} aria-label={caption} style={{ padding: 0 }}>
      <table className="grid-table">
        {caption && <caption className="skip">{caption}</caption>}
        <thead>
          <tr><th scope="col">Model</th>{cols.map((c) => <th key={c} scope="col">{HEAD[c]}</th>)}</tr>
        </thead>
        <tbody>
          {models.map((m) => (
            <tr key={m.slug}>
              <th scope="row"><Link href={`/models/${m.slug}`}>{m.name}</Link>{m.confidence === "check" && <details className="small"><summary>Verify specs</summary>Confirm the configuration against its service label and manual.</details>}</th>
              {cols.map((c) => <td key={c}>{c === "price" ? price?.(m) : cell(m, c, why)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
