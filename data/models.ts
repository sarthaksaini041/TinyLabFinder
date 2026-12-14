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

export const HP_705_G4_MINI = "hp-elitedesk-705-g4-mini";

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
  /** Vendor-listed examples not yet modeled by the CPU/media catalog. */
  additionalCpuOptions?: { name: string; cores: number; threads: number }[];
  ram: { slots: number; type: "DDR4" | "DDR5"; maxOfficialGB: number; speedMTs: number; speedByCpu?: string; capacityDisagreement?: { otherGB: number; details: string } };
  storage: {
    m2Nvme: number;
    sata25: number;
    /** Use for recommendations when documented simultaneous configurations are fewer than the listed connectors. */
    documentedSimultaneousDriveLimit?: number;
    /** Alternative device lengths for the same SSD slot(s), not extra slots. */
    m2FormFactors?: number[];
    /** Different length support on individual SSD slots. */
    m2Layout?: string;
    wifiM2?: string;
    /** On these configurations the documented internal NIC uses the 2.5-inch bay. */
    internalNicReplacesSataBay?: true;
    /** Lenovo PSREF, Expansion Slots: a fitted PCIe card rules out the 2.5-inch drive. */
    pcieCardReplacesSataBay?: true;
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
    slug: "lenovo-thinkcentre-m710q",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M710q Tiny", shortName: "M710q",
    released: 2017, chipset: "B250",
    pageUpdated: "2026-12-10",
    cpus: ["i3-7100t", "i5-7500t", "i5-6500t", "i7-7700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400, speedByCpu: "up to 2133 MT/s on the i5-6500T or 2400 MT/s on the i3-7100T, i5-7500T and i7-7700T" },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-V", extraNicOption: null, vpro: "no", psuW: [65, 90],
    idleW: null, confidence: "check", searchAliases: ["m710q", "m710 tiny"],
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
    released: 2018, chipset: "B360", pageUpdated: "2026-12-12",
    cpus: ["i3-8100t", "i5-8500t", "i5-9500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666, speedByCpu: "up to 2400 MT/s on the i3-8100T or 2666 MT/s on the i5-8500T, i5-9500T and i7-8700T" },
    storage: { pcieCardReplacesSataBay: true, internalNicReplacesSataBay: true, m2Nvme: 1, sata25: 1, m2FormFactors: [2242, 2280], wifiM2: "Separate WLAN M.2 slot; not a second SSD slot" }, pcieSlot: "riser-x8",
    nic: "Intel I219-V", extraNicOption: "Optional Intel I350-T4 with four 1GbE ports (PCIe x4 card in x8 riser; uses the 2.5-inch bay space)", vpro: "no", psuW: [65, 90, 135],
    adapterNote: { note: "Lenovo lists 65 W, 90 W and 135 W adapters, and a no-adapter configuration. Check which adapter the exact machine requires and whether one comes with the listing; these are not idle power figures.", sourceUrl: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M720_Tiny/ThinkCentre_M720_Tiny_Spec.html" },
    idleW: null, confidence: "high", searchAliases: ["m720q", "m720 tiny", "thinkcentre tiny"],
    notes: [
      "Connecting a USB-C monitor? The front USB-C port alone does not establish display support. Lenovo lists USB-C with DisplayPort as an optional rear port; ask for a rear-panel photo if you need that connector. Standard rear HDMI and DisplayPort can drive two independent displays. A third direct display needs an installed video option, not a blank plate or serial port.",
      "Mounting the M720q behind a monitor? Lenovo lists a VESA bracket kit for 75 mm and 100 mm hole patterns, but a used Tiny may come without it. Check the listing photo for the bracket and screws, then check your monitor’s manual. If a stand or arm already uses those holes, confirm that the two mounts can share them before buying.",
      "Lenovo lists 2242 and 2280 PCIe NVMe drives as alternatives for the same M.2 SSD slot. Check the mounting point or bracket on the used unit before ordering a shorter drive.",
      "The PCIe riser is the reason this model is popular for routers (OPNsense/pfSense) and 10GbE: it takes a low-profile PCIe card.",
      "Owners commonly run 64 GB (2×32 GB), but Lenovo's official maximum is 32 GB.",
      "Installing the riser card uses the space of the 2.5\" drive bay.",
    ],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [
      { label: "Lenovo ThinkCentre M720 Tiny PSREF (memory, monitor support, VESA mounting, ports, storage and power)", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M720_Tiny/ThinkCentre_M720_Tiny_Spec.html" },
      { label: "Lenovo User Guide & Hardware Maintenance Manual", url: "https://download.lenovo.com/pccbbs/thinkcentre_pdf/m720q_ughmm_en.pdf" },
    ],
  }),
  m({
    slug: "lenovo-thinkcentre-m920q",
    pageUpdated: "2026-12-13",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M920q Tiny", shortName: "M920q",
    released: 2018, chipset: "Q370",
    cpus: ["i5-8500t", "i5-9500t", "i7-8700t", "i7-9700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { pcieCardReplacesSataBay: true, internalNicReplacesSataBay: true, m2Nvme: 1, sata25: 1 }, pcieSlot: "riser-x8",
    nic: "Intel I219-LM", extraNicOption: "PCIe x8 card via Lenovo riser (replaces the 2.5\" bay)", vpro: "some-skus", psuW: [65, 90, 135],
    adapterNote: { note: "Lenovo lists 65 W, 90 W and 135 W options, plus configurations without an adapter. Ask for a photo of the adapter label and check the required wattage for the exact machine. These ratings are not idle power measurements.", sourceUrl: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920_Tiny/ThinkCentre_M920_Tiny_Spec.html" },
    idleW: null, confidence: "high", searchAliases: ["m920q", "m920 tiny"],
    notes: [
      "Need Thunderbolt 3 on an M920q? A USB-C socket is not proof. Lenovo lists a rear USB-C option with DisplayPort separately from the Thunderbolt 3 PCIe x4 card. Check the installed card or parts list before buying a dock.",
      "The Thunderbolt card takes the only PCIe slot, so you cannot add a PCIe network card alongside it. It also rules out the 2.5-inch drive bay. Plan on M.2 storage if you need that card.",
      "Only one M.2 NVMe slot. The two-slot model is the M920x, a common mix-up in listings.",
      "Business chipset (Q370) and I219-LM Ethernet; vPro/AMT remote management on vPro CPU configurations.",
    ],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [{ label: "Lenovo M920 Tiny PSREF: optional rear ports, expansion slots, drive fit and power", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920_Tiny/ThinkCentre_M920_Tiny_Spec.html" }, { label: "Lenovo User Guide & Hardware Maintenance Manual", url: "https://download.lenovo.com/pccbbs/thinkcentre_pdf/m920q_ughmm_en.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m920x",
    pageUpdated: "2026-12-13",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M920x Tiny", shortName: "M920x",
    released: 2018, chipset: "Q370",
    cpus: ["i5-8500t", "i5-9500t", "i7-8700t", "i7-9700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { pcieCardReplacesSataBay: true, internalNicReplacesSataBay: true, m2Nvme: 2, sata25: 1,
      sataConfigNote: "A PCIe card such as the Radeon RX 560 or Intel I350-T4 takes the space for the 2.5-inch drive and optional rear port modules. For three drives, check that the card is absent and the SATA caddy and cable are included.",
    }, pcieSlot: "gpu-option",
    nic: "Intel I219-LM", extraNicOption: "PCIe 3.0 x8 low-profile slot (Lenovo lists an Intel I350-T4 NIC option; uses the 2.5\" bay space)", vpro: "some-skus", psuW: [135],
    idleW: null, confidence: "high", searchAliases: ["m920x"],
    notes: [
      "Connecting four monitors? Lenovo lists four Mini DisplayPort outputs on the optional Radeon RX 560, up to 4096 × 2160 at 60 Hz on all four. Check a rear photo for the four small sockets and budget for matching cables or adapters. The onboard HDMI and DisplayPort alone do not prove the card is installed.",
      "Two M.2 NVMe slots, which makes it a good pick for ZFS mirrors or a boot + data split.",
      "Usually costs more than the M920q on the used market because it is rarer.",
    ],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [{ label: "Lenovo PSREF: graphics, monitor support, storage and expansion slots", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920x_Tiny/ThinkCentre_M920x_Tiny_Spec.html" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m75q-gen-1",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M75q-1 Tiny", shortName: "M75q-1",
    released: 2019, chipset: "AMD PRO 500",
    pageUpdated: "2026-12-11",
    cpus: ["r5-3400ge"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2242, 2280] }, pcieSlot: "none",
    nic: "Realtek RTL8111EPV", extraNicOption: null, vpro: null, psuW: [65, 135],
    idleW: null, confidence: "high", searchAliases: ["m75q-1", "m75q gen 1"],
    notes: ["Buying an NVMe SSD? Lenovo lists 42 mm (2242, PCIe 3.0 x2) and 80 mm (2280, PCIe 3.0 x4) drives for the single storage slot. Check the mounting point on the used unit. These are drive options, not two SSD sockets or a guaranteed transfer speed.", "Need Wi-Fi or Bluetooth? Lenovo lists configurations without either. Ask the seller for the installed wireless card model or a working Wi-Fi and Bluetooth test instead of assuming both are included.", "AMD Ryzen PRO APU. Good multi-thread value, weaker media-server support than Intel Quick Sync."],
    sources: [{ label: "Lenovo PSREF (storage and wireless options)", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M75q_Tiny/ThinkCentre_M75q_Tiny_Spec.pdf" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m75q-gen-2",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M75q Gen 2 Tiny", shortName: "M75q Gen 2",
    pageUpdated: "2026-12-13",
    released: 2020, chipset: "AMD PRO 500",
    cpus: ["r5-4650ge", "r7-4750ge"],
    additionalCpuOptions: [
      { name: "Ryzen 5 PRO 5650GE", cores: 6, threads: 12 },
      { name: "Ryzen 7 PRO 5750GE", cores: 8, threads: 16 },
    ],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200, speedByCpu: "2666, 2933 or 3200 MT/s depending on the processor" },
    storage: { m2Nvme: 1, sata25: 1, m2FormFactors: [2242, 2280] }, pcieSlot: "none",
    nic: "Realtek RTL8111FP or RTL8111HN", extraNicOption: null, vpro: null, psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["m75q gen 2", "m75q-2"],
    notes: ["Lenovo lists 2242 and 2280 NVMe formats for the single SSD slot; the other M.2 connector is for WLAN. Check the mounting point on a used unit before ordering a shorter drive.", "A DDR4-3200 label on the RAM doesn’t tell you its running speed. Check the CPU in the listing: Lenovo lists 2666 MT/s for the Athlon Silver 3050GE, 2933 MT/s for the Ryzen 5 PRO 3350GE and 3200 MT/s for the Ryzen PRO 4650GE, 4750GE, 5650GE and 5750GE. A faster kit won’t raise the processor’s limit.", "Connecting a USB-C monitor directly? Lenovo lists the front USB-C port for data only. A rear USB-C port with DisplayPort is optional; check the seller’s rear photo for the fitted option before counting on it."],
    sources: [{ label: "Lenovo PSREF specifications and processor list", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M75q_Gen_2/ThinkCentre_M75q_Gen_2_Spec.html" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m70q-gen-1",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M70q Gen 1 Tiny", shortName: "M70q Gen 1",
    released: 2020, chipset: "H470", pageUpdated: "2026-12-13",
    cpus: ["i3-10100t", "i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933, speedByCpu: "up to 2666 MT/s on the i3-10100T and i5-10500T or 2933 MT/s on the i7-10700T" },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-V", extraNicOption: null, vpro: "no", psuW: [65, 90, 135],
    idleW: null, confidence: "high", searchAliases: ["m70q", "m70q gen 1"],
    notes: ["10th gen adds Hyper-Threading to i3/i5 T-series chips (e.g. i5-10500T is 6C/12T).", "Buying for a 4K 60 Hz monitor? Use the built-in DisplayPort with a compatible cable and display. Lenovo lists the onboard DisplayPort up to 4096×2304 at 60 Hz, but the onboard HDMI up to 4096×2160 at 24 Hz. An optional rear port is a separate configuration.",
      "Three monitors? Check a rear photo for a third video output alongside HDMI and DisplayPort. Lenovo lists video on the optional rear USB-C, not the front USB-C. A serial port won’t add a screen.",
      "The dual DisplayPort option fills both rear expansion openings. In MST mode, use those two outputs plus one built-in output for up to three independent displays, not four. Confirm your setup supports MST before buying."
    ],
    sources: [{ label: "Lenovo PSREF (memory, monitor support and optional rear ports)", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M70q/ThinkCentre_M70q_Spec.html" }],
  }),
  m({
    slug: "lenovo-thinkcentre-m90q-gen-1",
    brand: "Lenovo", family: "ThinkCentre Tiny", name: "Lenovo ThinkCentre M90q Gen 1 Tiny", shortName: "M90q Gen 1",
    pageUpdated: "2026-12-14",
    released: 2020, chipset: "Q470",
    cpus: ["i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933, speedByCpu: "up to 2666 MT/s on the i5-10500T or 2933 MT/s on the i7-10700T" },
    storage: { pcieCardReplacesSataBay: true, internalNicReplacesSataBay: true, m2Nvme: 2, sata25: 1, m2FormFactors: [2242, 2280] }, pcieSlot: "riser-x8",
    nic: "Intel I219-LM", extraNicOption: "Optional Intel I350-T4 in the low-profile PCIe x8 slot (uses the 2.5-inch bay and optional port space). Lenovo did not offer this factory option in EMEA; verify the installed card on a used unit", vpro: "some-skus", psuW: [65, 90, 135, 230],
    idleW: null, confidence: "high", searchAliases: ["m90q", "m90q gen 1"],
    notes: ["Need a 4K monitor at 60 Hz? Use the built-in DisplayPort. Lenovo lists up to 4096 × 2304 at 60 Hz there, versus 4096 × 2160 at 24 Hz on the onboard HDMI.", "For three independent displays, check a rear photo for an optional video output alongside HDMI and DisplayPort. The front USB-C socket is not proof of video support. Lenovo lists USB-C with DisplayPort as a rear option, and a PCIe card takes the space needed for optional ports.", "Buying a second NVMe SSD? Two M.2 slots take SSDs. The third is for WLAN. Check the mounting point and the drive model: Lenovo lists 2242 drives in both PCIe 3.0 x2 and x4 versions, and 2280 drives at x4. Length alone does not tell you the lane count.", "Does a dual NVMe listing mean RAID 1 is set up? No. Lenovo supports RAID 0 and 1 for M.2 SSDs but offered factory RAID presets only on special-bid models. If the seller promises a mirror, ask for a storage screen showing RAID 1, both member drives and the array status.", "Two M.2 slots plus 10th-gen CPUs with Hyper-Threading: a strong Proxmox node if priced near an M920q."],
    lanUpgrades: [{ speed: "10GbE", via: "Low-profile PCIe network card in the riser slot (riser and bracket bought separately)", basis: "community" }],
    sources: [{ label: "Lenovo PSREF: memory, storage, RAID, graphics, ports and Ethernet options", url: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M90q/ThinkCentre_M90q_Spec.html" }],
  }),

  // ---------------- Dell OptiPlex Micro ----------------
  m({
    slug: "dell-optiplex-3050-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 3050 Micro", shortName: "OptiPlex 3050 Micro",
    released: 2017, chipset: "Intel B250", pageUpdated: "2026-12-10",
    cpus: ["i3-7100t", "i5-7500t", "i5-6500t", "i3-6100t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400, speedByCpu: "up to 2133 MT/s with the Core i3-6100T or i5-6500T; up to 2400 MT/s with the Core i3-7100T or i5-7500T" },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Realtek RTL8111HSD", extraNicOption: null, vpro: "no", psuW: [65],
    idleW: null, confidence: "high", searchAliases: ["3050 micro", "optiplex 3050"],
    notes: ["For two monitors, look for the fixed HDMI and DisplayPort connectors. The optional rear bay can carry VGA, another DisplayPort, serial or PS/2. Check the actual rear photo before counting it as a video output."],
    sources: [{ label: "Dell Micro Owner's Manual — CPUs and chipset (p. 25, Italian)", url: "https://dl.dell.com/topicspdf/optiplex-3050-desktop_Owner%27s%20Manual_it-it.pdf#page=25" }, { label: "Dell Micro Quick Start Guide — rear panel (p. 2)", url: "https://dl.dell.com/manuals/all-products/esuprt_desktop/esuprt_optiplex_desktop/optiplex-3050-desktop_setup_guide2_en-us.pdf#page=2" }, { label: "Dell Micro memory specifications", url: "https://www.dell.com/support/manuals/en-us/optiplex-3050-micro/optiplex_3050-mff_om/memory-specifications?guid=guid-85ddf2c2-b3f6-468d-a726-83dc04300fa3&lang=en-us" }],
  }),
  m({
    slug: "dell-optiplex-7050-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7050 Micro", shortName: "OptiPlex 7050 Micro",
    released: 2017, chipset: null,
    cpus: ["i5-6500t", "i5-7500t", "i7-7700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2400, speedByCpu: "up to 2133 MT/s with the Core i5-6500T; up to 2400 MT/s with the Core i5-7500T or i7-7700T" },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-V", extraNicOption: null, vpro: null, psuW: [65, 130],
    idleW: null, confidence: "high", searchAliases: ["7050 micro", "optiplex 7050"],
    notes: ["Check the CPU in a listing: 6th-gen units lack 10-bit HEVC hardware decode, 7th-gen units have it.", "Planning a monitor setup? The front USB-C port is data-only: a passive USB-C-to-HDMI or DisplayPort adapter will not provide video. Use the rear HDMI or DisplayPort instead. For a third monitor, check the rear photo for an optional video port rather than assuming one is installed."],
    sources: [{ label: "Dell 7050 specifications — Micro memory and USB-C (p. 2)", url: "https://i.dell.com/sites/doccontent/shared-content/data-sheets/en/Documents/OptiPlex-7050-Towers-Technical-Specifications.pdf#page=2" }, { label: "Dell Micro Quick Start Guide — rear panel (p. 2)", url: "https://dl.dell.com/manuals/all-products/esuprt_desktop/esuprt_optiplex_desktop/optiplex-7050-desktop_setup%20guide2_en-us.pdf#page=2" }, { label: "Dell Owner's Manual", url: "https://dl.dell.com/topics/pdf/optiplex-7050-desktop_owners-manual_en-us.pdf" }],
  }),
  m({
    slug: "dell-optiplex-3060-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 3060 Micro", shortName: "OptiPlex 3060 Micro",
    released: 2018, chipset: "H370",
    cpus: ["i3-8100t", "i5-8500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666, speedByCpu: "up to 2400 MT/s with Celeron, Pentium or Core i3; up to 2666 MT/s with Core i5/i7" },
    storage: { m2Nvme: 1, sata25: 1, m2Layout: "Dell lists M.2 SATA or PCIe NVMe SSDs, not both at once", wifiM2: "Separate M.2 2230 Wi-Fi slot; not an SSD slot" }, pcieSlot: "none",
    nic: "Realtek RTL8111HSD-CG", extraNicOption: null, vpro: "no", psuW: [65],
    idleW: null, confidence: "check", searchAliases: ["3060 micro", "optiplex 3060"],
    notes: ["For a third display, check a rear photo: HDMI 1.4 and DisplayPort are standard, but the extra video connector is optional. Dell lists DisplayPort, HDMI 2.0b or VGA for that position."],
    sources: [{ label: "Dell Micro Setup and Specifications", url: "https://dl.dell.com/topicspdf/optiplex-3060-desktop_Specifications3_en-us.pdf" }],
  }),
  m({
    slug: "dell-optiplex-7060-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7060 Micro", shortName: "OptiPlex 7060 Micro",
    released: 2018, chipset: "Q370", pageUpdated: "2026-12-12",
    cpus: ["i5-8500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666, speedByCpu: "up to 2400 MT/s with Core i3 or 2666 MT/s with Core i5/i7" },
    storage: { m2Nvme: 1, sata25: 1, m2Layout: "one storage slot; Dell lists M.2 2280 SATA or PCIe NVMe SSDs, not both at once", wifiM2: "Separate M.2 2230 Wi-Fi slot; not an SSD slot" }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [90, 130],
    adapterNote: { note: "Dell pairs the 35 W CPU configuration with a 90 W external adapter and the 65 W CPU configuration with a 130 W adapter. Check the fitted CPU and the adapter label on the used unit; these ratings are not measured power draw.", sourceUrl: "https://i.dell.com/sites/csdocuments/Shared-Content_data-Sheets_Documents/en/OptiPlex_7060_Spec_Sheet.pdf#page=5" },
    idleW: null, confidence: "high", searchAliases: ["7060 micro", "optiplex 7060"],
    notes: ["Will the 7060 Micro restart after an outage? Check AC Recovery in the BIOS before relying on it unattended. Dell lists Power Off as the default. Power On starts the PC when electricity returns; Last Power State restores the previous on/off state. Auto On Time starts it on a schedule instead. Wake on LAN needs AC power and a network wake signal, so neither replaces outage recovery.", "Connecting three monitors? The 7060 Micro has two standard rear DisplayPort 1.2 outputs. A third direct connection depends on the rear module fitted: Dell lists VGA, DisplayPort, HDMI 2.0b or USB-C with DisplayPort Alt Mode. Check a rear-panel photo; the front USB-C connector alone does not identify that option.", "Dell lists both M.2 2280 SATA and PCIe NVMe SSDs for the same storage slot. The separate M.2 2230 Wi-Fi slot is not a second SSD slot.", "No PCIe expansion. If you need a second NIC, use USB Ethernet or pick an M720q/M920q instead."],
    sources: [{ label: "Dell 7060 Micro: AC Recovery, scheduled startup and Wake on LAN (page 21)", url: "https://dl.dell.com/topicspdf/optiplex-7060-desktop_specifications3_en-us.pdf#page=21" }, { label: "Dell 7060 spec sheet: Micro USB ports and optional third video output (page 4)", url: "https://i.dell.com/sites/doccontent/shared-content/data-sheets/en/Documents/OptiPlex_7060_Spec_Sheet.pdf#page=4" }, { label: "Dell 7060 Micro: ports and connectors (page 13)", url: "https://dl.dell.com/topicspdf/optiplex-7060-desktop_specifications3_en-us.pdf#page=13" }],
  }),
  m({
    slug: "dell-optiplex-3070-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 3070 Micro", shortName: "OptiPlex 3070 Micro",
    released: 2019, chipset: "H370", pageUpdated: "2026-12-11",
    cpus: ["i3-9100t", "i5-9500t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666, speedByCpu: "up to 2400 MT/s with Celeron, Pentium or Core i3; 2666 MT/s with Core i5/i7" },
    storage: { m2Nvme: 1, sata25: 1, m2Layout: "One Socket 3 accepts a SATA or NVMe SSD", wifiM2: "Separate Socket 1 for Wi-Fi/Bluetooth, not a second SSD slot." }, pcieSlot: "none",
    nic: "Realtek RTL8111HSD", extraNicOption: null, vpro: "no", psuW: [65],
    idleW: null, confidence: "high", searchAliases: ["3070 micro", "optiplex 3070"],
    notes: ["Dell lists a 65 W external AC adapter for the Micro. Ask for a photo of the adapter label and connector and confirm it is included. The 65 W rating is not the PC’s measured power use."],
    sources: [{ label: "Dell storage specifications (Micro column)", url: "https://dl.dell.com/topicspdf/optiplex-3070-desktop_owners-manual5_en-us.pdf#page=13" }, { label: "Dell OptiPlex 3070 Micro power specifications", url: "https://dl.dell.com/topicspdf/optiplex-3070-desktop_owners-manual5_en-us.pdf#page=17" }, { label: "Dell Setup and Specifications", url: "https://dl.dell.com/topicspdf/optiplex-3070-desktop_owners-manual5_en-us.pdf#page=12" }],
  }),
  m({
    slug: "dell-optiplex-7070-micro",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7070 Micro", shortName: "OptiPlex 7070 Micro",
    released: 2019, chipset: "Q370",
    cpus: ["i5-9500t", "i7-9700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666, speedByCpu: "up to 2400 MT/s with Core i3 or 2666 MT/s with Core i5/i7" },
    storage: { m2Nvme: 1, sata25: 1 }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: null, vpro: "some-skus", psuW: [90, 130],
    idleW: null, confidence: "high", searchAliases: ["7070 micro", "optiplex 7070"],
    notes: ["Buying a listing marked 32 GB Optane? Dell identifies that M.2 module as a storage accelerator, not system RAM. Ask for the installed DDR4 capacity separately before comparing prices."],
    sources: [{ label: "Dell service manual: Intel Optane memory", url: "https://www.dell.com/support/manuals/en-us/optiplex-7070-micro/opti7070_micro_service_manual/intel-optane-memory?guid=guid-fbdd7e91-3a89-4b49-8aea-9d6994b31645&lang=en-us" }, { label: "Dell Setup and Specifications", url: "https://dl.dell.com/content/manual51595716-dell-optiplex-7070-micro-setup-and-specifications.pdf?language=en-us" }],
  }),
  m({
    slug: "dell-optiplex-3080-micro",
    pageUpdated: "2026-12-13",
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
    notes: [
      "Two HDMI-only monitors? The 3080 Micro has one fixed HDMI 1.4 port and one DisplayPort 1.4. For two direct HDMI connections, check the seller’s rear photo against Dell’s Micro diagram (Figure 6). Look for the optional HDMI 2.0b port at position 2, not a blank cover, serial or PS/2 connector. Without a second HDMI port, budget for a compatible DisplayPort-to-HDMI adapter.",
      "If a listing says XCTO or BTX, do not use that label to assume the CPU, memory or SSD included. Ask for a recent BIOS or system information photo. Dell can show the original configuration from the Service Tag, but a refurbisher may have changed the parts.",
    ],
    sources: [
      { label: "Dell OptiPlex 3080 visual guide (Figure 6: Micro rear ports)", url: "https://www.dell.com/support/kbdoc/cs-cs/000180604/Dell-OptiPlex-3080-Visual-Guide" },
      { label: "Dell Setup and Specifications", url: "https://dl.dell.com/content/manual40950501-optiplex-3080-micro-setup-and-specifications.pdf?language=en-us" },
      { label: "Dell: check the original configuration using the Service Tag", url: "https://www.dell.com/support/kbdoc/en-in/000125283/how-to-check-the-system-configuration-on-your-dell-system" },
    ],
  }),
  m({
    slug: "dell-optiplex-7080-micro",
    pageUpdated: "2026-12-11",
    brand: "Dell", family: "OptiPlex Micro", name: "Dell OptiPlex 7080 Micro", shortName: "OptiPlex 7080 Micro",
    released: 2020, chipset: "Q470",
    cpus: ["i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933, speedByCpu: "2666 MT/s with Pentium/Core i3/i5; 2933 MT/s with Core i7/i9 (2666 MT/s in Brazil)" },
    storage: {
      m2Nvme: 2, sata25: 1,
      m2Layout: "one 2230/2280 slot and one 2280-only slot",
      documentedSimultaneousDriveLimit: 2,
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
    notes: ["Checking a Radeon RX 640 listing? The two full-size DisplayPort 1.4 connectors on the standard Micro rear panel are not proof of a dedicated GPU. Dell’s RX 640 rear view shows a separate group of two Mini DisplayPort outputs and one full-size DisplayPort on the card. Ask for a photo of the actual rear panel and confirmation of the installed GPU before buying."],
    sources: [
      { label: "Dell visual guide: standard and RX 640 Micro rear panels (figures 6–7)", url: "https://www.dell.com/support/kbdoc/en-to/000131894/optiplex-7080-visual-guide-to-your-computer" },
      { label: "Dell Setup and Specifications", url: "https://dl.dell.com/topics/pdf/optiplex-7080-desktop_owners-manual2_en-us.pdf" },
      { label: "Dell 7080 Micro memory specifications", url: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/memory?guid=guid-f806e6f5-3400-4366-90f0-4ca5c3361116&lang=en-us" },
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
    pageUpdated: "2026-12-12", released: 2018, chipset: "Q370",
    cpus: ["i5-8500t", "i7-8700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666 },
    storage: { m2Nvme: 2, sata25: 1, documentedSimultaneousDriveLimit: 2, sataConfigNote: "HP’s factory options do not pair a second M.2 SSD with the 2.5-inch drive. If a seller claims three working drives, ask for evidence from that exact unit." }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module (e.g. second Ethernet port)", vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "high", searchAliases: ["800 g4 mini", "elitedesk g4", "elitedesk 800 g4"],
    notes: [
      "The two storage M.2 connectors accept 2230 or 2280 SSDs. The separate WLAN connector does not count as a storage slot.",
      "The Flex IO port can take an HP network module, giving a second NIC without USB adapters.",
      "Owners commonly run 64 GB, but HP's official maximum is 32 GB.",
    ],
    sources: [{ label: "HP QuickSpecs (EliteDesk 800 G4)", url: "https://h20195.www2.hp.com/v2/getpdf.aspx/c06040430.pdf" }, { label: "HP Maintenance and Service Guide", url: "https://h10032.www1.hp.com/ctg/Manual/c06063157.pdf" }],
  }),
  m({
    slug: "hp-elitedesk-800-g5-mini",
    pageUpdated: "2026-12-12",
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
      m2Nvme: 2, sata25: 1, documentedSimultaneousDriveLimit: 2, m2FormFactors: [2230, 2280],
      wifiM2: "Separate 2230 slot for Wi-Fi, not a third SSD slot.",
      sataConfigNote: "The 2.5-inch drive cage and separate graphics card are alternative configurations. Check the seller’s photos for the drive cage and cable before buying a SATA drive. HP’s factory options do not pair a second M.2 SSD with the 2.5-inch drive. If a seller claims three working drives, ask for evidence from that exact unit.",
    }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module", vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "check", searchAliases: ["800 g5 mini", "elitedesk g5"],
    notes: ["Does a missing rear antenna mean this Mini has no Wi-Fi? Not necessarily. HP lists the external antenna connector as optional and documents internal antenna cables. A rear photo alone cannot tell you whether the wireless card is installed or working. Ask for the Wi-Fi adapter name and a recent wireless connection test on the actual unit.", "HP documents two 2230/2280 M.2 storage slots. If buying a short 2230 drive, check that the used unit includes the correct mounting hardware."],
    sources: [
      { label: "HP Japan: Desktop Mini storage combinations (note 7, listed configurations)", url: "https://jp.ext.hp.com/content/dam/jp-ext-hp-com/jp/ja/ec/lib/products/desktops/spec_pdf/800g5dm_bto.pdf#page=1" },
      { label: "HP service guide: optional external antenna connector (PDF page 10)", url: "https://h10032.www1.hp.com/ctg/Manual/c06439994.pdf#page=10" },
      { label: "HP service guide: internal WLAN antenna routing (PDF page 50)", url: "https://h10032.www1.hp.com/ctg/Manual/c06439994.pdf#page=50" },
      { label: "HP EliteDesk 800 G5 Desktop Mini datasheet (memory and storage)", url: "https://h20195.www2.hp.com/v2/getpdf.aspx/4AA7-5436EEAP.pdf#page=2" },
    ],
  }),
  m({
    slug: "hp-elitedesk-800-g6-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G6 Mini", shortName: "EliteDesk 800 G6 Mini",
    released: 2020, chipset: "Q470", pageUpdated: "2026-12-11",
    cpus: ["i5-10500t", "i7-10700t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 2933, speedByCpu: "up to 2666 MT/s on the i5-10500T or 2933 MT/s on the i7-10700T" },
    storage: {
      m2Nvme: 2, sata25: 1, documentedSimultaneousDriveLimit: 2,
      sataConfigNote: "On the configurations in HP’s Japan spec sheet, the 2.5-inch bay cannot be used with both M.2 SSDs installed. Check the exact unit before planning a third drive.",
    }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module", vpro: "some-skus", psuW: [65, 90],
    idleW: null, confidence: "check", searchAliases: ["800 g6 mini", "elitedesk g6"],
    notes: [],
    sources: [{ label: "HP Japan: Desktop Mini RAM and storage configuration limits (notes 2 and 7)", url: "https://jp.ext.hp.com/prod/desktops/business/elitedesk_800_g6_dm/cto/" }],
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
    notes: ["Buying for a USB-C monitor? HP describes the front USB-C port as SuperSpeed data with Sleep and Charge. HP lists the optional rear USB-C position as DisplayPort alternate mode or 15 W output. Ask for a rear-panel photo and confirmation that the fitted module supports video; a front USB-C photo alone does not establish video support."],
    sources: [{ label: "HP Maintenance and Service Guide (800 G3 / 600 G3 Mini)", url: "https://h10032.www1.hp.com/ctg/Manual/c05381695.pdf" }],
  }),
  m({
    slug: HP_705_G4_MINI,
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 705 G4 Mini", shortName: "EliteDesk 705 G4 Mini",
    released: 2018, chipset: null, pageUpdated: "2026-12-08",
    cpus: ["r5-2400ge"], // This is the only CPU of this model with a codec profile in this catalog.
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 32, speedMTs: 2666, speedByCpu: "up to 2400 MT/s with AMD PRO A-series or 2666 MT/s with Ryzen" },
    storage: { m2Nvme: 1, sata25: 1, sataConfigNote: "The factory discrete graphics assembly replaces the SATA drive and cage. Check the cage and HP connector cable on the exact unit before buying a SATA drive." },
    pcieSlot: "none",
    pcieNote: { note: "HP documents a factory discrete Radeon RX 560 assembly on select units, not a general-purpose PCIe upgrade slot.", sourceUrl: "https://h10032.www1.hp.com/ctg/Manual/c06112892.pdf#page=31" },
    nic: "Realtek RTL8111EPH", extraNicOption: null, vpro: null, psuW: null,
    adapterNote: { note: "HP lists 65 W, 90 W and 150 W options for the Desktop Mini. Match the exact product number and original adapter label; the processor's wattage alone is not enough.", sourceUrl: "https://h20195.www2.hp.com/v2/getpdf.aspx/c06040429.pdf?ver=6#page=76" },
    idleW: null, confidence: "high", searchAliases: ["705 g4 mini", "elitedesk 705"],
    notes: ["HP lists AMD PRO A6-9500E and A10-9700E, and Ryzen PRO 2200GE, 2400GE, 2200G and 2400G configurations. These are examples, not a CPU swap list. Check the exact product number and processor in a listing."],
    sources: [
      { label: "HP QuickSpecs (Desktop Mini processor and memory tables)", url: "https://h20195.www2.hp.com/v2/getpdf.aspx/c06040429.pdf?ver=6#page=9" },
      { label: "HP Maintenance and Service Guide (2.5-inch drive and graphics assembly)", url: "https://h10032.www1.hp.com/ctg/Manual/c06112892.pdf#page=29" },
    ],
  }),

  // ---------------- HP, 11th/12th gen (added 2026-09) ----------------
  m({
    slug: "hp-elitedesk-800-g8-mini",
    brand: "HP", family: "EliteDesk Mini", name: "HP EliteDesk 800 G8 Mini", shortName: "EliteDesk 800 G8 Mini",
    released: 2021, chipset: "Q570", pageUpdated: "2026-12-12",
    cpus: ["i5-11400t", "i5-11500t", "i5-11600t"],
    ram: { slots: 2, type: "DDR4", maxOfficialGB: 64, speedMTs: 3200 },
    storage: {
      m2Nvme: 2, sata25: 1, documentedSimultaneousDriveLimit: 2,
      sataConfigNote: "HP Japan’s listed configurations cannot use the 2.5-inch bay with two M.2 SSDs installed. Check your exact unit before planning a third drive.",
    }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO module", vpro: "some-skus", psuW: [90],
    idleW: null, confidence: "high", searchAliases: ["800 g8 mini", "elitedesk g8", "elitedesk 800 g8"],
    notes: [
      "Using an HDMI monitor? The Desktop Mini has two standard rear DisplayPort 1.4 outputs. HDMI 2.0b is an optional rear module, not a built-in port on every unit. Check the rear photo before buying or plan for a DisplayPort-to-HDMI adapter.",
      "11th-gen (Rocket Lake) Intel graphics add AV1 hardware decode, which no 6th–10th gen box in this list has.",
      "HP's QuickSpecs lists 64 GB (2 × SODIMM DDR4-3200) as the official maximum.",
      "When a second M.2 SSD is fitted in the factory M.2 storage configuration, there is no SATA drive bracket: check a listing includes the 2.5\" caddy if you need it.",
    ],
    sources: [
      { label: "HP Japan: storage combinations (note 6)", url: "https://jp.ext.hp.com/content/dam/jp-ext-hp-com/jp/ja/ec/lib/products/desktops/spec_pdf/800g8dm_cto.pdf#page=1" },
      { label: "HP Desktop Mini rear panel and optional video ports (QuickSpecs)", url: "https://h20195.www2.hp.com/v2/GetPDF.aspx/c07048012.pdf#page=2" }, { label: "HP QuickSpecs: EliteDesk 800 G8 (c07048012)", url: "https://h20195.www2.hp.com/v2/GetPDF.aspx/c07048012.pdf" }],
  }),
  m({
    slug: "hp-elite-mini-800-g9",
    pageUpdated: "2026-12-12",
    brand: "HP", family: "Elite Mini", name: "HP Elite Mini 800 G9", shortName: "Elite Mini 800 G9",
    released: 2022, chipset: "Q670",
    cpus: ["i3-12100t", "i5-12500t", "i5-13500t"],
    ram: { slots: 2, type: "DDR5", maxOfficialGB: 64, speedMTs: 4800 },
    storage: {
      m2Nvme: 2, sata25: 1, documentedSimultaneousDriveLimit: 2,
      sataConfigNote: "HP Japan’s listed configurations cannot use the 2.5-inch bay with two M.2 SSDs installed. Check your exact unit before planning a third drive.",
    }, pcieSlot: "none",
    nic: "Intel I219-LM", extraNicOption: "HP Flex IO: Intel I226-V 2.5GbE port (factory option)", vpro: "some-skus", psuW: null,
    idleW: null, confidence: "high", searchAliases: ["800 g9 mini", "elite mini g9", "elitedesk 800 g9"],
    lanUpgrades: [{ speed: "2.5GbE", via: "Flex IO port with an Intel I226-V 2.5GbE controller (must be configured at purchase)", basis: "official" }],
    notes: [
      "The first generation in this list with DDR5: older DDR4 SODIMMs do not fit.",
      "12th/13th-gen Intel graphics decode AV1 in hardware, the most future-proof option here for Plex or Jellyfin.",
      "Connecting a USB-C monitor? HP lists the front USB-C port for 20 Gbps data, without listing DisplayPort there. The optional rear USB-C Flex Port with DisplayPort Alt Mode is a different port; HP also lists a separate Thunderbolt 3 with USB4 option. Ask the seller which rear module is installed and confirm video works with your monitor before buying.",
      "Adding a 2.5-inch SATA drive? HP excludes that bay on discrete-graphics configurations. On an integrated-graphics unit, ask to see the installed SATA bracket before buying a drive.",
      "Power adapter wattage varies by configuration (HP lists several external supplies); check the label on the one included.",
    ],
    sources: [
      { label: "HP Japan: storage combinations (note 6)", url: "https://jp.ext.hp.com/content/dam/jp-ext-hp-com/jp/ja/ec/lib/products/desktops/spec_pdf/elite_mini_800_g9.pdf#page=1" },
      { label: "HP QuickSpecs: Elite Series 800 G9 (c08017769)", url: "https://h20195.www2.hp.com/v2/GetPDF.aspx/c08017769.pdf" },
      { label: "HP QuickSpecs: Mini ports, drive bays and optional hardware (pages 1–2)", url: "https://h20195.www2.hp.com/v2/GetPDF.aspx/c08017769.pdf#page=2" },
    ],
  }),
];

export function getModel(slug: string): Model | undefined {
  return MODELS.find((x) => x.slug === slug);
}
