import assert from "node:assert/strict";
import { test } from "node:test";
import { buildList } from "../lib/build";
import { getView, nvmeStorageLabel } from "../lib/catalog";

for (const [slug, count, lengths] of [
  ["lenovo-thinkcentre-m75q-gen-2", 1, [2242, 2280]],
  ["lenovo-thinkcentre-m90q-gen-1", 2, [2242, 2280]],
  ["dell-optiplex-3080-micro", 1, [2230, 2280]],
] as const) {
  test(`${slug}: spec and buying guidance distinguish drive length from slot count`, () => {
    const model = getView(slug)!;
    assert.equal(model.storage.m2Nvme, count);
    const sizeText = lengths.join(" or ");
    assert.ok(nvmeStorageLabel(model.storage).includes(sizeText));
    const item = buildList(model).find((part) => part.id === "nvme")!;
    assert.ok(item.spec.includes(sizeText));
    assert.ok(item.compatibility.includes("Check the mounting point"));
    assert.ok(item.compatibility.startsWith(`${count} M.2 storage ${count === 1 ? "slot." : "slots."}`));
  });
}

test("Dell 7080 Micro buying guidance distinguishes its two M.2 drive sockets", () => {
  const model = getView("dell-optiplex-7080-micro")!;
  assert.equal(model.storage.m2Nvme, 2);
  const item = buildList(model).find((part) => part.id === "nvme")!;
  assert.match(item.spec, /one 2230\/2280 slot and one 2280-only slot/);
  assert.match(item.spec, /each drive for the slot it will occupy/);
  assert.match(item.compatibility, /^2 M\.2 storage slots\./);
});
