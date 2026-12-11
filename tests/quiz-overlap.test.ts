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

test("quiz counts only drives that can coexist with the installed internal network option", () => {
  const names = (drives: 1 | 2 | 3, network: "1g" | "10g" | "2.5g" | "second-port", use: "general" | "router" | "storage" = "general") =>
    recommend({ ...DEFAULT_ANSWERS, drives, network, use }).matches.map((r) => r.model.shortName);
  for (const nic of ["10g", "2.5g", "second-port"] as const) {
    for (const m of ["M720q", "M920q", "M920x", "M90q Gen 1"]) assert.ok(names(1, nic).includes(m));
    for (const m of ["M720q", "M920q"]) {
      assert.ok(!names(2, nic).includes(m));
      assert.ok(!names(1, nic, "storage").includes(m));
      assert.ok(names(2, "1g").includes(m));
      assert.ok(!names(2, "1g", "router").includes(m));
    }
    for (const m of ["M920x", "M90q Gen 1"]) {
      assert.ok(names(2, nic).includes(m));
      assert.ok(!names(3, nic).includes(m));
      assert.ok(names(3, "1g").includes(m));
    }
  }
  const result = recommend({ ...DEFAULT_ANSWERS, drives: 3, network: "10g" });
  assert.equal(result.matches.length, 0);
  assert.ok(result.nearMisses.some((item) => item.missed.includes("3+ internal drives with the network option installed")));
});
