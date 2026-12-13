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

test("compact Intel SKU is exact, CPU-scoped and compatible with a model term", () => {
  const hits = (query: string, media: "any" | "hevc10" = "any") => CATALOG.flatMap(m =>
    matchingFinderCpus(finderCpuIndex(m), finderWords(query), media).map(c => m.slug + ":" + c.id));
  assert.equal(hits("i58500T").length, 6);
  assert.deepEqual(hits("I58500T"), hits("i5‑8500T"));
  assert.deepEqual(hits("7060 i58500t"), ["dell-optiplex-7060-micro:i5-8500t"]);
  for (const bad of ["i58500", "i58500tx", "xi58500t", "i58500t i57500t"]) assert.deepEqual(hits(bad), []);
  assert.deepEqual(hits("i56500t", "hevc10"), []);
});

test("generation numbers match chassis names and aliases, not digits in model or CPU codes", () => {
  const find = (input: string) => CATALOG.filter(m =>
    matchingFinderCpus(finderCpuIndex(m), finderWords(input), "any").length
  ).map(m => m.shortName);
  assert.deepEqual(find("M70q Gen 3"), []);
  assert.deepEqual(find("M75q Gen 5"), []);
  assert.deepEqual(find("M70q Gen 10"), []);
  assert.deepEqual(find("M70q Gen1 i510500T"), ["M70q Gen 1"]);
  assert.deepEqual(find("M70q Gen1 i510500Tx"), []);
  assert.deepEqual(find("M75q Gen  1"), ["M75q-1"]);
  assert.deepEqual(find("M75q GEN2"), ["M75q Gen 2"]);
  assert.equal(find("m75q gen").length, 2);
});
