import assert from "node:assert/strict";
import { test } from "node:test";
import { getView } from "../lib/catalog";
import { buildList } from "../lib/build";
import { modelFaqs } from "../lib/faq";

const m = getView("lenovo-thinkcentre-m90q-gen-1")!;

test("M90q Gen 1: kit and FAQ distinguish the two catalogued CPU ceilings", () => {
  const kit = buildList(m).find(i => i.id === "ram")!;
  for (const text of [kit.spec, modelFaqs(m).find(f => f.q.includes("RAM"))!.a]) {
    assert.match(text, /2666 MT\/s on the i5-10500T.*2933 MT\/s on the i7-10700T/);
    assert.doesNotMatch(text, /runs at 2933/);
  }
  assert.match(kit.keywords, /JEDEC/);
});

test("M90q Gen 1: distinguish SSD options from actual array configuration", () => {
  const notes = m.notes.join(" ");
  assert.match(notes, /2242.*PCIe 3\.0 x2 and x4.*2280.*x4/);
  assert.match(notes, /RAID presets only on special-bid models.*RAID 1.*member drives/);
  assert.equal(m.storage.m2Nvme, 2);
  assert.ok(m.sources?.some(s => s.url.endsWith("/ThinkCentre_M90q_Spec.html")));
});
