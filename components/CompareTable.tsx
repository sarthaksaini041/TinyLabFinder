import Link from "next/link";
import type { ModelView } from "../lib/catalog";
import { HP_705_G4_MINI } from "../data/models";
import { genRange, hasInternalSecondEthernet, idleLabel, onlyGraphicsExpansionDocumented, pcieLabel } from "../lib/catalog";
import { VERDICT_TEXT } from "../lib/media";
import { CompareScroll } from "./CompareScroll";

const ROWS: [string, (m: ModelView) => string][] = [
  ["Released", (m) => String(m.released)],
  ["CPU generations", genRange],
  ["Most threads", (m) => String(m.maxThreads)],
  ["Chipset", (m) => m.chipset ?? "Not listed"],
  ["Memory type", (m) => `${m.ram.type}${m.ram.speedByCpu ? ` (${m.ram.speedByCpu})` : `-${m.ram.speedMTs}`}`],
  ["Max RAM (official)", (m) => `${m.ram.maxOfficialGB} GB${m.ram.capacityDisagreement ? ` in service guide; ${m.ram.capacityDisagreement.otherGB} GB in datasheet` : ""}`],
  ["M.2 NVMe slots", (m) => String(m.storage.m2Nvme)],
  ['2.5" bays', (m) => m.slug === HP_705_G4_MINI ? '1 on supported configurations (not with discrete graphics)' : String(m.storage.sata25)],
  ["PCIe expansion", (m) => m.slug === HP_705_G4_MINI ? "Factory graphics option only; no general-purpose upgrade slot documented" : m.internalNicNote ? "PCIe (select graphics or Ethernet options)" : pcieLabel(m.pcieSlot)],
  ["Onboard NIC", (m) => m.nic ?? "Not listed"],
  ["Second NIC option", (m) => m.extraNicOption ?? (onlyGraphicsExpansionDocumented(m) ? "No internal NIC option documented" : "USB only")],
  ["2.5/10GbE path", (m) => (m.lanUpgrades ?? []).map((u) => `${u.speed}${m.internalNicNote ? " (optional; select configurations)" : u.basis === "community" ? " (owner-reported)" : ""}`).join(", ") || (onlyGraphicsExpansionDocumented(m) ? "No internal path documented" : "USB only")],
  ["AV1 decode", (m) => (m.av1 ? "Yes (best CPU option)" : "No")],
  ["Transcoding", (m) => m.slug === HP_705_G4_MINI ? "Catalog profile: Ryzen 5 PRO 2400GE only" : VERDICT_TEXT[m.verdict]],
  ["Idle power (measured)", idleLabel],
  ["Spec confidence", (m) => (m.confidence === "high" ? "Widely confirmed" : "Verify before buying")],
];

export function CompareTable({ models }: { models: ModelView[] }) {
  return (
    <CompareScroll>
      <table className="grid-table">
        <thead>
          <tr>
            <th scope="col">Spec</th>
            {models.map((m) => <th key={m.slug} scope="col"><Link href={`/models/${m.slug}`}>{m.shortName}</Link></th>)}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([label, get]) => {
            const vals = models.map(get);
            const differs = new Set(vals).size > 1;
            return (
              <tr key={label} className={differs ? "diff" : undefined}>
                <th scope="row">{label}</th>
                {vals.map((v, i) => <td key={models[i].slug}>{v}</td>)}
              </tr>
            );
          })}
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
      : `${yes.shortName} can take a PCIe card (${pcieLabel(yes.pcieSlot)}); ${no.shortName} cannot. Choose ${yes.shortName} for a router, 10GbE or an HBA.`);
  }
  if (hasInternalSecondEthernet(a) !== hasInternalSecondEthernet(b)) {
    const [yes, no] = a.extraNicOption ? [a, b] : [b, a];
    out.push(yes.internalNicNote
      ? `${yes.shortName} has a configuration-dependent second Ethernet option. ${yes.internalNicNote.checks}`
      : onlyGraphicsExpansionDocumented(no)
      ? `${yes.shortName} has a recorded internal option for a second network port (${yes.extraNicOption}); ${no.shortName} has no internal Ethernet option documented here.`
      : `${yes.shortName} has a built-in path to a second network port (${yes.extraNicOption}); on ${no.shortName} you would need a USB adapter.`);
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
  if ((a.lanUpgrades?.length ?? 0) !== (b.lanUpgrades?.length ?? 0)) {
    const [yes, no] = a.lanUpgrades?.length ? [a, b] : [b, a];
    out.push(`${yes.shortName} has a path to ${yes.lanUpgrades!.map((u) => u.speed).join("/")} networking; ${no.shortName} is limited to 1 GbE plus USB adapters.`);
  }
  if (a.verdict !== b.verdict) out.push(`Transcoding: ${a.shortName}: ${VERDICT_TEXT[a.verdict].toLowerCase()}; ${b.shortName}: ${VERDICT_TEXT[b.verdict].toLowerCase()}.`);
  if ((a.nic ?? "") !== (b.nic ?? "") && a.nic && b.nic) out.push(`Onboard Ethernet differs: ${a.shortName} uses ${a.nic}, ${b.shortName} uses ${b.nic}.`);
  if (!out.length) out.push("On paper these are nearly identical. Buy whichever is cheaper in the configuration you need, and check the CPU and power adapter.");
  return out;
}
