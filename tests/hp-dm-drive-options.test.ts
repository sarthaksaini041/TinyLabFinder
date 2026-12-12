import assert from "node:assert/strict";
import { test } from "node:test";
import { USE_CASES } from "../data/usecases";
import { getView } from "../lib/catalog";
import { modelFaqs } from "../lib/faq";
import { DEFAULT_ANSWERS, recommend } from "../lib/quiz";

test("HP G4, G5, G8 and G9 Mini factory options do not silently turn two SSD slots and a bay into three drives", () => {
  const hp = [...[4, 5, 8].map(g => getView(`hp-elitedesk-800-g${g}-mini`)!), getView("hp-elite-mini-800-g9")!];
  const lenovo = getView("lenovo-thinkcentre-m920x")!;
  const both = [...hp, lenovo];
  for (const m of hp) {
    assert.equal(m.totalDrives, 3);
    assert.equal(m.storage.m2Nvme, 2);
    assert.equal(m.storage.sata25, 1);
    assert.ok(modelFaqs(m).some(f => f.a.includes("up to 2 drives together, not all 3")));
    assert.match(USE_CASES.find(u => u.slug === "best-budget-mini-pc-home-server")!.why(m), /2 drives$/);
    assert.match(USE_CASES.find(u => u.slug === "mini-pcs-with-two-nvme-slots")!.why(m), /2 drives together/);
  }
  for (const use of ["general", "storage"] as const) {
    assert.equal(recommend({ ...DEFAULT_ANSWERS, drives: 2, use }, both).matches.length, both.length);
    assert.deepEqual(recommend({ ...DEFAULT_ANSWERS, drives: 3, use }, both).matches.map(r => r.model.slug), [lenovo.slug]);
  }
});
