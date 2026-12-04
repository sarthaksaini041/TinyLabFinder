import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG } from "../lib/catalog";
import { DEFAULT_ANSWERS, recommend, rulesFor } from "../lib/quiz";

test("NAS and drive count become one minimum, preserving the strictest choice", () => {
  const oneDriveModel = { ...CATALOG[0], totalDrives: 1 };
  for (const [choice, minimum] of [[1, 2], [2, 2], [3, 3]] as const) {
    const answers = { ...DEFAULT_ANSWERS, use: "storage", drives: choice } as const;
    const expected = `${minimum}+ internal drives`;
    assert.deepEqual(rulesFor(answers).map((r) => r.label), [expected]);
    const fit = recommend(answers);
    assert.ok(fit.matches.length > 0);
    assert.deepEqual(fit.matches.map((r) => r.model.slug).sort(), CATALOG.filter((m) => m.totalDrives >= minimum).map((m) => m.slug).sort());
    assert.deepEqual(recommend(answers, [oneDriveModel]).nearMisses[0].missed, [expected]);
  }
});

test("router plus second port represents one hardware constraint", () => {
  const noSecondPort = { ...CATALOG[0], pcieSlot: "none", extraNicOption: null } as const;
  const answers = { ...DEFAULT_ANSWERS, use: "router", network: "second-port" } as const;
  const result = recommend(answers, [noSecondPort]);
  assert.equal(result.rules.length, 1);
  assert.equal(result.matches.length, 0);
  assert.equal(result.nearMisses.length, 1);
  assert.deepEqual(result.nearMisses[0].missed, result.rules);
  assert.deepEqual(recommend(answers).matches.map((r) => r.model.slug), recommend({ ...answers, network: "1g" }).matches.map((r) => r.model.slug));
});
