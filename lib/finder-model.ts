import { hasInternalSecondEthernet, onlyGraphicsExpansionDocumented, type ModelView } from "./catalog";
import type { FinderModel } from "./finder";

function verdict(model: ModelView): string {
  if (model.internalNicNote) return "Check which configurations support a second Ethernet port.";
  if (onlyGraphicsExpansionDocumented(model)) return "The documented PCIe option is for graphics.";
  if (model.ram.capacityDisagreement) return "Check both HP documents before buying RAM.";
  if (model.av1) return "Look for a CPU option with AV1 hardware decode.";
  if (model.storage.m2Nvme >= 2) return "Room for a separate system SSD and data SSD.";
  if (model.pcieSlot !== "none" && hasInternalSecondEthernet(model)) return "Check the riser before adding a network card.";
  if (model.hevc10 && model.vendor === "Intel") return "Supports 10-bit HEVC hardware decoding in a qualifying CPU configuration.";
  if (model.hevc10) return "Consider Jellyfin with AMD hardware decoding and the right driver.";
  return "Suitable for 1080p H.264. Check playback support for 4K HDR files.";
}

export function finderModel(model: ModelView): FinderModel {
  const pcie = model.pcieSlot !== "none";
  const secondNic = hasInternalSecondEthernet(model);
  const ram = model.ram.maxOfficialGB;
  const alternateRam = model.ram.capacityDisagreement?.otherGB;
  const ramLabel = alternateRam
    ? `${Math.min(ram, alternateRam)}–${Math.max(ram, alternateRam)} GB by source`
    : `${ram} GB ${model.confidence === "high" ? "official" : "listed"}`;
  return {
    slug: model.slug,
    name: model.name,
    brand: model.brand,
    vendor: model.vendor,
    released: model.released,
    subtitle: `${model.released} · ${model.chipset ?? model.family}`,
    searchText: [model.name, ...model.searchAliases, ...model.cpuList.map((cpu) => cpu.name)].join(" ").toLowerCase(),
    maxGen: model.maxGen,
    maxThreads: model.maxThreads,
    nvme: model.storage.m2Nvme,
    sata: model.storage.sata25,
    totalDrives: model.totalDrives,
    pcie,
    secondNic,
    ram64: model.confidence === "high" && Math.min(ram, alternateRam ?? ram) >= 64,
    ramLabel,
    expansion: onlyGraphicsExpansionDocumented(model) ? "Optional graphics"
      : pcie ? "PCIe option" : secondNic ? "Second Ethernet option" : "No internal option",
    verdict: verdict(model),
    confidence: model.confidence,
    hevc10: model.hevc10,
    av1: model.av1,
  };
}
