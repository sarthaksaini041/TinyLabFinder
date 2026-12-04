import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateMirror } from "../lib/nas-mirror";

test("mirror uses the smaller drive in either order and converts decimal TB to TiB", () => {
  const result = estimateMirror("4", "2", "1.5");
  assert.deepEqual(result, { tb: 2, tib: 2e12 / (2 ** 40), unusedTB: 2, marginTB: 0.5 });
  assert.deepEqual(estimateMirror("2", "4", "1.5"), result);
});

test("target fit distinguishes equality, insufficient space and omitted target", () => {
  assert.equal(estimateMirror("0.5", "0.512", "0.5")?.marginTB, 0);
  assert.equal(estimateMirror("0.5", "0.512", "0.501")?.marginTB, -0.001);
  assert.equal(estimateMirror("0.5", "0.512", "")?.marginTB, null);
});

test("rejects invalid sizes without rendering stale results", () => {
  for (const invalid of ["0", "101", "-1", "Infinity", "0.0001", "1e2", "1.2.3"]) {
    assert.equal(estimateMirror(invalid, "2", ""), null);
    assert.equal(estimateMirror("2", "2", invalid), null);
  }
  assert.equal(estimateMirror("1", "", ""), null);
});
