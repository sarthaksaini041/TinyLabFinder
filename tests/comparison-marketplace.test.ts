import assert from "node:assert/strict";
import { test } from "node:test";
import { getView, nvmeStorageLabel } from "../lib/catalog";
import { ebaySearchUrl, MARKETPLACES, type MarketplaceId } from "../lib/listings";

test("both comparison models have specific direct search links in every marketplace", () => {
  const a = getView("lenovo-thinkcentre-m920q")!;
  const b = getView("lenovo-thinkcentre-m920x")!;
  assert.ok(a && b);
  for (const market of Object.keys(MARKETPLACES) as MarketplaceId[]) {
    const [first, second] = [a, b].map((model) => new URL(ebaySearchUrl(model, market, "comparison")));
    assert.equal(first.hostname, MARKETPLACES[market].host);
    assert.equal(second.hostname, MARKETPLACES[market].host);
    assert.match(first.searchParams.get("_nkw")!, /M920q/i);
    assert.match(second.searchParams.get("_nkw")!, /M920x/i);
  }
});

test("3080 Micro's two form factors describe one SSD slot, not two", () => {
  const model = getView("dell-optiplex-3080-micro")!;
  assert.equal(nvmeStorageLabel(model.storage), "1 M.2 NVMe slot (2230 or 2280)");
  assert.match(model.storage.wifiM2!, /not an SSD slot/);
  assert.match(model.adapterNote!.note, /65 W, 4.5 mm/);
  assert.equal(new URL(model.adapterNote!.sourceUrl).hostname, "www.dell.com");
  assert.match(model.storage.sataAssembly!.note, /slides into a connector/);
  assert.equal(new URL(model.storage.sataAssembly!.guideUrl).hostname, "www.dell.com");
});
