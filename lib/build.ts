import { HP_705_G4_MINI, type Model } from "../data/models";
import { onlyGraphicsExpansionDocumented } from "./catalog";
import { amazonSearchUrl } from "./affiliate/amazon";

// "What to buy with it": the parts a model needs to become a home server, derived from its
// spec data so compatibility is explicit. No prices are shown for parts (Amazon forbids
// showing its prices without its API, and we will not invent any).
export interface BuildItem {
  id: string;
  label: string;
  /** Exact spec to look for. */
  spec: string;
  /** Why it fits this model. */
  compatibility: string;
  /** Search keywords used for a retailer link when an affiliate program is configured. */
  keywords: string;
  optional?: boolean;
}

export function buildList(m: Model): BuildItem[] {
  const items: BuildItem[] = [];
  const perStick = m.ram.maxOfficialGB / m.ram.slots;
  items.push({
    id: "ram",
    label: `${m.ram.maxOfficialGB} GB RAM kit`,
    spec: `${m.ram.slots} × ${perStick} GB ${m.ram.type} SODIMM${m.ram.speedByCpu ? ` (${m.ram.speedByCpu})` : m.ram.capacityDisagreement ? `, DDR4-${m.ram.speedMTs} per HP datasheet; check the exact unit` : `, ${m.ram.speedMTs} MT/s or faster (runs at ${m.ram.speedMTs})`}`,
    compatibility: `${m.ram.slots} SODIMM slots, ${m.ram.capacityDisagreement?.details ?? `${m.ram.maxOfficialGB} GB official maximum.`} ${m.ram.type === "DDR5" ? "DDR5 only: DDR4 modules do not fit." : "DDR4 laptop-size modules (not desktop DIMMs, not DDR5)."}`,
    keywords: `${m.ram.slots * perStick}GB (${m.ram.slots}x${perStick}GB) ${m.ram.type} ${m.ram.speedByCpu ? "JEDEC" : m.ram.speedMTs} SODIMM`,
  });
  const nvmeLengths = m.storage.m2FormFactors?.length ? m.storage.m2FormFactors : [2280];
  const nvmeLengthText = nvmeLengths.join(" or ");
  const commonLength = nvmeLengths.includes(2280) ? 2280 : nvmeLengths[0];
  items.push({
    id: "nvme",
    label: m.storage.m2Nvme > 1 ? `${m.storage.m2Nvme} × NVMe SSD` : "NVMe SSD",
    spec: m.storage.m2Nvme > 1 && m.storage.m2Layout
      ? `M.2 PCIe NVMe SSDs: ${m.storage.m2Layout}. For a pair, choose each drive for the slot it will occupy.`
      : `M.2 ${nvmeLengthText} NVMe SSD (PCIe), e.g. 1 TB with DRAM cache or HMB for VM storage`,
    compatibility: `${m.storage.m2Nvme} M.2 storage ${m.storage.m2Nvme === 1 ? "slot" : "slots"}.${nvmeLengths.length > 1 ? " Check the mounting point for the chosen SSD length." : ""}${m.storage.m2Nvme > 1 ? " Two drives allow a ZFS mirror or separate boot and VM storage." : ""}`,
    keywords: `1TB M.2 ${commonLength} NVMe SSD`,
  });
  if (m.storage.sata25 > 0) {
    items.push({
      id: "sata",
      label: '2.5" SATA SSD + caddy',
      spec: m.storage.sataAssembly
        ? '2.5" SATA SSD (7 mm) plus the model-specific slide-in caddy if missing'
        : '2.5" SATA SSD (7 mm) plus the model-specific caddy and any required cable or adapter if missing',
      compatibility: `${m.storage.sata25} × 2.5" bay${m.slug === HP_705_G4_MINI ? " on supported configurations" : ""}.${m.storage.sataConfigNote ? " " + m.storage.sataConfigNote : ""}${m.storage.sataAssembly ? " " + m.storage.sataAssembly.note : ""}${m.pcieSlot !== "none" ? " Not usable at the same time as a PCIe riser card in this chassis." : ""}`,
      keywords: '1TB 2.5" SATA SSD',
      optional: true,
    });
  }
  const tenGbe = (m.lanUpgrades ?? []).find((u) => u.speed === "10GbE");
  if (m.internalNicNote) {
    items.push({
      id: "nic",
      label: "Optional Dell second Ethernet card",
      spec: "Dell-listed second GbE or 5/2.5GbE PCIe x1 card with the matching riser and bracket, only on select configurations",
      compatibility: m.internalNicNote.checks,
      keywords: "",
      optional: true,
    });
  } else if (tenGbe) {
    items.push({
      id: "nic",
      label: "10GbE network card + riser",
      spec: "Low-profile PCIe 10GbE NIC (Intel X520/X710 or Mellanox ConnectX-3/4 are common picks) and the model-specific riser + bracket",
      compatibility: `${tenGbe.via}.${tenGbe.basis === "community" ? " Owner-reported, not a vendor-listed option: check card height and cooling." : ""}`,
      keywords: "low profile 10GbE SFP+ PCIe network card",
      optional: true,
    });
  } else if (m.extraNicOption) {
    items.push({
      id: "nic",
      label: "Second network port",
      spec: m.extraNicOption,
      compatibility: "Vendor module: match the exact module version to this generation before buying.",
      keywords: `${m.brand} ${m.family} network module`,
      optional: true,
    });
  } else {
    items.push({
      id: "nic",
      label: "USB 2.5GbE adapter (optional)",
      spec: "USB 3 (5 Gbps) 2.5GbE adapter",
      compatibility: onlyGraphicsExpansionDocumented(m)
        ? "The manufacturer documents the PCIe slot for a graphics option. An internal network card is not verified for this model."
        : "No internal second network port is documented for this model.",
      keywords: "USB 3 2.5GbE Ethernet adapter",
      optional: true,
    });
  }
  if (m.slug === HP_705_G4_MINI && m.adapterNote) {
    items.push({ id: "psu", label: "Power adapter (if missing)", spec: "HP adapter matched to the exact Desktop Mini configuration", compatibility: m.adapterNote.note, keywords: "", optional: true });
  } else if ((m.slug === "lenovo-thinkcentre-m720q" || m.slug === "lenovo-thinkcentre-m920q") && m.adapterNote) {
    items.push({ id: "psu", label: "Power adapter (if missing)", spec: `Lenovo adapter matched to the exact ${m.shortName} configuration`, compatibility: m.adapterNote.note, keywords: `Lenovo ThinkCentre ${m.shortName} power adapter`, optional: true });
  } else if (m.slug === "dell-optiplex-7060-micro" && m.adapterNote) {
    items.push({ id: "psu", label: "Power adapter (if missing)", spec: "Dell adapter matched to the fitted 7060 Micro CPU", compatibility: m.adapterNote.note, keywords: "Dell OptiPlex 7060 Micro power adapter", optional: true });
  } else if (m.psuW) {
    items.push({
      id: "psu",
      label: "Power adapter (if missing)",
      spec: `${m.brand} ${m.psuW.join(" W or ")} W adapter with the correct connector`,
      compatibility: "Many ex-office units are sold without one. Use the wattage the manufacturer lists for the CPU fitted.",
      keywords: `${m.brand} ${m.psuW.at(-1)}W power adapter ${m.family}`,
      optional: true,
    });
  }
  return items;
}

export const itemLink = (item: BuildItem): string | null => item.keywords ? amazonSearchUrl(item.keywords) : null;
