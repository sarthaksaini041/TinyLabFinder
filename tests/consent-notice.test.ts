import assert from "node:assert/strict";
import { test } from "node:test";
import vm from "node:vm";
import { CONSENT_KEY, CONSENT_NOTICE_BOOTSTRAP } from "../lib/consent";

test("only already saved valid choices suppress the first-paint notice, with no writes", () => {
  for (const [raw, expected] of [
    [null, false],
    ["invalid json", false],
    ['{"v":0,"analytics":true}', false],
    ['{"v":1,"analytics":"no"}', false],
    ['{"v":1,"analytics":false}', true],
    ['{"v":1,"analytics":true}', true],
  ] as const) {
    let hidden = false;
    vm.runInNewContext(CONSENT_NOTICE_BOOTSTRAP, {
      localStorage: { getItem: (key: string) => { assert.equal(key, CONSENT_KEY); return raw; } },
      document: { documentElement: { setAttribute: (attr: string) => { assert.equal(attr, "data-consent-known"); hidden = true; } } },
    });
    assert.equal(hidden, expected, String(raw));
  }
  assert.doesNotThrow(() => vm.runInNewContext(CONSENT_NOTICE_BOOTSTRAP, {
    localStorage: { getItem: () => { throw new Error("Browser storage unavailable"); } },
  }));
});
