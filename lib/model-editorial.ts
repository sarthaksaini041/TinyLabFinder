import { hasInternalSecondEthernet, measuredIdle, onlyGraphicsExpansionDocumented, type ModelView } from "./catalog";

const VERDICTS: Record<string, string> = {
  "lenovo-thinkcentre-m920q": "Choose the M920q when you need a little more networking flexibility than a plain office mini PC. Confirm the riser and compatible bracket before buying, and choose the M920x if you need two internal NVMe drives.",
  "lenovo-thinkcentre-m920x": "Choose the M920x for two internal NVMe SSDs or a documented riser position. If the job only needs one NVMe drive, compare a complete M920q listing before paying a premium.",
  "lenovo-thinkcentre-m90q-gen-1": "Choose this Tiny when you want dual-NVMe VM storage or need a low-profile expansion path. Confirm the PCIe riser and 2.5-inch bay arrangement before buying the parts.",
  "lenovo-thinkcentre-m75q-gen-2": "Choose the M75q Gen 2 for a Ryzen node with reusable DDR4 SO-DIMMs and one NVMe boot or VM drive. For Plex or Jellyfin, check the AMD acceleration requirements for your OS and clients.",
  "dell-optiplex-3080-micro": "Choose the 3080 Micro for a straightforward DDR4 node with one NVMe drive. An internal NVMe mirror or a second internal Ethernet port calls for a different configuration or chassis.",
  "dell-optiplex-7080-micro": "Choose the 7080 Micro for dual-NVMe storage. Buy for a second Ethernet port only when the seller confirms the Dell-listed card, riser and bracket are fitted.",
  "hp-elitedesk-800-g4-mini": "Choose the 800 G4 Mini for two internal NVMe drives in an older DDR4 node. Check the exact memory ceiling and ask for the SATA caddy and cable if you plan to install a third drive.",
  "hp-elitedesk-800-g5-mini": "Choose the 800 G5 Mini for two NVMe SSDs if the seller can confirm the mounting hardware. HP documents different memory ceilings, so verify the exact model before buying a higher-capacity kit.",
  "hp-elite-mini-800-g9": "Choose the 800 G9 for two NVMe drives, DDR5 memory and an AV1-capable CPU option. Verify the fitted Flex IO module if a second Ethernet port is essential.",
};

export function modelVerdict(m: ModelView) {
  if (VERDICTS[m.slug]) return VERDICTS[m.slug];
  const storage = m.storage.m2Nvme >= 2 ? "two internal NVMe drives" : "one NVMe storage drive";
  const feature = hasInternalSecondEthernet(m)
    ? "Verify whether the optional second Ethernet hardware is fitted."
    : onlyGraphicsExpansionDocumented(m)
      ? "The documented graphics option gives limited buying guidance for other PCIe cards."
      : m.av1
        ? "Check the installed CPU if you plan to use AV1 hardware decoding."
        : "Confirm the included adapter, SSD and installed memory before comparing prices.";
  return `Consider this model for a home server using ${storage}. ${feature}`;
}

export function compactSpecs(m: ModelView) {
  return [
    ["CPU", m.cpuList.map((cpu) => cpu.name).join(", ")],
    ["Memory", m.ram.capacityDisagreement ? `${m.ram.type} · limits differ by document` : `${m.ram.maxOfficialGB} GB ${m.ram.type}`],
    ["Storage", `${m.storage.m2Nvme} × NVMe${m.storage.sata25 ? " · 2.5-inch SATA option" : ""}`],
    ["Idle power", measuredIdle(m)?.label ?? "No sourced measurement"],
  ];
}
