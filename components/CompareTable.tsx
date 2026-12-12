import Link from "next/link";
import type { ModelView } from "../lib/catalog";
import { HP_705_G4_MINI } from "../data/models";
import { driveCount, hasInternalSecondEthernet, idleLabel, onlyGraphicsExpansionDocumented, pcieLabel } from "../lib/catalog";
import { comparisonCpuLabel, comparisonNetworkLabel, comparisonNetworkSummary } from "../lib/comparison-evidence";
import { VERDICT_TEXT } from "../lib/media";
import { CompareScroll } from "./CompareScroll";

const ROWS: [string, (m: ModelView) => string][] = [
  ["Released", (m) => String(m.released)],
  ["CPU generations", comparisonCpuLabel],
  ["Most threads", (m) => String(m.maxThreads)],
  ["Chipset", (m) => m.chipset ?? "Not listed"],
  ["Memory type", (m) => `${m.ram.type}${m.ram.speedByCpu ? ` (${m.ram.speedByCpu})` : `-${m.ram.speedMTs}`}`],
  ["Max RAM (official)", (m) => `${m.ram.maxOfficialGB} GB${m.ram.capacityDisagreement ? ` in service guide; ${m.ram.capacityDisagreement.otherGB} GB in datasheet` : ""}`],
  ["M.2 NVMe slots", (m) => String(m.storage.m2Nvme)],
  ['2.5" bays', (m) => m.slug === HP_705_G4_MINI ? '1 on supported configurations (not with discrete graphics)' : String(m.storage.sata25)],
  ["Internal drives together", (m) => `Up to ${driveCount(m, false)} on supported configurations`],
  ["Drives with a second internal NIC", (m) => !hasInternalSecondEthernet(m)
    ? "No internal NIC upgrade documented"
    : m.storage.internalNicReplacesSataBay
      ? `Up to ${driveCount(m, true)} M.2 only; the card takes the 2.5″ bay`
      : "Check drive fit with the exact Ethernet option"],
  ["PCIe expansion", (m) => m.slug === HP_705_G4_MINI ? "Factory graphics option only; no general-purpose upgrade slot documented" : m.internalNicNote ? "PCIe (select graphics or Ethernet options)" : pcieLabel(m.pcieSlot)],
  ["Onboard NIC", (m) => m.nic ?? "Not listed"],
  ["Second NIC option", (m) => m.extraNicOption ?? (onlyGraphicsExpansionDocumented(m) ? "No internal NIC option documented" : "USB only")],
  ["2.5/10GbE path", (m) => comparisonNetworkLabel(m) ?? (onlyGraphicsExpansionDocumented(m) ? "No internal path documented" : "USB only")],
  ["AV1 decode", (m) => (m.av1 ? "Yes (best CPU option)" : "No")],
  ["Transcoding", (m) => m.slug === HP_705_G4_MINI ? "Catalog profile: Ryzen 5 PRO 2400GE only" : VERDICT_TEXT[m.verdict]],
  ["Idle power (measured)", idleLabel],
  ["Spec confidence", (m) => (m.confidence === "high" ? "Widely confirmed" : "Verify before buying")],
];

export function CompareTable({ models }: { models: ModelView[] }) {
  const rows = ROWS.map(([label, get]) => {
    const vals = models.map(get);
    return { label, vals, differs: new Set(vals).size > 1 };
  });
  return (
    <CompareScroll differing={rows.filter(row => row.differs).length} total={rows.length}>
      <table className="grid-table">
        <thead>
          <tr>
            <th scope="col">Spec</th>
            {models.map((m) => <th key={m.slug} scope="col"><Link href={`/models/${m.slug}`}>{m.shortName}</Link></th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, vals, differs }) => (
            <tr key={label} className={differs ? "diff" : undefined}>
              <th scope="row">{label}</th>
              {vals.map((v, i) => <td key={models[i].slug}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </CompareScroll>
  );
}

/** Plain-language differences, derived from data (no hand-written marketing copy). */
export function differences(a: ModelView, b: ModelView): string[] {
  const out: string[] = [];
  if (a.storage.m2Nvme !== b.storage.m2Nvme) {
    const [more, less] = a.storage.m2Nvme > b.storage.m2Nvme ? [a, b] : [b, a];
    out.push(`${more.shortName} has ${more.storage.m2Nvme} M.2 NVMe slots; ${less.shortName} has ${less.storage.m2Nvme}. That matters for ZFS mirrors or separating boot and VM storage.`);
  }
  if ((a.pcieSlot === "none") !== (b.pcieSlot === "none")) {
    const [yes, no] = a.pcieSlot !== "none" ? [a, b] : [b, a];
    out.push(yes.internalNicNote
      ? `${yes.shortName} has Dell-documented graphics and Ethernet options for select configurations, not blanket PCIe-card or HBA compatibility. ${no.shortName} has no PCIe card slot.`
      : onlyGraphicsExpansionDocumented(yes)
      ? `${yes.shortName} has a documented graphics-card option, not a verified internal Ethernet or HBA option. ${no.shortName} has no PCIe card slot.`
      : `${yes.shortName} can take a PCIe card (${pcieLabel(yes.pcieSlot)}); ${no.shortName} cannot. Check the exact card, riser, bracket, cooling and power before buying.`);
  }
  if (hasInternalSecondEthernet(a) !== hasInternalSecondEthernet(b)) {
    const [yes, no] = hasInternalSecondEthernet(a) ? [a, b] : [b, a];
    out.push(yes.internalNicNote
      ? `${yes.shortName} has a configuration-dependent second Ethernet option. ${yes.internalNicNote.checks}`
      : onlyGraphicsExpansionDocumented(no)
      ? `${yes.shortName} has a recorded internal option for a second network port (${yes.extraNicOption}); ${no.shortName} has no internal Ethernet option documented here.`
      : `${yes.shortName} has an internal option for a second network port (${yes.extraNicOption}); no internal option is documented here for ${no.shortName}.`);
  }
  if (!a.ram.capacityDisagreement && !b.ram.capacityDisagreement && a.ram.maxOfficialGB !== b.ram.maxOfficialGB) {
    const [more, less] = a.ram.maxOfficialGB > b.ram.maxOfficialGB ? [a, b] : [b, a];
    out.push(`${more.shortName} officially supports ${more.ram.maxOfficialGB} GB of RAM versus ${less.ram.maxOfficialGB} GB, useful if you plan several VMs.`);
  }
  if (a.maxThreads !== b.maxThreads) {
    const [more, less] = a.maxThreads > b.maxThreads ? [a, b] : [b, a];
    out.push(`The top CPU option in ${more.shortName} has ${more.maxThreads} threads versus ${less.maxThreads} in ${less.shortName}.`);
  }
  if (a.ram.type !== b.ram.type) out.push(`${a.shortName} takes ${a.ram.type} and ${b.shortName} takes ${b.ram.type} SODIMMs: RAM is not interchangeable between them.`);
  if (comparisonNetworkLabel(a) !== comparisonNetworkLabel(b)) {
    for (const model of [a, b]) {
      const network = comparisonNetworkSummary(model);
      if (network) out.push(network);
    }
  }
  if (a.verdict !== b.verdict) out.push(`Transcoding: ${a.shortName}: ${VERDICT_TEXT[a.verdict].toLowerCase()}; ${b.shortName}: ${VERDICT_TEXT[b.verdict].toLowerCase()}.`);
  if ((a.nic ?? "") !== (b.nic ?? "") && a.nic && b.nic) out.push(`Onboard Ethernet differs: ${a.shortName} uses ${a.nic}, ${b.shortName} uses ${b.nic}.`);
  if (!out.length) out.push("On paper these are nearly identical. Buy whichever is cheaper in the configuration you need, and check the CPU and power adapter.");
  return out;
}
