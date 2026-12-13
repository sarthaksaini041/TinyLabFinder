import assert from "node:assert/strict";
import { test } from "node:test";
import { getView, nvmeStorageLabel } from "../lib/catalog";
import { comparisonHref, toggleShortlist } from "../lib/shortlist";

test("comparison requires two distinct models and opens the existing query route", () => {
  assert.equal(comparisonHref(["dell-optiplex-7080-micro"]), null);
  assert.equal(comparisonHref(["same", "same"]), null);
  assert.equal(comparisonHref(["dell-optiplex-7080-micro", "lenovo-thinkcentre-m920q"]), "/compare?m=dell-optiplex-7080-micro,lenovo-thinkcentre-m920q");
});

test("three slots are the limit and deselecting frees a slot", () => {
  const three = ["a", "b", "c"];
  assert.deepEqual(toggleShortlist(three, "d"), three);
  assert.deepEqual(toggleShortlist(toggleShortlist(three, "b"), "d"), ["a", "c", "d"]);
});

test("7080 Micro distinguishes its two NVMe slots, radio slot and expansion/power variants", () => {
  const model = getView("dell-optiplex-7080-micro")!;
  assert.equal(model.storage.m2Nvme, 2);
  assert.equal(nvmeStorageLabel(model.storage), "2 M.2 NVMe slots: one 2230/2280 slot and one 2280-only slot");
  assert.match(model.storage.wifiM2!, /not an SSD slot/);
  assert.match(model.pcieNote!.note, /PCIe Gen3 x8.*Factory|PCIe Gen3 x8.*factory/);
  assert.match(model.adapterNote!.note, /90 W or 130 W.*180 W/);
  assert.match(model.storage.sataAssembly!.guideUrl, /optiplex-7080-micro/);
});

test("buyers can reduce an early oversized selection without replacing models", () => {
  const early = ["a", "b", "c", "d"];
  assert.deepEqual(toggleShortlist(early, "e"), early);
  const reduced = toggleShortlist(early, "b");
  assert.equal(comparisonHref(reduced), "/compare?m=a,c,d");
  assert.deepEqual(early, ["a", "b", "c", "d"]);
});
