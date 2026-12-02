import assert from "node:assert/strict";
import { test } from "node:test";
import type { Model } from "../data/models";
import { ebaySearchUrl, isAffiliate } from "../lib/listings";

const model = { name: "Lenovo ThinkCentre M920q Tiny", slug: "lenovo-m920q" } as Model;
const envKey = "NEXT_PUBLIC_EPN_CAMPAIGN_ID";
const fixtureCampaign = "1234567890";
function withCampaign(value: string | undefined, check: () => void) {
  const prior = process.env[envKey];
  if (value === undefined) delete process.env[envKey];
  else process.env[envKey] = value;
  try { check(); }
  finally {
    if (prior === undefined) delete process.env[envKey];
    else process.env[envKey] = prior;
  }
}

test("shopping links work without tracking when the campaign is missing or blank", () => {
  for (const value of [undefined, "  "]) {
    withCampaign(value, () => {
      const url = new URL(ebaySearchUrl(model, "EBAY_GB", "comparison"));
      assert.equal(isAffiliate(), false);
      assert.equal(url.host, "www.ebay.co.uk");
      assert.equal(url.searchParams.get("_nkw"), "Lenovo ThinkCentre M920q");
      for (const key of ["campid", "customid", "mkrid", "toolid", "mkcid"]) {
        assert.equal(url.searchParams.has(key), false);
      }
    });
  }
});

test("affiliate shopping links distinguish comparison and model placement", () => {
  withCampaign(` ${fixtureCampaign} `, () => {
    assert.equal(isAffiliate(), true);
    const regular = new URL(ebaySearchUrl(model));
    const comparison = new URL(ebaySearchUrl(model, "EBAY_US", "comparison"));
    for (const url of [regular, comparison]) {
      assert.equal(url.host, "www.ebay.com");
      assert.equal(url.searchParams.get("campid"), fixtureCampaign);
      assert.equal(url.searchParams.get("mkrid"), "711-53200-19255-0");
    }
    assert.equal(regular.searchParams.get("customid"), model.slug);
    assert.equal(comparison.searchParams.get("customid"), `compare-${model.slug}`);
  });
});
