import assert from "node:assert/strict";
import { test } from "node:test";
import { COMPARISONS } from "../data/comparisons";
import { getView } from "../lib/catalog";
import { comparisonCpuLabel, comparisonEvidence, comparisonNetworkLabel, comparisonNetworkSources, comparisonNetworkSummary } from "../lib/comparison-evidence";

test("source-backed pair summaries are scoped to existing public routes", () => {
  for (const slug of ["7080-micro-vs-m90q-gen-1", "elitedesk-800-g5-mini-vs-m920x"]) {
    assert(COMPARISONS.some((pair) => pair.slug === slug));
    const evidence = comparisonEvidence(slug)!;
    assert.match(evidence.description, /two NVMe slots/);
    assert.match(evidence.findings.map(({ text }) => text).join(" "), /I350-T4.*Gigabit/);
    assert(evidence.sources.length >= 2);
    assert(evidence.sources.every(({ href }) => href.startsWith("https://")));
  }
  assert.equal(comparisonEvidence("3080-micro-vs-7080-micro"), undefined);
  assert.equal(comparisonEvidence("constructor"), undefined);
});


test("compare networking preserves attributed reports without generalizing to different Lenovo models", () => {
  for (const id of ["m720q", "m920q"]) {
    const model = getView(`lenovo-thinkcentre-${id}`)!;
    assert.match(comparisonNetworkLabel(model)!, /10GbE \(owner-reported, not manufacturer-listed\)/);
    assert.match(comparisonNetworkSummary(model)!, /verify the exact card/i);
    assert.match(comparisonNetworkSources([model])[0]!.href, /psref\.lenovo\.com/);
  }
  for (const id of ["m90q-gen-1", "m920x"]) {
    const model = getView(`lenovo-thinkcentre-${id}`)!;
    assert.match(comparisonNetworkLabel(model)!, /No 2\.5\/10GbE card listed in Lenovo PSREF/);
    assert.match(comparisonNetworkSummary(model)!, /I350-T4.*Gigabit Ethernet, not a 2\.5GbE or 10GbE card/);
    assert.match(comparisonNetworkSources([model])[0]!.href, /psref\.lenovo\.com/);
  }
  const dell = getView("dell-optiplex-7080-micro")!;
  assert.equal(comparisonNetworkLabel(dell), "2.5GbE (optional; select configurations)");
  assert.deepEqual(comparisonNetworkSources([dell]), []);
  assert.equal(comparisonNetworkLabel(getView("dell-optiplex-3080-micro")!), undefined);
});

test("M75q Gen 2 comparison separates listed CPU options from tested media profiles", () => {
  const gen2 = getView("lenovo-thinkcentre-m75q-gen-2")!;
  assert.match(comparisonCpuLabel(gen2), /Ryzen 4000.*media profiles.*Ryzen 5 PRO 5650GE, Ryzen 7 PRO 5750GE/);
  assert.equal(comparisonCpuLabel(getView("lenovo-thinkcentre-m75q-gen-1")!), "Ryzen 3000 (Picasso)");
  assert.deepEqual(gen2.cpuList.map(cpu => cpu.id), ["r5-4650ge", "r7-4750ge"]);
});

test("M90q Gen 1 display and regional NIC guidance stays model-specific", () => {
  const m90q = getView("lenovo-thinkcentre-m90q-gen-1")!;
  assert.match(m90q.notes.join(" "), /4096 × 2304 at 60 Hz.*4096 × 2160 at 24 Hz/);
  assert.match(m90q.notes.join(" "), /rear option.*PCIe card takes the space/);
  assert.match(m90q.extraNicOption!, /I350-T4.*EMEA/);
  assert.match(comparisonNetworkSummary(m90q)!, /excludes EMEA/);
  assert.match(comparisonEvidence("7080-micro-vs-m90q-gen-1")!.findings.map(item => item.text).join(" "), /factory option in EMEA/);
  assert.doesNotMatch(comparisonNetworkSummary(getView("lenovo-thinkcentre-m920x")!)!, /EMEA/);
});
