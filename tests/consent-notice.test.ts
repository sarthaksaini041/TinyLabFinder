import assert from "node:assert/strict";
import { test } from "node:test";
import { consentRegion } from "../lib/consent-region";

test("consent region includes the EEA, UK and Switzerland", () => {
  for (const country of "AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH".split(" ")) {
    assert.equal(consentRegion(country), "regulated", country);
  }
  assert.equal(consentRegion(" gb "), "regulated");
  assert.equal(consentRegion("US"), "other");
  assert.equal(consentRegion("CA"), "other");
  for (const unknown of [null, "XX", "", "???"]) assert.equal(consentRegion(unknown), "unknown");
});
