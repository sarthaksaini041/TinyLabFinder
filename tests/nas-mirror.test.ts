import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateMirror, minimumMirrorGB } from "../lib/nas-mirror";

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
    if (invalid === "0") assert.equal(estimateMirror("2", "2", invalid)?.marginTB, 2);
    else assert.equal(estimateMirror("2", "2", invalid), null);
  }
  assert.equal(estimateMirror("1", "", ""), null);
});

test("minimum mirror size leaves a share of total capacity unused", () => {
  assert.equal(minimumMirrorGB("3", "25"), 4000);
  assert.equal(minimumMirrorGB("1", "33"), 1493);
  assert.equal(minimumMirrorGB("1.001", "0"), 1001);
  assert.equal(minimumMirrorGB("0.001", "99"), 100);
});

test("mirror sizing rejects empty, out-of-range and overprecise inputs", () => {
  for (const value of ["", "0", "100.001", "100.0009", "1e1"]) {
    assert.equal(minimumMirrorGB(value, "20"), null);
  }
  for (const reserve of ["", "100", "20.5", "-1"]) {
    assert.equal(minimumMirrorGB("1", reserve), null);
  }
  assert.equal(estimateMirror("100.0009", "2", ""), null);
  assert.equal(estimateMirror("100.000", "2", "")?.tb, 2);
});

test("mirror planning accepts a leading decimal point without weakening bounds", () => {
  assert.equal(estimateMirror(".5", "1", ".125")?.marginTB, 0.375);
  assert.equal(estimateMirror("1", ".001", "")?.tb, 0.001);
  assert.equal(minimumMirrorGB(".5", "20"), 625);
  for (const invalid of [".", ".0001", "100.001", "0."]) {
    assert.equal(estimateMirror(invalid, "1", ""), null);
    assert.equal(minimumMirrorGB(invalid, "20"), null);
  }
});
