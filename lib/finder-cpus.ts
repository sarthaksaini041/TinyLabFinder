import type { ModelView } from "./catalog";
import { MEDIA } from "./media";

// Printed CPU names often use a typographic hyphen. Keep the original query in the field and URL.
export function finderWords(input: string) {
  return input.toLowerCase().replace(/[\u2010\u2011\u2013\u2212]/g, "-").trim().split(/\s+/).filter(Boolean);
}

export function finderCpuIndex(model: ModelView) {
  const modelText = [model.name, ...model.searchAliases].join(" ").toLowerCase();
  return model.cpuList.map(cpu => ({
    cpu,
    text: modelText + " " + cpu.name.toLowerCase(),
    // Match a complete compact SKU only, never a prefix or another CPU in this chassis.
    compactSku: /^i[3579]-[0-9]{4,5}[a-z]*$/i.test(cpu.id) ? cpu.id.toLowerCase().replace("-", "") : undefined,
  }));
}

/** All search terms and the decode requirement must hold for the same listed CPU. */
export function matchingFinderCpus(index: ReturnType<typeof finderCpuIndex>, words: string[], media: "any" | "hevc10" | "av1") {
  return index.filter(({ cpu, text, compactSku }) =>
    (media === "any" || MEDIA[cpu.igpuFamily].decode[media]) && words.every(word => text.includes(word) || word === compactSku)
  ).map(row => row.cpu);
}
