import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG, getView } from "../lib/catalog";
import { finderCpuIndex, finderWords, matchingFinderCpus } from "../lib/finder-cpus";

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

test("thread sort ranks matched i5 configurations, not unselected i7 options", async () => {
  const { applyFilters } = await import("../components/Finder");
  const filters = { brands: [], twoNvme: false, pcie: false, secondNic: false, ram64: false, media: "any", vendor: "any", sort: "threads" } as const;
  const matched = new Map<string, number>();
  const rows = CATALOG.filter(model => {
    const cpus = matchingFinderCpus(finderCpuIndex(model), ["i5"], "any");
    if (!cpus.length) return false;
    matched.set(model.slug, Math.max(...cpus.map(cpu => cpu.threads)));
    return true;
  });
  const counts = applyFilters(rows, { ...filters, brands: [] }, matched).map(m => matched.get(m.slug)!);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  assert.ok(new Set(counts).size > 1);
  const all = applyFilters(CATALOG, { ...filters, brands: [] }).map(m => m.maxThreads);
  assert.deepEqual(all, [...all].sort((a, b) => b - a));
});

test("pasted CPU dashes retain the exact SKU, model and codec requirements", () => {
  const find = (input: string, media: "any" | "av1" = "any") =>
    CATALOG.filter(m => matchingFinderCpus(finderCpuIndex(m), finderWords(input), media).length).map(m => m.slug);
  const expected = find("i5-8500T");
  assert.ok(expected.length);
  for (const dash of ["‐", "‑", "–", "−"]) {
    assert.deepEqual(find(`i5${dash}8500T`), expected);
    assert.deepEqual(find(`  M720q  i5${dash}8500T `), ["lenovo-thinkcentre-m720q"]);
    assert.deepEqual(find(`i5${dash}8500T`, "av1"), []);
  }
  assert.deepEqual(find("i5‑8500T i7‑8700T"), []);
  assert.deepEqual(find("i5/8500T"), []);
});
