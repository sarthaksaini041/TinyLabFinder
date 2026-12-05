import assert from "node:assert/strict";
import { test } from "node:test";
import { getView } from "../lib/catalog";
import { buildList } from "../lib/build";
import { modelFaqs } from "../lib/faq";

test("Dell 7080 Micro lists CPU-dependent RAM rates, Brazil limit and unchanged 64 GB ceiling", () => {
  const model = getView("dell-optiplex-7080-micro")!;
  assert.equal(model.ram.maxOfficialGB, 64);
  assert.equal(model.ram.slots, 2);
  const kit = buildList(model).find((item) => item.id === "ram")!;
  assert.match(kit.spec, /^2 × 32 GB DDR4 SODIMM/);
  for (const text of [kit.spec, modelFaqs(model)[0].a]) {
    assert.match(text, /2666 MT\/s with Pentium\/Core i3\/i5/);
    assert.match(text, /2933 MT\/s with Core i7\/i9 \(2666 MT\/s in Brazil\)/);
  }
  assert.doesNotMatch(kit.keywords, /2933/);
  assert.ok(model.sources.some(({url}) => url.includes("optiplex7080_micro_specs/memory")));
});

test("unrelated Dell 3080 Micro retains its capacity and single-rate presentation", () => {
  const model = getView("dell-optiplex-3080-micro")!;
  const kit = buildList(model).find((item) => item.id === "ram")!;
  assert.match(kit.spec, new RegExp(`runs at ${model.ram.speedMTs}`));
  assert.equal(model.ram.speedByCpu, undefined);
});
