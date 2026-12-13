import type { ModelView } from "./catalog";
import { MEDIA } from "./media";

// Printed CPU names often use a typographic hyphen. Keep the original query in the field and URL.
export function finderWords(input: string) {
  return input.toLowerCase().replace(/[\u2010\u2011\u2013\u2212]/g, "-").replace(/\bgen\s+(\d+)\b/g, "gen$1").trim().split(/\s+/).filter(Boolean);
}

export function finderCpuIndex(model: ModelView) {
  const modelText = [model.name, ...model.searchAliases].join(" ").toLowerCase();
  // A generation belongs to the chassis, never a digit inside a CPU number.
  const generation = modelText.match(/\bgen\s*([0-9]+)\b/)?.[1];
  return model.cpuList.map(cpu => ({
    cpu,
    generation: generation && "gen" + generation,
    text: modelText + " " + cpu.name.toLowerCase(),
    // Match a complete compact SKU only, never a prefix or another CPU in this chassis.
    compactSku: /^i[3579]-[0-9]{4,5}[a-z]*$/i.test(cpu.id) ? cpu.id.toLowerCase().replace("-", "") : undefined,
  }));
}

/** All search terms and the decode requirement must hold for the same listed CPU. */
export function matchingFinderCpus(index: ReturnType<typeof finderCpuIndex>, words: string[], media: "any" | "hevc10" | "av1") {
  return index.filter(({ cpu, text, generation, compactSku }) =>
    (media === "any" || MEDIA[cpu.igpuFamily].decode[media]) && words.every(word =>
      /^gen[0-9]+$/.test(word) ? word === generation : text.includes(word) || word === compactSku
    )
  ).map(row => row.cpu);
}
