// Used 1-litre business PCs popular for home servers.
//
// DATA POLICY
// - Only fields we can state with reasonable confidence are filled in.
// - `confidence: "high"` = key fields (RAM limit, M.2/2.5" counts, PCIe, NIC) checked against
//   the official document linked in `sources`.
//   `confidence: "check"` = not fully confirmed by an official document we could access;
//   the UI shows a visible "verify before buying" badge for these.
// - Measured values (idle power) are null until someone measures them. Never estimate them.
//   Measurements go in `power` with their source, method and date (see PowerRecord).
// - Unofficial-but-common facts (e.g. 64 GB working where 32 GB is official) go in `notes`,
//   never in the official field.

export type Brand = "Lenovo" | "Dell" | "HP";

/**
 * A power reading. Only ever added with a source: a manufacturer figure (e.g. ENERGY STAR
 * idle-state power), a cited third-party review, or a community submission we reviewed.
 */
export interface PowerRecord {
  kind: "manufacturer" | "third-party" | "community";
  /** Idle wall draw; a range's lower bound when the source gives a range. */
  idleW: number;
  idleMaxW?: number;
  loadW?: number;
  /** CPU / RAM / drives / OS the figure was taken with. */
  config: string;
  /** e.g. "Wall meter, 230 V, Proxmox idle, 1 NVMe, no display". */
  method: string;
  /** Publication date of the source: YYYY-MM-DD, or YYYY when only the year is known. */
  measuredOn: string;
  source: { label: string; url: string };
  /** Where we found the citation, when it is not our own reading of the source. */
  via?: { label: string; url: string };
}

/** A faster-network path beyond the onboard port. */
export interface LanUpgrade {
  speed: "2.5GbE" | "10GbE";
  via: string;
  /** official = listed by the manufacturer; community = widely reported by owners, not a vendor option. */
  basis: "official" | "community";
}

export interface Model {
  slug: string;
  brand: Brand;
  family: string; // "ThinkCentre Tiny", "OptiPlex Micro", "EliteDesk Mini"...
  name: string; // full display name
  shortName: string;
  released: number; // year
  /** Date of the last significant model-page spec or buying guidance update. */
  pageUpdated?: string;
  chipset: string | null;
  cpus: string[]; // ids from data/cpus.ts (common configurations, not exhaustive)
  ram: { slots: number; type: "DDR4" | "DDR5"; maxOfficialGB: number; speedMTs: number; speedByCpu?: string; capacityDisagreement?: { otherGB: number; details: string } };
  storage: {
    m2Nvme: number;
    sata25: number;
    /** Alternative device lengths for the same SSD slot(s), not extra slots. */
    m2FormFactors?: number[];
    /** Different length support on individual SSD slots. */
    m2Layout?: string;
    wifiM2?: string;
    sataAssembly?: { note: string; guideUrl: string };
    /** Selected configurations do not include the 2.5-inch bay or its fittings. */
    sataConfigNote?: string;
  };
  pcieSlot: "none" | "riser-x8" | "riser" | "gpu-option";
  pcieNote?: { note: string; sourceUrl: string };
  nic: string | null; // onboard Ethernet chip
  internalNicNote?: { checks: string; specUrl: string; serviceUrl: string };
  extraNicOption: string | null; // known internal second-Ethernet route; not a generic slot
  vpro: "some-skus" | "no" | null;
  psuW: number[] | null;
  /** Variant-qualified adapter information when no model-wide rating is recorded. */
  adapterNote?: { note: string; sourceUrl: string };
  idleW: number | null; // measured wall draw at idle; null = not measured yet
  confidence: "high" | "check";
  searchAliases: string[];
  notes: string[];
  /** Sourced power readings; empty until one exists. */
  power?: PowerRecord[];
  lanUpgrades?: LanUpgrade[];
  /** Official documents the figures were checked against. */
  sources: { label: string; url: string }[];
}

import { POWER } from "./power";

const m = (x: Model) => ({ ...x, power: [...(x.power ?? []), ...(POWER[x.slug] ?? [])] });

export const MODELS: Model[] = [
  // ---------------- Lenovo ThinkCentre Tiny ----------------
  m({
    slug: "lenovo-thinkcentre-m70q-gen-3",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M70q Gen 3 Tiny", shortName: "M70q Gen 3",
    released: 2022, pageUpdated: "2026-12-05", chipset: "Q670",
    cpus: ["i3-12100t", "i5-12500t", "i7-12700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "Optional Realtek RTL8125BGS 2.5GbE port",
    vpro: "some-skus", psuW: [65, 90, 135], idleW: null, confidence: "high",
    searchAliases: ["m70q gen 3", "m70q gen3"],
    notes: ["Confirm the optional rear network port in a photo of the unit. The onboard port is gigabit."],
    lanUpgrades: [{ speed: "2.5GbE", via: "Optional Realtek RTL8125BGS Ethernet port", basis: "official" }],
    sources: [
      { label: "Lenovo M70q Gen 3 platform specifications", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M70q_Gen_3/ThinkCentre_M70q_Gen_3_Spec.pdf" },
      { label: "Lenovo model announcement and configuration", url: "https://psref.lenovo.com/Detail/ThinkCentre/ThinkCentre_M70q_Gen_3?M=11T30030MX" },
    ],
  }),
  m({
    slug: "lenovo-thinkcentre-m90q-gen-3",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M90q Gen 3 Tiny", shortName: "M90q Gen 3",
    released: 2022, pageUpdated: "2026-12-05", chipset: "Q670",
    cpus: ["i3-12100t", "i5-12500t", "i7-12700t"],
    ram: { slots: 2, type: "DDR5", maxOfficialGB: 64, speedMTs: 4800 },
    storage: { m2Nvme: 2, sata25: 1 }, pcieSlot: "riser-x8",
    nic: "Intel I219-LM", extraNicOption: "Optional Realtek RTL8125BGS 2.5GbE port",
    vpro: "some-skus", psuW: [65, 90, 135, 230], idleW: null, confidence: "high",
    searchAliases: ["m90q gen 3", "m90q gen3"],
    notes: ["Confirm the optional rear network port in a photo of the unit. The onboard port is gigabit."],
    lanUpgrades: [{ speed: "2.5GbE", via: "Optional Realtek RTL8125BGS Ethernet port", basis: "official" }],
    sources: [
      { label: "Lenovo M90q Gen 3 platform specifications", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M90q_Gen_3/ThinkCentre_M90q_Gen_3_Spec.pdf" },
      { label: "Lenovo model announcement and configuration", url: "https://psref.lenovo.com/Detail/ThinkCentre/ThinkCentre_M90q_Gen_3?M=11U50051US" },
    ],
  }),
  m({
    slug: "lenovo-thinkcentre-m900-tiny",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M900 Tiny", shortName: "M900 Tiny",
    released: 2015, pageUpdated: "2026-12-05", chipset: "Q170",
    cpus: ["i3-6100t", "i5-6500t", "i7-6700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2133 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["m900 tiny", "10fm"],
    notes: ["Lenovo sold M.2 drives with either SATA or PCIe interfaces. Ask which drive is fitted if you want NVMe.",
      "The 90 W adapter applies to systems with the external I/O box. Tiny-in-One configurations could ship without an adapter."],
    sources: [
      { label: "Lenovo M900 Tiny platform specifications", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M900_Tiny/ThinkCentre_M900_Tiny_Spec.pdf" },
      { label: "Lenovo PSREF M900 Tiny NVMe configurations", url: "https://psref.lenovo.com/syspool/Sys/i_pdf/psref504EMEA.pdf#page=622" },
    ],
  }),
  m({
    slug: "lenovo-thinkcentre-m910q",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M910q Tiny", shortName: "M910q",
    released: 2017, pageUpdated: "2026-12-05", chipset: "Q270",
    cpus: ["i5-6500t", "i7-6700t", "i5-7500t", "i7-7700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400, speedByCpu: "DDR4-2133 with the listed 6th-generation CPUs, DDR4-2400 with the listed 7th-generation CPUs." },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["m910q", "m910 tiny"],
    notes: ["Check the CPU label before buying for a media server. Both 6th- and 7th-generation CPUs shipped in the M910q.",
      "Lenovo lists the 90 W adapter for configurations with the external I/O box."],
    sources: [
      { label: "Lenovo M910 Tiny platform specifications", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M910_Tiny/ThinkCentre_M910_Tiny_Spec.pdf" },
      { label: "Lenovo M910q system board connector diagram", url: "https://download.lenovo.com/pccbbs/pubs/m910q/en/contents/locations03.html" },
    ],
  }),
  m({
    slug: "lenovo-thinkcentre-m710q",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M710q Tiny", shortName: "M710q",
    released: 2017, chipset: "B250",
    pageUpdated: "2026-12-08",
    cpus: ["i3-7100t", "i5-7500t", "i5-6500t", "i7-7700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400, speedByCpu: "2133 MT/s with 6th-gen Core CPUs and up to 2400 MT/s with 7th-gen Core CPUs" },
    storage: { m2Nvme: 1, sata25: 1, wifiM2: "Separate M.2 slot for Wi-Fi." }, pcieSlot: "none",
    nic: "Intel I219-V", extraNicOption: null, vpro: "no", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["m710q", "m710 tiny"],
    notes: [
      "7th-gen CPUs are the better pick here: they add hardware decode for 10-bit HEVC.",
      "The M.2 storage slot takes PCIe NVMe; the separate M.2 Wi-Fi slot is not a second SSD slot. For a 2.5-inch SATA drive in a bare unit, check that the mounting bracket and drive cable are included.",
      "Lenovo lists a 65 W adapter for the standard Tiny and a 90 W adapter for configurations with the external I/O box. Check the original adapter label if the I/O box is included.",
    ],
    sources: [
      { label: "Lenovo M710 Tiny platform specifications (PSREF)", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M710_Tiny/ThinkCentre_M710_Tiny_Spec.pdf" },
      { label: "Lenovo M710q Hardware Maintenance Manual", url: "https://download.lenovo.com/pccbbs/thinkcentre_pdf/m710q_10yc_hmm.pdf" },
    ],
  }),
  m({
    slug: "lenovo-thinkcentre-m720q",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M720q Tiny", shortName: "M720q",
    released: 2018, chipset: "B360",
    cpus: ["i3-8100t", "i5-8500t", "i5-9500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "riser-x8",
    nic: "Intel I219-V", extraNicOption: "PCIe x8 card via Lenovo riser (replaces the 2.5\" bay)", vpro: "no", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["m720q", "m720 tiny", "thinkcentre tiny"],
    notes: [
      "The PCIe riser is the reason this model is popular for routers (OPNsense/pfSense) and 10GbE: it takes a low-profile PCIe card.",
      "Owners commonly run 64 GB (2×32 GB), but Lenovo's official maximum is 32 GB.",
      "Installing the riser card uses the space of the 2.5\" drive bay.",
    ],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [{ label: "Lenovo User Guide & Hardware Maintenance Manual", url: "https://download.lenovo.com/pccbbs/thinkcentre_pdf/m720q_ughmm_en.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m920q",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M920q Tiny", shortName: "M920q",
    released: 2018, chipset: "Q370",
    cpus: ["i5-8500t", "i5-9500t", "i7-8700t", "i7-9700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "riser-x8",
    nic: "Intel I219-LM", extraNicOption: "PCIe x8 card via Lenovo riser (replaces the 2.5\" bay)", vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["m920q", "m920 tiny"],
    notes: [
      "Only one M.2 NVMe slot. The two-slot model is the M920x, a common mix-up in listings.",
      "Business chipset (Q370) and I219-LM Ethernet; vPro/AMT remote management on vPro CPU configurations.",
    ],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [{ label: "Lenovo User Guide & Hardware Maintenance Manual", url: "https://download.lenovo.com/pccbbs/thinkcentre_pdf/m920q_ughmm_en.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m920x",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M920x Tiny", shortName: "M920x",
    released: 2018, chipset: "Q370",
    cpus: ["i5-8500t", "i5-9500t", "i7-8700t", "i7-9700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 2, sata25: 1 }, pcieSlot: "gpu-option",
    nic: "Intel I219-LM", extraNicOption: "PCIe 3.0 x8 low-profile slot (Lenovo lists an Intel I350-T4 NIC option; uses the 2.5\" bay space)", vpro: "some-skus", psuW: [135],
    idleW: null, confidence: "high", searchAliases: ["m920x"],
    notes: [
      "Two M.2 NVMe slots, which makes it a good pick for ZFS mirrors or a boot + data split.",
      "Usually costs more than the M920q on the used market because it is rarer.",
    ],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [{ label: "Lenovo PSREF spec sheet", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920x_Tiny/ThinkCentre_M920x_Tiny_Spec.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m75q-gen-1",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M75q-1 Tiny", shortName: "M75q-1",
    released: 2019, chipset: "AMD PRO 500",
    cpus: ["r5-3400ge"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Realtek RTL8111EPV", extraNicOption: null, vpro: null, psuW: [65, 135],
    idleW: null, confidence: "high", searchAliases: ["m75q-1", "m75q gen 1"],
    notes: ["AMD Ryzen PRO APU. Good multi-thread value, weaker media-server support than Intel Quick Sync."],
    sources: [{ label: "Lenovo PSREF spec sheet", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M75q_Tiny/ThinkCentre_M75q_Tiny_Spec.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m75q-gen-2",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M75q Gen 2 Tiny", shortName: "M75q Gen 2",
    pageUpdated: "2026-12-04",
    released: 2020, chipset: "AMD PRO 500",
    cpus: ["r5-4650ge", "r7-4750ge"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200 },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2242, 2280] }, pcieSlot: "none",
    nic: "Realtek RTL8111FP or RTL8111HN", extraNicOption: null, vpro: null, psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["m75q gen 2", "m75q-2"],
    notes: ["Lenovo lists 2242 and 2280 NVMe formats for the single SSD slot; the other M.2 connector is for WLAN. Check the mounting point on a used unit before ordering a shorter drive.", "6–8 Zen 2 cores at 35 W: one of the strongest CPUs in this class for VMs and containers."],
    sources: [{ label: "Lenovo PSREF spec sheet", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M75q_Gen_2/ThinkCentre_M75q_Gen_2_Spec.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m70q-gen-1",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M70q Gen 1 Tiny", shortName: "M70q Gen 1",
    released: 2020, chipset: "H470",
    cpus: ["i3-10100t", "i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-V", extraNicOption: null, vpro: "no", psuW: [65, 90, 135],
    idleW: null, confidence: "high", searchAliases: ["m70q", "m70q gen 1"],
    notes: ["10th gen adds Hyper-Threading to i3/i5 T-series chips (e.g. i5-10500T is 6C/12T)."],
    sources: [{ label: "Lenovo PSREF spec sheet", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M70q/ThinkCentre_M70q_Spec.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m90q-gen-1",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M90q Gen 1 Tiny", shortName: "M90q Gen 1",
    pageUpdated: "2026-12-04",
    released: 2020, chipset: "Q470",
    cpus: ["i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933 },
    storage: { m2Nvme: 2, sata25: 1, m2FormFactors: [2242, 2280] }, pcieSlot: "riser-x8",
    nic: "Intel I219-LM", extraNicOption: "Lenovo lists an Intel I350-T4 NIC option in its low-profile PCIe x8 slot (uses the 2.5\" bay space)", vpro: "some-skus", psuW: [65, 90, 135, 230],
    idleW: null, confidence: "high", searchAliases: ["m90q", "m90q gen 1"],
    notes: ["Lenovo lists both 2242 and 2280 NVMe drive options, and two SSD slots. Before buying a shorter drive, check its mounting point; the third M.2 connector is for WLAN.", "Two M.2 slots plus 10th-gen CPUs with Hyper-Threading: a strong Proxmox node if priced near an M920q."],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [{ label: "Lenovo PSREF spec sheet", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M90q/ThinkCentre_M90q_Spec.pdf" }],
  }),

  // ---------------- Dell OptiPlex Micro ----------------
  m({
    slug: "dell-optiplex-3050-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 3050 Micro", shortName: "OptiPlex 3050 Micro",
    released: 2017, chipset: null,
    cpus: ["i3-7100t", "i5-7500t", "i5-6500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Realtek RTL8111HSD", extraNicOption: null, vpro: "no", psuW: [65],
    idleW: null, confidence: "high", searchAliases: ["3050 micro", "optiplex 3050"],
    notes: ["Budget line. Often the cheapest way into a 7th-gen Quick Sync box for a single-service server."],
    sources: [{ label: "Dell Owner's Manual", url: "https://dl.dell.com/topics/pdf/optiplex-3050-desktop_owners-manual_en-us.pdf" }],
  }),
  m({
    slug: "dell-optiplex-7050-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7050 Micro", shortName: "OptiPlex 7050 Micro",
    released: 2017, chipset: null,
    cpus: ["i5-6500t", "i5-7500t", "i7-7700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-V", extraNicOption: null, vpro: null, psuW: [65, 130],
    idleW: null, confidence: "high", searchAliases: ["7050 micro", "optiplex 7050"],
    notes: ["Check the CPU in a listing: 6th-gen units lack 10-bit HEVC hardware decode, 7th-gen units have it."],
    sources: [{ label: "Dell Owner's Manual", url: "https://dl.dell.com/topics/pdf/optiplex-7050-desktop_owners-manual_en-us.pdf" }],
  }),
  m({
    slug: "dell-optiplex-3060-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 3060 Micro", shortName: "OptiPlex 3060 Micro",
    released: 2018, pageUpdated: "2026-12-08", chipset: "H370",
    cpus: ["i3-8100t", "i5-8500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666, speedByCpu: "up to 2666 MT/s, or 2400 MT/s with Celeron, Pentium and Core i3 processors" },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2280], wifiM2: "Separate 2230 slot for Wi-Fi." }, pcieSlot: "none",
    nic: "Realtek RTL8111HSD-CG", extraNicOption: null, vpro: "no", psuW: [65],
    idleW: null, confidence: "high", searchAliases: ["3060 micro", "optiplex 3060"],
    notes: ["Dell’s system-board connector table specifies a 2280 storage drive. Check the mounting position in a seller’s photo before buying a shorter 2230 SSD."],
    sources: [
      { label: "Dell OptiPlex 3060 Micro Setup and Specifications", url: "https://dl.dell.com/topicspdf/optiplex-3060-desktop_specifications3_en-us.pdf" },
      { label: "Dell OptiPlex 3060 Micro Service Manual", url: "https://dl.dell.com/topics/pdf/optiplex-3060-desktop_owners-manual5_en-us.pdf" },
    ],
  }),
  m({
    slug: "dell-optiplex-7060-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7060 Micro", shortName: "OptiPlex 7060 Micro",
    released: 2018, chipset: "Q370",
    cpus: ["i5-8500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [90, 130],
    idleW: null, confidence: "high", searchAliases: ["7060 micro", "optiplex 7060"],
    notes: ["No PCIe expansion. If you need a second NIC, use USB Ethernet or pick an M720q/M920q instead."],
    sources: [{ label: "Dell Setup and Specifications", url: "https://dl.dell.com/topicspdf/optiplex-7060-desktop_specifications3_en-us.pdf" }],
  }),
  m({
    slug: "dell-optiplex-3070-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 3070 Micro", shortName: "OptiPlex 3070 Micro",
    released: 2019, chipset: "H370",
    cpus: ["i3-9100t", "i5-9500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Realtek RTL8111HSD", extraNicOption: null, vpro: "no", psuW: null,
    idleW: null, confidence: "high", searchAliases: ["3070 micro", "optiplex 3070"],
    notes: [],
    sources: [{ label: "Dell Setup and Specifications", url: "https://dl.dell.com/topics/pdf/optiplex-3070-desktop_owners-manual5_en-us.pdf" }],
  }),
  m({
    slug: "dell-optiplex-7070-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7070 Micro", shortName: "OptiPlex 7070 Micro",
    released: 2019, chipset: "Q370",
    cpus: ["i5-9500t", "i7-9700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [90, 130],
    idleW: null, confidence: "high", searchAliases: ["7070 micro", "optiplex 7070"],
    notes: [],
    sources: [{ label: "Dell Setup and Specifications", url: "https://dl.dell.com/content/manual51595716-dell-optiplex-7070-micro-setup-and-specifications.pdf?language=en-us" }],
  }),
  m({
    slug: "dell-optiplex-3080-micro",
    pageUpdated: "2026-12-05",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 3080 Micro", shortName: "OptiPlex 3080 Micro",
    released: 2020, chipset: "B460",
    cpus: ["i3-10100t", "i5-10500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2666 },
    storage: {
      m2Nvme: 1,
      sata25: 1,
      m2FormFactors: [2230, 2280],
      wifiM2: "Separate M.2 2230 slot for Wi-Fi/Bluetooth; not an SSD slot.",
      sataAssembly: {
        note: "The 2.5-inch caddy slides into a connector on the system board. If buying an M.2-only unit, ask for an inside photo to check that the slide-in assembly is included.",
        guideUrl: "https://www.dell.com/support/resources/en-ca/3dviewer/ca0600m3080001502a/how-to-replace-the-hard-drive-25-inch-on-a-optiplex-micro-3080",
      },
    }, pcieSlot: "none",
    nic: "Realtek RTL8111HSD", extraNicOption: null, vpro: "no", psuW: null,
    adapterNote: {
      note: "Dell lists a 65 W, 4.5 mm adapter for its i3-10100T and i5-10500T configurations. Check the adapter against the label or service tag of the unit you are buying.",
      sourceUrl: "https://www.dell.com/en-in/shop/dell-65w-45mm-ac-adapter/apd/450-ajwr/pc-accessories",
    },
    idleW: null, confidence: "high", searchAliases: ["3080 micro", "optiplex 3080"],
    notes: ["If a listing says XCTO or BTX, do not use that label to assume the CPU, memory or SSD included. Ask for a recent BIOS or system information photo. Dell can show the original configuration from the Service Tag, but a refurbisher may have changed the parts."],
    sources: [
      { label: "Dell Setup and Specifications", url: "https://dl.dell.com/content/manual40950501-optiplex-3080-micro-setup-and-specifications.pdf?language=en-us" },
      { label: "Dell: check the original configuration using the Service Tag", url: "https://www.dell.com/support/kbdoc/en-in/000125283/how-to-check-the-system-configuration-on-your-dell-system" },
    ],
  }),
  m({
    slug: "dell-optiplex-7080-micro",
    pageUpdated: "2026-12-05",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7080 Micro", shortName: "OptiPlex 7080 Micro",
    released: 2020, chipset: "Q470",
    cpus: ["i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933, speedByCpu: "2666 MT/s with Pentium/Core i3/i5; 2933 MT/s with Core i7/i9 (2666 MT/s in Brazil)" },
    storage: {
      m2Nvme: 2, sata25: 1,
      m2Layout: "one 2230/2280 slot and one 2280-only slot",
      wifiM2: "Separate M.2 2230 slot for Wi-Fi/Bluetooth; not an SSD slot.",
      sataAssembly: {
        note: "The 2.5-inch assembly slides into the system-board connector. If the unit only comes with an M.2 SSD, ask the seller whether the slide-in drive assembly is included.",
        guideUrl: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_sm/installing-the-25-in-hard-drive-assembly?guid=guid-27670789-bfea-4833-b013-3d6e963e8cc0&lang=en-us",
      },
    }, pcieSlot: "gpu-option",
    pcieNote: {
      note: "Half-height PCIe Gen3 x8. Dell documents factory graphics and optional Ethernet configurations. The connector does not guarantee fit, bracket, cooling or power for arbitrary cards.",
      sourceUrl: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_sm/installing-the-graphics-card?guid=guid-e4143e8e-bbd6-4a47-b8c9-cb00cd29b3ff&lang=en-us",
    },
    nic: "Intel I219-LM", extraNicOption: "Dell lists optional second GbE or 5/2.5GbE Ethernet on select configurations", vpro: "some-skus", psuW: [90, 130, 180],
    internalNicNote: {
      checks: "Check a rear photo for a second RJ45 jack, then confirm the installed card and Dell riser/bracket. The Service Tag shows original configuration, not what a refurbishment may have changed.",
      specUrl: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/add-in-cards?guid=guid-7b487717-fa50-460f-911e-bcd9c20cfe60&lang=en-us",
      serviceUrl: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_sm/installing-the-network-interface-card?guid=guid-b694f38f-806a-4f2c-ba17-a60c04f4e373&lang=en-us",
    },
    lanUpgrades: [{ speed: "2.5GbE", via: "Dell-listed 5/2.5GbE PCIe x1 add-in card on select configurations", basis: "official" }],
    idleW: null, confidence: "high", searchAliases: ["7080 micro", "optiplex 7080"],
    adapterNote: {
      note: "Dell lists 90 W or 130 W (4.5 × 2.9 mm) for 35 W CPUs, and 180 W (7.4 × 5.1 mm) for 65 W CPU configurations with discrete graphics. Match the adapter to the exact unit.",
      sourceUrl: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/power-adapter?guid=guid-01262469-b09d-48e0-8ab4-fdbeee523023&lang=en-us",
    },
    notes: [],
    sources: [
      { label: "Dell Setup and Specifications", url: "https://dl.dell.com/topics/pdf/optiplex-7080-desktop_owners-manual2_en-us.pdf" },
      { label: "Dell 7080 Micro memory specifications", url: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/memory?guid=guid-f806e6f5-3400-4366-90f0-4ca5c3361116&lang=en-us" },
    ],
  }),

  m({
    slug: "dell-optiplex-5000-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 5000 Micro", shortName: "OptiPlex 5000 Micro",
    released: 2022, pageUpdated: "2026-12-06", chipset: "Q670",
    cpus: ["i3-12100t", "i5-12500t", "i7-12700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200 },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2230, 2280], wifiM2: "Separate 2230 Wi-Fi/Bluetooth slot." },
    pcieSlot: "none", nic: null, extraNicOption: null, vpro: "some-skus", psuW: [90, 130],
    idleW: null, confidence: "high", searchAliases: ["5000 micro", "optiplex 5000 mff"],
    notes: ["The Micro has one NVMe storage slot and one 2.5-inch SATA position. Confirm the drive bracket is included if the machine was sold with only M.2 storage."],
    sources: [
      { label: "Dell OptiPlex 5000 Micro Setup and Specifications (storage and internal slots)", url: "https://www.dell.com/support/manuals/en-us/optiplex-5000-micro/optiplex_5000_mff_setup_specs/internal-slots?guid=guid-647a9bd6-0be5-4b27-9df1-31e3c269abed&lang=en-us" },
      { label: "Dell OptiPlex 5000 Micro memory specifications", url: "https://www.dell.com/support/manuals/en-us/optiplex-5000-micro/optiplex_5000_mff_setup_specs/memory?guid=guid-e9d2ea83-38a4-431d-803c-96d63c1dbc34&lang=en-us" },
    ],
  }),
  m({
    slug: "dell-optiplex-7000-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7000 Micro (DDR4 configuration)", shortName: "OptiPlex 7000 Micro DDR4",
    released: 2022, pageUpdated: "2026-12-06", chipset: "Q670",
    cpus: ["i3-12100t", "i5-12500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200 },
    storage: { m2Nvme: 2, sata25: 0, m2FormFactors: [2230, 2280], wifiM2: "Separate 2230 Wi-Fi/Bluetooth slot." },
    pcieSlot: "none", nic: null, extraNicOption: null, vpro: "some-skus", psuW: [90, 130],
    idleW: null, confidence: "high", searchAliases: ["7000 micro", "optiplex 7000 mff", "7000 micro ddr4"],
    notes: [
      "This entry covers 35 W CPU configurations with DDR4. Dell also documents DDR5-4800 configurations. Verify which memory type the exact unit takes before ordering SO-DIMMs.",
      "Dell specifies two NVMe SSD positions. The 7000 Micro does not have the 2.5-inch bay documented for the 5000 Micro.",
    ],
    sources: [
      { label: "Dell OptiPlex 7000 Micro Setup and Specifications", url: "https://www.dell.com/support/manuals/en-us/optiplex-7000-micro/optiplex_7000_mff_setup_specs/Set-up-your-computer?guid=guid-a1f69421-4271-481e-8fc2-b2420778acee&lang=en-us" },
      { label: "Dell OptiPlex 7000 Micro memory specifications", url: "https://www.dell.com/support/manuals/en-us/optiplex-7000-micro/optiplex_7000_mff_setup_specs/memory?guid=guid-e9d2ea83-38a4-431d-803c-96d63c1dbc34&lang=en-us" },
    ],
  }),
  m({
    slug: "dell-optiplex-7010-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex Micro 7010", shortName: "OptiPlex Micro 7010",
    released: 2023, pageUpdated: "2026-12-06", chipset: "Q670",
    cpus: ["i3-12100t", "i5-12500t", "i5-13500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200 },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2230, 2280], wifiM2: "Separate 2230 Wi-Fi/Bluetooth slot." },
    pcieSlot: "none", nic: "Intel I219-LM", extraNicOption: null, vpro: null, psuW: null,
    idleW: null, confidence: "high", searchAliases: ["7010 micro", "optiplex 7010 mff"],
    notes: ["This entry covers the 2023 standard Micro. Confirm the chassis and motherboard against the Service Tag before buying DDR4 memory or a drive assembly. Dell documents the Micro Plus separately."],
    sources: [
      { label: "Dell OptiPlex Micro 7010 Owner’s Manual (storage configurations)", url: "https://www.dell.com/support/manuals/en-us/optiplex-7010-micro/optiplex-micro-7010-owners-manual/storage?guid=guid-0e172724-3ca9-42d4-ad08-97cc95069e8f&lang=en-us" },
      { label: "Dell OptiPlex Micro 7010 memory specifications", url: "https://www.dell.com/support/manuals/en-us/optiplex-7010-micro/optiplex-micro-7010-owners-manual/memory?guid=guid-e9d2ea83-38a4-431d-803c-96d63c1dbc34&lang=en-us" },
    ],
  }),

  // ---------------- HP EliteDesk / ProDesk Mini ----------------
  m({
    slug: "hp-elitedesk-800-g2-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G2 Mini", shortName: "EliteDesk 800 G2 Mini",
    released: 2016, chipset: "Q170",
    cpus: ["i5-6500t", "i7-6700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2133 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [65],
    idleW: null, confidence: "check", searchAliases: ["800 g2 mini", "elitedesk g2"],
    notes: [
      "Cheap, but 6th-gen Quick Sync cannot hardware-decode 10-bit HEVC. Owners in 2026 describe it as fine for light services, not for 4K Plex.",
    ],
    sources: [{ label: "HP Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c04828077.pdf" }],
  }),
  m({
    slug: "hp-elitedesk-800-g3-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G3 Mini", shortName: "EliteDesk 800 G3 Mini",
    released: 2017, chipset: "Q270",
    cpus: ["i5-6500t", "i5-7500t", "i7-7700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module", vpro: "some-skus", psuW: [65],
    idleW: null, confidence: "check", searchAliases: ["800 g3 mini", "elitedesk g3"],
    notes: ["HP's service guide describes one M.2 SSD slot (under the drive cage) plus a 2.5\" bay."],
    sources: [{ label: "HP Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c05381695.pdf" }],
  }),
  m({
    slug: "hp-elitedesk-800-g4-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G4 Mini", shortName: "EliteDesk 800 G4 Mini",
    released: 2018, chipset: "Q370",
    cpus: ["i5-8500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 2, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module (e.g. second Ethernet port)", vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["800 g4 mini", "elitedesk g4", "elitedesk 800 g4"],
    notes: [
      "Up to three drives: HP QuickSpecs list two internal M.2 SSD connectors (2230 or 2280) plus one 2.5\" SATA bay.",
      "The Flex IO port can take an HP network module, giving a second NIC without USB adapters.",
      "Owners commonly run 64 GB, but HP's official maximum is 32 GB.",
    ],
    sources: [{ label: "HP QuickSpecs (EliteDesk 800 G4)", url: "https://h20195.www2.hp.com/v2/getpdf.aspx/c06040430.pdf" }, { label: "HP Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c06063157.pdf" }],
  }),
  m({
    slug: "hp-elitedesk-800-g5-mini",
    pageUpdated: "2026-12-05",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G5 Mini", shortName: "EliteDesk 800 G5 Mini",
    released: 2019, chipset: "Q370",
    cpus: ["i5-9500t", "i7-9700t"],
    ram: {
      slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666,
      capacityDisagreement: {
        otherGB: 64,
        details: "HP’s 2019 service guide lists 32 GB (2 × 16 GB). Its Desktop Mini datasheet lists up to 64 GB. The sources do not establish support for every configuration. Check the exact HP product number before buying a 2 × 32 GB kit.",
      },
    },
    storage: {
      m2Nvme: 2, sata25: 1, m2FormFactors: [2230, 2280],
      wifiM2: "Separate 2230 slot for Wi-Fi, not a third SSD slot.",
      sataConfigNote: "The 2.5-inch drive cage and separate graphics card are alternative configurations. Check the seller’s photos for the drive cage and cable before buying a SATA drive.",
    }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module", vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "check", searchAliases: ["800 g5 mini", "elitedesk g5"],
    notes: ["HP documents two 2230/2280 M.2 storage slots. If buying a short 2230 drive, check that the used unit includes the correct mounting hardware."],
    sources: [
      { label: "HP Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c06439994.pdf" },
      { label: "HP EliteDesk 800 G5 Desktop Mini datasheet (memory and storage)", url: "https://h20195.www2.hp.com/v2/getpdf.aspx/4AA7-5436EEAP.pdf#page=2" },
    ],
  }),
  m({
    slug: "hp-elitedesk-800-g6-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G6 Mini", shortName: "EliteDesk 800 G6 Mini",
    released: 2020, chipset: "Q470",
    cpus: ["i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933 },
    storage: { m2Nvme: 2, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module", vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "check", searchAliases: ["800 g6 mini", "elitedesk g6"],
    notes: [],
    sources: [],
  }),
  m({
    slug: "hp-prodesk-600-g3-mini",
    brand: "HP", family: "ProDesk Mini", name: "HP ProDesk 600 G3 Mini", shortName: "ProDesk 600 G3 Mini",
    released: 2017, chipset: null,
    cpus: ["i5-6500t", "i5-7500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: null, extraNicOption: null, vpro: "no", psuW: [65],
    idleW: null, confidence: "check", searchAliases: ["600 g3 mini", "prodesk g3"],
    notes: ["Frequently sold in 3-packs for Proxmox/K3s clusters in 2026."],
    sources: [{ label: "HP Maintenance and Service Guide (800 G3 / 600 G3 Mini)", url: "https://h10032.www1.hp.com/ctg/Manual/c05381695.pdf" }],
  }),
  m({
    slug: "hp-prodesk-400-g4-mini",
    brand: "HP", family: "ProDesk Mini", name: "HP ProDesk 400 G4 Mini", shortName: "ProDesk 400 G4 Mini",
    released: 2018, pageUpdated: "2026-12-06", chipset: null,
    cpus: ["i3-8100t", "i5-8500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400 },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2230, 2280], wifiM2: "Separate M.2 Wi-Fi option." },
    pcieSlot: "none", nic: null, extraNicOption: null, vpro: null, psuW: [65],
    idleW: null, confidence: "high", searchAliases: ["400 g4 mini", "prodesk 400 g4 desktop mini"],
    notes: ["The service guide specifies up to 32 GB and gives DDR4-2400 memory timings. Its parts list also includes DDR4-2666 modules. Check the installed CPU and BIOS for the actual operating speed."],
    sources: [
      { label: "HP ProDesk 400 G4 Desktop Mini Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c06042257.pdf" },
    ],
  }),
  m({
    slug: "hp-prodesk-600-g4-mini",
    brand: "HP", family: "ProDesk Mini", name: "HP ProDesk 600 G4 Mini", shortName: "ProDesk 600 G4 Mini",
    released: 2018, pageUpdated: "2026-12-06", chipset: null,
    cpus: ["i3-8100t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400 },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2280], wifiM2: "Separate M.2 Wi-Fi option." },
    pcieSlot: "none", nic: null, extraNicOption: null, vpro: null, psuW: [65],
    idleW: null, confidence: "high", searchAliases: ["600 g4 mini", "prodesk 600 g4 desktop mini"],
    notes: ["The service guide specifies 32 GB across two SO-DIMM slots and lists an M.2 2280 NVMe drive. Obtain the 2.5-inch cage and connector before ordering a SATA drive."],
    sources: [
      { label: "HP ProDesk 600 G4 Desktop Mini Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c06053268.pdf" },
    ],
  }),
  m({
    slug: "hp-prodesk-600-g6-mini",
    brand: "HP", family: "ProDesk Mini", name: "HP ProDesk 600 G6 Mini", shortName: "ProDesk 600 G6 Mini",
    released: 2020, pageUpdated: "2026-12-06", chipset: "Q470",
    cpus: ["i3-10100t", "i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2666, speedByCpu: "up to 2666 MT/s for Core i5 and below; verify the speed for the exact Core i7 configuration" },
    storage: {
      m2Nvme: 2, sata25: 1, m2FormFactors: [2280],
      wifiM2: "Separate 2230 slot for Wi-Fi.",
      sataConfigNote: "HP states that M.2-storage factory configurations omit the SATA bracket. Check for the model-specific bracket before buying a 2.5-inch drive.",
    },
    pcieSlot: "none", nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["600 g6 mini", "prodesk 600 g6 desktop mini"],
    notes: ["HP lists factory-configured vPro on eligible CPUs. The listed Flex Port options do not include Ethernet."],
    adapterNote: {
      note: "HP lists a 65 W adapter and specifies the 90 W adapter for 65 W CPU configurations. Confirm the exact CPU and power adapter before buying.",
      sourceUrl: "https://h30434.www3.hp.com/psg/attachments/psg/Business-PC-Workstation-POS/39001/1/c06640111.pdf",
    },
    sources: [
      { label: "HP ProDesk 600 G6 QuickSpecs (Desktop Mini, c06640111)", url: "https://h30434.www3.hp.com/psg/attachments/psg/Business-PC-Workstation-POS/39001/1/c06640111.pdf" },
    ],
  }),
  m({
    slug: "hp-elitedesk-705-g4-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 705 G4 Mini", shortName: "EliteDesk 705 G4 Mini",
    released: 2018, chipset: null,
    cpus: ["r5-2400ge"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Realtek RTL8111EPH", extraNicOption: null, vpro: null, psuW: [65],
    idleW: null, confidence: "high", searchAliases: ["705 g4 mini", "elitedesk 705"],
    notes: ["AMD APU variant of the EliteDesk Mini line."],
    sources: [{ label: "HP QuickSpecs (EliteDesk 705 G4)", url: "https://h20195.www2.hp.com/v2/getpdf.aspx/c06040429.pdf" }, { label: "HP Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c06112892.pdf" }],
  }),

  // ---------------- HP, 11th/12th gen (added 2026-09) ----------------
  m({
    slug: "hp-elitedesk-800-g8-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G8 Mini", shortName: "EliteDesk 800 G8 Mini",
    released: 2021, chipset: "Q570",
    cpus: ["i5-11400t", "i5-11500t", "i5-11600t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200 },
    storage: { m2Nvme: 2, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module", vpro: "some-skus", psuW: [90],
    idleW: null, confidence: "high", searchAliases: ["800 g8 mini", "elitedesk g8", "elitedesk 800 g8"],
    notes: [
      "11th-gen (Rocket Lake) Intel graphics add AV1 hardware decode, which no 6th–10th gen box in this list has.",
      "HP's QuickSpecs lists 64 GB (2 × SODIMM DDR4-3200) as the official maximum.",
      "When a second M.2 SSD is fitted in the factory M.2 storage configuration, there is no SATA drive bracket: check a listing includes the 2.5\" caddy if you need it.",
    ],
    sources: [{ label: "HP QuickSpecs: EliteDesk 800 G8 (c07048012)", url: "https://h20195.www2.hp.com/v2/GetPDF.aspx/c07048012.pdf" }],
  }),
  m({
    slug: "hp-elite-mini-800-g9",
    brand: "HP", family: "Elite Mini", name: "HP Elite Mini 800 G9", shortName: "Elite Mini 800 G9",
    released: 2022, chipset: "Q670",
    cpus: ["i3-12100t", "i5-12500t", "i5-13500t"],
    ram: { slots: 2, type: "DDR5", maxOfficialGB: 64, speedMTs: 4800 },
    storage: { m2Nvme: 2, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO: Intel I226-V 2.5GbE port (factory option)", vpro: "some-skus", psuW: null,
    idleW: null, confidence: "high", searchAliases: ["800 g9 mini", "elite mini g9", "elitedesk 800 g9"],
    lanUpgrades: [{ speed: "2.5GbE", via: "Flex IO port with an Intel I226-V 2.5GbE controller (must be configured at purchase)", basis: "official" }],
    notes: [
      "The first generation in this list with DDR5: older DDR4 SODIMMs do not fit.",
      "12th/13th-gen Intel graphics decode AV1 in hardware, the most future-proof option here for Plex or Jellyfin.",
      "Power adapter wattage varies by configuration (HP lists several external supplies); check the label on the one included.",
    ],
    sources: [{ label: "HP QuickSpecs: Elite Series 800 G9 (c08017769)", url: "https://h20195.www2.hp.com/v2/GetPDF.aspx/c08017769.pdf" }],
  }),
];

export function getModel(slug: string): Model | undefined {
  return MODELS.find((x) => x.slug === slug);
}
