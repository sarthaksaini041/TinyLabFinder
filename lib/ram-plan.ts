// Both manuals list the same single-module and matched-pair capacity patterns.
export const RAM_MODULE_SIZES = [4, 8, 16, 32] as const;
export type RamModule = typeof RAM_MODULE_SIZES[number];
const memoryUrl = (model: "3080" | "7080") => `https://www.dell.com/support/manuals/en-us/optiplex-${model}-micro/optiplex${model}_micro_specs/memory?guid=guid-f806e6f5-3400-4366-90f0-4ca5c3361116&lang=en-us`;
export const RAM_PLAN_MODELS = [
  { label: "OptiPlex 3080 Micro", source: memoryUrl("3080") },
  { label: "OptiPlex 7080 Micro", source: memoryUrl("7080") },
] as const;

const configurations = RAM_MODULE_SIZES.flatMap((size) => [[size], [size, size]]);
export const RAM_TARGETS = [8, 16, 32, 64] as const;
export const ramTotal = (modules: readonly number[]) => modules.reduce((sum, size) => sum + size, 0);

export function ramPlan(installed: readonly RamModule[], target: typeof RAM_TARGETS[number], reuseInstalled = true) {
  const current = ramTotal(installed);
  if (current >= target) return { current, satisfied: true as const };
  const candidates = configurations.filter((setup) => ramTotal(setup) >= target)
    .map((setup) => {
      const remove = [...installed];
      const buy = setup.filter((size) => {
        if (!reuseInstalled) return true;
        const index = remove.indexOf(size);
        if (index < 0) return true;
        remove.splice(index, 1);
        return false;
      });
      return { setup, buy, remove, total: ramTotal(setup), reuse: installed.length - remove.length };
    })
    .sort((a, b) => a.buy.length - b.buy.length || b.reuse - a.reuse || a.total - b.total || b.setup.length - a.setup.length);
  const fewest = candidates[0];
  const matched = candidates.find(({ setup }) => setup.length === 2);
  return { current, satisfied: false as const, fewest, matched: matched === fewest ? undefined : matched };
}
