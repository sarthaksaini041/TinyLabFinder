import type { ReactNode } from "react";
import type { ModelView } from "../lib/catalog";
import { HP_705_G4_MINI } from "../data/models";
import { genRange, idleLabel, networkingLabel, nvmeStorageLabel, onlyGraphicsExpansionDocumented, pcieLabel } from "../lib/catalog";

export function SpecSheet({ m }: { m: ModelView }) {
  const rows: [string, ReactNode][] = [
    ["CPU generations", genRange(m)],
    [m.slug === HP_705_G4_MINI ? "CPU in our media catalog" : "Typical CPUs", m.cpuList.map((c) => `${c.name} (${c.cores}C/${c.threads}T, ${c.tdpW} W)`).join("; ")],
    ...(m.additionalCpuOptions?.length ? [[
      "Other vendor-listed CPU examples",
      m.additionalCpuOptions.map((c) => `${c.name} (${c.cores}C/${c.threads}T)`).join("; "),
    ] as [string, string]] : []),
    ["Chipset", m.chipset ?? "Not listed"],
    ["Memory", `${m.ram.slots}× ${m.ram.type} SO-DIMM, ${m.ram.speedByCpu ?? (m.ram.capacityDisagreement ? `${m.ram.speedMTs} MT/s per HP datasheet` : `up to ${m.ram.speedMTs} MT/s`)}, ${m.ram.capacityDisagreement ? m.ram.capacityDisagreement.details : `${m.ram.maxOfficialGB} GB official maximum`}`],
    ["M.2 NVMe (storage)", nvmeStorageLabel(m.storage)],
    ...(m.storage.wifiM2 ? [["Wi-Fi expansion", m.storage.wifiM2] as [string, string]] : []),
    ['2.5" SATA bays', m.storage.sataConfigNote ? `${m.storage.sata25} on supported configurations. ${m.storage.sataConfigNote}` : String(m.storage.sata25)],
    ["PCIe expansion", m.pcieNote
      ? <>{m.pcieNote.note} <a href={m.pcieNote.sourceUrl}>{m.slug === HP_705_G4_MINI ? "HP service guide" : "Dell’s PCIe service guide"}</a>.</>
      : pcieLabel(m.pcieSlot)],
    ["Onboard Ethernet", m.nic ?? "Not listed"],
    ["Extra NIC option", m.internalNicNote
      ? <>{m.extraNicOption}. {m.internalNicNote.checks} <a href={m.internalNicNote.specUrl}>Dell add-in card specs</a> · <a href={m.internalNicNote.serviceUrl}>Dell NIC riser and bracket guide</a></>
      : m.extraNicOption ?? (onlyGraphicsExpansionDocumented(m) ? "No internal NIC option documented" : "None (USB adapter only)")],
    ["Faster networking", (m.lanUpgrades ?? []).length ? networkingLabel(m) : onlyGraphicsExpansionDocumented(m) ? "No internal 2.5/10GbE path documented" : "No 2.5/10GbE path beyond USB adapters"],
    ["vPro / AMT", m.vpro === "some-skus" ? "On vPro CPU configurations" : m.vpro === "no" ? "No" : "Not listed"],
    ["Power adapters", m.adapterNote
      ? <>{m.adapterNote.note} <a href={m.adapterNote.sourceUrl}>{m.brand} adapter reference</a>.</>
      : m.psuW ? m.psuW.map((w) => `${w} W`).join(" or ") : "Not listed"],
    ["Idle power (measured)", idleLabel(m)],
  ];
  return (
    <div className="panel" style={{ padding: 0 }}>
      <table className="specs">
        <caption className="skip">Specifications for {m.name}</caption>
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
