import assert from "node:assert/strict";
import { test } from "node:test";
import { COMPARISONS } from "../data/comparisons";
import { editorialPairFor } from "../lib/editorial-pair";

test("picker hands published curated pairs off in either order", () => {
  const curated = COMPARISONS.filter((c) => c.kind === "curated");
  for (const pair of curated) {
    assert.equal(editorialPairFor([pair.a, pair.b], curated), pair);
    assert.equal(editorialPairFor([pair.b, pair.a], curated), pair);
  }
});

test("a guide is not suggested for single, duplicate, three-model, invalid, or generated selections", () => {
  const curated = COMPARISONS.filter((c) => c.kind === "curated");
  const [{ a, b }] = curated;
  for (const requested of [[], [a], [a, a], [a, b, "unknown"], [a, "unknown"]]) {
    assert.equal(editorialPairFor(requested, curated), undefined);
  }
  const generated = COMPARISONS.find((c) => c.kind !== "curated")!;
  assert.equal(editorialPairFor([generated.a, generated.b], curated), undefined);
});
