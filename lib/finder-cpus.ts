import type { ModelView } from "./catalog";
import { MEDIA } from "./media";

export function finderCpuIndex(model: ModelView) {
  const modelText = [model.name, ...model.searchAliases].join(" ").toLowerCase();
  return model.cpuList.map(cpu => ({ cpu, text: modelText + " " + cpu.name.toLowerCase() }));
}

/** All search terms and the decode requirement must hold for the same listed CPU. */
export function matchingFinderCpus(index: ReturnType<typeof finderCpuIndex>, words: string[], media: "any" | "hevc10" | "av1") {
  return index.filter(({ cpu, text }) =>
    (media === "any" || MEDIA[cpu.igpuFamily].decode[media]) && words.every(word => text.includes(word))
  ).map(row => row.cpu);
}
