import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG, getView } from "../lib/catalog";
import { finderCpuIndex, matchingFinderCpus } from "../lib/finder-cpus";

test("model aliases and codec requirements match one CPU, not two different configurations", () => {
  const hp = finderCpuIndex(getView("hp-elitedesk-800-g3-mini")!);
  const ids = (words: string[], media: "hevc10" | "any" | "av1") => matchingFinderCpus(hp, words, media).map(c => c.id);
  assert.deepEqual(ids(["i5-6500t"], "hevc10"), []);
  assert.deepEqual(ids(["hp", "6500t"], "any"), ["i5-6500t"]);
  assert.deepEqual(ids(["hp", "7500t"], "hevc10"), ["i5-7500t"]);
  assert.ok(!ids([], "hevc10").includes("i5-6500t"));
  assert.deepEqual(ids(["7500t"], "av1"), []);
  assert.deepEqual(ids(["6500t", "7500t"], "any"), []);
});

test("without search or media all catalog SKUs remain available", () => {
  for (const model of CATALOG) assert.deepEqual(matchingFinderCpus(finderCpuIndex(model), [], "any"), model.cpuList);
});
