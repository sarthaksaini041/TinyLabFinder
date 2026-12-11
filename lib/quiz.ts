import { CATALOG, fasterThanGigabit, hasInternalSecondEthernet, hasLan, type ModelView } from "./catalog";

// "Which mini PC is right for me?" Every answer maps to a yes/no rule over the spec data.
// No weighted scores: a model either meets a requirement or it does not, and the result
// lists exactly which rules it met (or the single one it missed).
export interface Answers {
  use: "general" | "proxmox" | "media" | "router" | "storage";
  ram: 16 | 32 | 64;
  drives: 1 | 2 | 3;
  network: "1g" | "second-port" | "2.5g" | "10g";
  media: "none" | "hevc" | "av1";
  priority: "cost" | "newest";
}

export const DEFAULT_ANSWERS: Answers = { use: "general", ram: 16, drives: 1, network: "1g", media: "none", priority: "cost" };

interface Rule { label: string; test: (m: ModelView) => boolean }

/** A network choice and a multi-drive workload must fit in the same chassis. */
export function needsCombinedDriveCheck(a: Answers) {
  return (a.drives > 1 || a.use === "storage") && (a.use === "router" || a.network !== "1g");
}

export function rulesFor(a: Answers): Rule[] {
  const r: Rule[] = [];
  if (a.use === "proxmox") r.push({ label: "6+ CPU threads for several VMs", test: (m) => m.maxThreads >= 6 });
  if (a.use === "media" && a.media === "none") r.push({ label: "Hardware 4K HEVC decode (Intel Quick Sync)", test: (m) => m.hevc10 && m.vendor === "Intel" });
  if (a.use === "router" || a.network === "second-port") r.push({ label: "Internal second network port option (PCIe or vendor module)", test: hasInternalSecondEthernet });
  if (a.ram > 16) r.push({ label: `${a.ram} GB RAM officially supported`, test: (m) => m.ram.maxOfficialGB >= a.ram });
  const minDrives = Math.max(a.drives, a.use === "storage" ? 2 : 1);
  if (minDrives > 1) {
    const needsExtraNic = needsCombinedDriveCheck(a);
    r.push({
      label: needsExtraNic ? `${minDrives}+ internal drives with the network option installed` : `${minDrives}+ internal drives`,
      test: (m) => Math.min(
        m.storage.documentedSimultaneousDriveLimit ?? m.totalDrives,
        needsExtraNic && m.storage.internalNicReplacesSataBay ? m.storage.m2Nvme : m.totalDrives,
      ) >= minDrives,
    });
  }
  if (a.network === "2.5g") r.push({ label: "2.5GbE or faster without USB", test: fasterThanGigabit });
  if (a.network === "10g") r.push({ label: "10GbE via a PCIe card", test: (m) => hasLan(m, "10GbE") });
  if (a.media === "hevc") r.push({ label: "Hardware 10-bit HEVC decode", test: (m) => m.hevc10 });
  if (a.media === "av1") r.push({ label: "Hardware AV1 decode", test: (m) => m.av1 });
  return r;
}

export interface Result { model: ModelView; met: string[]; missed: string[] }

export function recommend(a: Answers, catalog: ModelView[] = CATALOG): { matches: Result[]; nearMisses: Result[]; rules: string[] } {
  const rules = rulesFor(a);
  const scored = catalog.map((model) => ({
    model,
    met: rules.filter((r) => r.test(model)).map((r) => r.label),
    missed: rules.filter((r) => !r.test(model)).map((r) => r.label),
  }));
  const order = (x: Result, y: Result) =>
    a.priority === "cost"
      ? x.model.released - y.model.released || x.model.maxGen - y.model.maxGen
      : y.model.maxGen - x.model.maxGen || y.model.released - x.model.released;
  return {
    rules: rules.map((r) => r.label),
    matches: scored.filter((s) => s.missed.length === 0).sort(order),
    nearMisses: scored.filter((s) => s.missed.length === 1).sort(order).slice(0, 4),
  };
}
