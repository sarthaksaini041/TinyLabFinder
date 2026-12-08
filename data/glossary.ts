export const GLOSSARY = [
  ["amt", "AMT / vPro", "Intel AMT provides out-of-band management on compatible vPro configurations. Check the exact CPU, chipset, firmware and provisioning.", "/best/mini-pcs-with-intel-vpro-amt"],
  ["av1", "AV1", "A video codec. Hardware decoding reads an AV1 source, while hardware encoding creates an AV1 output. Support for one stage leaves the other to be checked.", "/guides/quick-sync-generations-plex-jellyfin"],
  ["coffee-lake", "Coffee Lake", "An Intel family found in many eighth- and ninth-generation Core CPUs in the catalog. Check the complete CPU model for thread count and graphics capabilities.", "/guides/quick-sync-generations-plex-jellyfin"],
  ["comet-lake", "Comet Lake", "The Intel family behind tenth-generation desktop Core CPUs in the catalog. The listed integrated graphics can decode 10-bit HEVC in hardware. Check the exact CPU.", "/guides/quick-sync-generations-plex-jellyfin"],
  ["direct-play", "Direct Play", "The client plays the video, audio and container as supplied. Transcoding changes the stream so a client can play it.", "/guides/jellyfin-direct-play-vs-transcoding"],
  ["flex-io", "Flex IO", "An HP slot for optional ports. Verify the module generation, part number and fitted connector before buying.", "/guides/hp-flex-io-mini-compatibility"],
  ["hevc", "HEVC", "A video codec also called H.265. The Main 10 profile uses 10-bit video. Confirm the CPU supports hardware decode for the profile you use.", "/guides/quick-sync-generations-plex-jellyfin"],
  ["idle", "Idle power", "Power drawn by a running system when it has no active workload. Look for a wall measurement and published test conditions.", "/guides/mini-pc-power-consumption"],
  ["m2", "M.2", "A card form factor. Labels such as 2280 describe width and length, while NVMe or SATA describes the storage interface. A Wi-Fi slot can also use M.2.", "/guides/mini-pc-nvme-ssd-upgrade"],
  ["nvme", "NVMe", "A storage protocol commonly found on SSDs connected over PCI Express. Verify the slot’s protocol and length before buying an SSD.", "/best/mini-pcs-with-two-nvme-slots"],
  ["pcie-riser", "PCIe riser", "A board that positions an expansion card inside a small chassis. Match the system, bracket and card clearance.", "/best/mini-pcs-with-pcie-slot"],
  ["quick-sync", "Quick Sync", "Intel’s hardware video engine. The generation and graphics model determine the codecs it can decode or encode.", "/guides/quick-sync-generations-plex-jellyfin"],
  ["sodimm", "SO-DIMM", "A small memory module used in many mini PCs. Verify the DDR generation and capacity limit for your chassis before buying.", "/guides/mini-pc-ram-upgrade"],
  ["zfs-mirror", "ZFS mirror", "A storage layout holding copies of the same data on multiple drives. Keep separate backups for failures that affect the host or all copies.", "/guides/mini-pc-for-nas"],
] as const;

export type GlossaryId = typeof GLOSSARY[number][0];

export function glossaryEntry(id: GlossaryId) {
  return GLOSSARY.find((entry) => entry[0] === id)!;
}
