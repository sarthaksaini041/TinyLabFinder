import assert from "node:assert/strict";
import { test } from "node:test";
import { getView, nvmeStorageLabel } from "../lib/catalog";
import { buildList } from "../lib/build";
import { modelFaqs } from "../lib/faq";

test("HP EliteDesk 800 G5 Desktop Mini documents two 2230/2280 SSD slots, separate from WLAN", () => {
  const m = getView("hp-elitedesk-800-g5-mini")!;
  assert.equal(m.storage.m2Nvme, 2);
  assert.deepEqual(m.storage.m2FormFactors, [2230, 2280]);
  assert.match(nvmeStorageLabel(m.storage), /2230.*2280/);
  assert.match(m.storage.wifiM2!, /not a third SSD slot/);
  const kit = buildList(m).find(({ id }) => id === "nvme")!;
  assert.match(kit.spec, /2230 or 2280 NVMe SSD/);
  assert.match(kit.compatibility, /Check the mounting point/);
  assert.ok(m.sources.some(({ url }) => url.endsWith("4AA7-5436EEAP.pdf#page=2")));
  assert.match(buildList(m).find(({ id }) => id === "sata")!.compatibility, /drive cage and separate graphics card are alternative configurations/);
  assert.ok(!m.notes.some((n) => n.includes("G5 count is unconfirmed")));
});

test("HP G5 uses the conservative RAM filter but communicates both official sources", () => {
  const m = getView("hp-elitedesk-800-g5-mini")!;
  assert.equal(m.ram.maxOfficialGB, 32);
  assert.equal(m.ram.capacityDisagreement?.otherGB, 64);
  const kit = buildList(m).find(({ id }) => id === "ram")!;
  for (const text of [kit.compatibility, modelFaqs(m)[0].a]) {
    assert.match(text, /service guide lists 32 GB/);
    assert.match(text, /datasheet lists up to 64 GB/);
    assert.match(text, /Check the exact HP product number/);
    assert.doesNotMatch(text, /official maximum/);
  }
});
