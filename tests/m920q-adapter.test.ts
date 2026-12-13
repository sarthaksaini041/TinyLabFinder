import assert from "node:assert/strict";
import { test } from "node:test";
import { buildList } from "../lib/build";
import { getView } from "../lib/catalog";

test("M920q adapter options do not prescribe a wattage for an unknown configuration", () => {
  const model = getView("lenovo-thinkcentre-m920q")!;
  assert.deepEqual(model.psuW, [65, 90, 135]);
  assert.match(model.adapterNote!.sourceUrl, /ThinkCentre_M920_Tiny_Spec/);
  assert.match(model.adapterNote!.note, /without an adapter/);
  for (const name of ["M720q", "M920q"]) {
    const machine = getView("lenovo-thinkcentre-" + name.toLowerCase())!;
    const item = buildList(machine).find(({ id }) => id === "psu")!;
    assert.equal(item.spec, "Lenovo adapter matched to the exact " + name + " configuration");
    assert.equal(item.keywords, "Lenovo ThinkCentre " + name + " power adapter");
    assert.equal(item.compatibility, machine.adapterNote!.note);
  }
});
