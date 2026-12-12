import type { Model } from "../data/models";
import { genRange, type ModelView } from "./catalog";

export function comparisonCpuLabel(model: ModelView): string {
  const generations = genRange(model);
  if (!model.additionalCpuOptions?.length) return generations;
  const examples = model.additionalCpuOptions.map(cpu => cpu.name).join(", ");
  return generations + " (media profiles). Other manufacturer-listed examples: " + examples + ".";
}

type Evidence = {
  description: string;
  findings: { label: string; text: string }[];
  sources: { label: string; href: string }[];
};

const dell = {
  label: "Dell 7080 Micro add-in cards",
  href: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/add-in-cards?guid=guid-7b487717-fa50-460f-911e-bcd9c20cfe60&lang=en-us",
};
const dellGraphics = {
  label: "Dell 7080 Micro graphics-card service instructions",
  href: "https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_sm/installing-the-graphics-card?guid=guid-e4143e8e-bbd6-4a47-b8c9-cb00cd29b3ff&lang=en-us",
};
const m90q = {
  label: "Lenovo M90q Gen 1 PSREF",
  href: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M90q/ThinkCentre_M90q_Spec.html",
};
const m920x = {
  label: "Lenovo M920x Tiny PSREF",
  href: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920x_Tiny/ThinkCentre_M920x_Tiny_Spec.html",
};
const hp = {
  label: "HP EliteDesk 800 G5 Desktop Mini datasheet",
  href: "https://h20195.www2.hp.com/v2/getpdf.aspx/4AA7-5436EEAP.pdf#page=2",
};

const m720 = {
  label: "Lenovo M720 Tiny PSREF",
  href: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M720_Tiny/ThinkCentre_M720_Tiny_Spec.html",
};
const m920 = {
  label: "Lenovo M920 Tiny PSREF",
  href: "https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920_Tiny/ThinkCentre_M920_Tiny_Spec.html",
};

const lenovoNetworkSources = new Map([
  ["lenovo-thinkcentre-m720q", m720],
  ["lenovo-thinkcentre-m920q", m920],
  ["lenovo-thinkcentre-m90q-gen-1", m90q],
  ["lenovo-thinkcentre-m920x", m920x],
]);

export function comparisonNetworkSources(models: readonly Model[]) {
  return models.flatMap(({ slug }) => {
    const source = lenovoNetworkSources.get(slug);
    return source ? [source] : [];
  });
}

// The qualified I350-T4 is a Gigabit card. Do not transfer community
// retrofit examples for the M720q or M920q to a different chassis/model.
function lenovoListsGigabitOnly(model: Model) {
  return model.slug === "lenovo-thinkcentre-m90q-gen-1" || model.slug === "lenovo-thinkcentre-m920x";
}

export function comparisonNetworkLabel(model: Model): string | undefined {
  if (lenovoListsGigabitOnly(model)) return "No 2.5/10GbE card listed in Lenovo PSREF";
  return (model.lanUpgrades ?? []).map(({ speed, basis }) =>
    `${speed}${model.internalNicNote ? " (optional; select configurations)" : basis === "community" ? " (owner-reported, not manufacturer-listed)" : ""}`
  ).join(", ") || undefined;
}

export function comparisonNetworkSummary(model: Model): string | undefined {
  if (lenovoListsGigabitOnly(model)) {
    return `Lenovo lists the I350-T4 for the ${model.shortName}${model.slug === "lenovo-thinkcentre-m90q-gen-1" ? " but excludes EMEA for that factory option" : ""}. It is Gigabit Ethernet, not a 2.5GbE or 10GbE card.`;
  }
  const label = comparisonNetworkLabel(model);
  if (!label) return undefined;
  if (!model.internalNicNote && model.lanUpgrades?.some(({ basis }) => basis === "community")) {
    return `${model.shortName}: ${label}. Verify the exact card, bracket and cooling rather than assuming a retrofit will work.`;
  }
  return `${model.shortName}: ${label}.`;
}

const evidence: Readonly<Partial<Record<string, Evidence>>> = {
  "7080-micro-vs-m90q-gen-1": {
    description: "Dell 7080 Micro vs Lenovo M90q Gen 1: both have two NVMe slots, but have different vendor-listed Ethernet and expansion options.",
    findings: [
      { label: "Storage", text: "Both have two M.2 NVMe storage slots. Check the mounting positions and SSD lengths on the exact unit; the Wi-Fi connector is separate." },
      { label: "Dell 7080 Micro", text: "Dell documents an optional graphics-card setup and lists second GbE and 5/2.5GbE add-in cards for select configurations." },
      { label: "Lenovo M90q Gen 1", text: "Lenovo lists an Intel I350-T4 four-port Gigabit Ethernet card and a four-port serial expansion card as qualified PCIe options. The I350-T4 was not a factory option in EMEA. A matching riser and bracket are not guaranteed on a used unit." },
      { label: "Buying check", text: "Ask what card, riser, bracket and power adapter are included. These lists do not guarantee fit or operation of an arbitrary 10GbE card or storage controller." },
    ],
    sources: [dell, dellGraphics, m90q],
  },
  "elitedesk-800-g5-mini-vs-m920x": {
    description: "HP EliteDesk 800 G5 Mini vs Lenovo M920x Tiny: both have two NVMe slots; Lenovo lists specific PCIe add-in cards, not blanket compatibility.",
    findings: [
      { label: "Storage", text: "Both have two M.2 NVMe storage slots; that is separate from an add-in card slot." },
      { label: "Lenovo M920x Tiny", text: "Lenovo lists the Intel I350-T4 four-port Gigabit Ethernet card, four-port serial card and Radeon RX 560 4 GB graphics card as qualified PCIe options. Check the riser and bracket on the listing." },
      { label: "HP EliteDesk 800 G5 Desktop Mini", text: "HP lists M.2 storage and WLAN slots in its Desktop Mini datasheet, not a comparable low-profile add-in card slot. Do not use the HP SFF specs for this model." },
      { label: "Buying check", text: "The I350-T4 is Gigabit Ethernet, not 10GbE. A PCIe slot does not guarantee arbitrary 10GbE card or storage-controller compatibility." },
    ],
    sources: [m920x, hp],
  },
};

export function comparisonEvidence(slug: string): Evidence | undefined {
  return Object.hasOwn(evidence, slug) ? evidence[slug] : undefined;
}
