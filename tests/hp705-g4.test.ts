import assert from "node:assert/strict";
import { test } from "node:test";
import { HP_705_G4_MINI } from "../data/models";
import { buildList } from "../lib/build";
import { getView, measuredIdle } from "../lib/catalog";
import { modelFaqs } from "../lib/faq";

test("HP 705 G4: CPU-dependent RAM and documented alternatives do not change the 32 GB rating", () => {
  const model = getView(HP_705_G4_MINI)!;
  assert.equal(model.ram.maxOfficialGB, 32);
  assert.equal(model.ram.slots, 2);
  assert.equal(model.ram.speedByCpu, "up to 2400 MT/s with AMD PRO A-series or 2666 MT/s with Ryzen");
  assert.match(model.notes.join(" "), /A6-9500E and A10-9700E.*2200GE, 2400GE, 2200G and 2400G.*not a CPU swap list/);
  const parts = buildList(model);
  assert.match(parts.find(p => p.id === "ram")!.spec, /2 × 16 GB DDR4 SODIMM.*2400.*2666/);
  assert.doesNotMatch(parts.find(p => p.id === "ram")!.spec, /runs at 2666/);
  assert.match(modelFaqs(model)[0].a, /HP lists up to 2400 MT\/s with AMD PRO A-series or 2666 MT\/s with Ryzen/);
  assert.doesNotMatch(modelFaqs(model)[0].a, /Dell/);
  assert.match(modelFaqs(model).find(x=>x.q.includes("Jellyfin"))!.a, /catalogued Ryzen 5 PRO 2400GE, not HP PRO A-series processors or the optional Radeon RX 560/);
});

test("HP 705 G4: do not sell a SATA cage or a fixed 65 W adapter as universally compatible", () => {
  const model = getView(HP_705_G4_MINI)!;
  const parts = buildList(model);
  assert.equal(model.storage.m2Nvme, 1);
  assert.match(parts.find(p => p.id === "sata")!.compatibility, /graphics assembly replaces the SATA drive and cage/);
  assert.match(parts.find(p => p.id === "psu")!.compatibility, /65 W, 90 W and 150 W.*exact product number.*adapter label/);
  assert.equal(parts.find(p => p.id === "psu")!.keywords, "");
  assert.equal(model.pcieSlot, "none");
  assert.match(modelFaqs(model).find(x=>x.q.includes("PCIe slot"))!.a, /not a general-purpose PCIe upgrade slot/);
  assert.equal(measuredIdle(model)?.label,"11–14 W");
  assert.equal(measuredIdle(model)?.config,"Quad-core Ryzen PRO APU");
});

test("HP 800 G4 Mini and Dell 7080 controls retain separate original hardware qualifications", () => {
  const hp = getView("hp-elitedesk-800-g4-mini")!, dell = getView("dell-optiplex-7080-micro")!;
  assert(!hp.ram.speedByCpu);
  assert.doesNotMatch(buildList(hp).map(x=>x.compatibility).join(" "), /factory discrete graphics assembly replaces/);
  assert.match(modelFaqs(dell)[0].a, /Dell lists/);
  assert.equal(dell.ram.maxOfficialGB,64);
});
