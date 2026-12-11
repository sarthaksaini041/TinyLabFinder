import assert from "node:assert/strict";
import { test } from "node:test";
import { buildList } from "../lib/build";
import { getView, nvmeStorageLabel } from "../lib/catalog";
import { modelFaqs } from "../lib/faq";

test("M720q lists 2242 and 2280 as alternatives for one and the same NVMe slot", () => {
  const m = getView("lenovo-thinkcentre-m720q")!;
  assert.equal(m.storage.m2Nvme, 1);
  assert.equal(m.storage.sata25, 1);
  assert.equal(m.totalDrives, 2);
  assert.equal(nvmeStorageLabel(m.storage), "1 M.2 NVMe slot (2242 or 2280)");
  assert.match(m.storage.wifiM2!, /WLAN.*not a second SSD/);
  const nvme = buildList(m).find(part => part.id === "nvme")!;
  assert.match(nvme.spec, /M\.2 2242 or 2280 NVMe SSD/);
  assert.match(nvme.compatibility, /1 M\.2 storage slot\. Check the mounting point/);
  assert.match(modelFaqs(m).find(faq => faq.q.includes("NVMe"))!.a, /1 M\.2 NVMe slot/);
  assert.match(m.notes.join(" "), /same M\.2 SSD slot.*mounting point.*shorter drive/);
});

test("M920q and M920x remain distinct storage layouts", () => {
  const m920q = getView("lenovo-thinkcentre-m920q")!, m920x = getView("lenovo-thinkcentre-m920x")!;
  assert.equal(m920q.storage.m2Nvme,1);
  assert.equal(m920x.storage.m2Nvme,2);
  assert.equal(m920q.storage.m2FormFactors,undefined);
});

test("M720q parts and FAQ distinguish RAM speeds by CPU without changing capacity", () => {
  const m = getView("lenovo-thinkcentre-m720q")!;
  assert.equal(m.ram.maxOfficialGB, 32);
  assert.equal(m.ram.speedMTs, 2666);
  const speeds = /2400 MT\/s on the i3-8100T or 2666 MT\/s on the i5-8500T, i5-9500T and i7-8700T/;
  assert.match(buildList(m).find(part => part.id === "ram")!.spec, speeds);
  assert.match(modelFaqs(m)[0].a, speeds);
});
