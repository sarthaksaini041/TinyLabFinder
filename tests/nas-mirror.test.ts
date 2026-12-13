import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateMirror, minimumMirrorGB, mirrorUpgrade } from "../lib/nas-mirror";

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

test("ambiguous grouped sizes do not become much smaller datasets or drives", () => {
  for (const bad of ["1,000", " 1,024 ", "10,250", "2,3,4"]) {
    assert.equal(estimateMirror(bad, "2", ""), null);
    assert.equal(estimateMirror("2", bad, ""), null);
    assert.equal(estimateMirror("2", "2", bad), null);
    assert.equal(minimumMirrorGB(bad, "20"), null);
    assert.equal(minimumMirrorGB(bad, "20", "TiB"), null);
  }
  assert.equal(estimateMirror("1,5", "2,25", ",5")?.marginTB, 1);
  assert.equal(minimumMirrorGB("1.024", "20"), 1280);
  assert.equal(minimumMirrorGB(",001", "0"), 1);
});

test("TiB input preserves binary size through the reserve before decimal GB ceiling", () => {
  assert.equal(minimumMirrorGB("1", "20", "TB"), 1250);
  assert.equal(minimumMirrorGB(".999", "20", "TiB"), 1374);
  assert.equal(minimumMirrorGB("1", "20", "TiB"), 1375);
  assert.equal(minimumMirrorGB("1.001", "20", "TiB"), 1376);
  assert.equal(minimumMirrorGB("0.001", "20", "TiB"), 2);
  assert.equal(minimumMirrorGB("100", "99", "TiB"), 10995117);
  assert.equal(minimumMirrorGB("100.001", "0", "TiB"), null);
  assert.equal(minimumMirrorGB("0", "0", "TiB"), null);
  assert.equal(minimumMirrorGB("1", "100", "TiB"), null);
});

test("a matching pair needs two upgrades to gain capacity; a larger existing member can be kept", () => {
  assert.deepEqual(mirrorUpgrade("2", "2", "4"), { current: 2, afterOne: 2, afterBoth: 4, gainAfterOne: 0 });
  for (const [a, b] of [["1", "4"], ["4", "1"]]) {
    assert.deepEqual(mirrorUpgrade(a, b, "3"), { current: 1, afterOne: 3, afterBoth: 3, gainAfterOne: 2 });
    assert.deepEqual(mirrorUpgrade(a, b, "6"), { current: 1, afterOne: 4, afterBoth: 6, gainAfterOne: 3 });
  }
  assert.deepEqual(mirrorUpgrade("1.001", "1.002", "1,5"), { current: 1.001, afterOne: 1.002, afterBoth: 1.5, gainAfterOne: 0.001 });
});

test("guard incomplete, ambiguous, smaller and same-size upgrades", () => {
  for (const v of ["", ".000", "1,000", "100.001", "4.0000", "-1"]) {
    assert.equal(mirrorUpgrade("1", "2", v), null);
    assert.equal(mirrorUpgrade(v, "2", "4"), null);
    assert.equal(mirrorUpgrade("1", v, "4"), null);
  }
  assert.equal(mirrorUpgrade("1", "2", ".5"), "no-growth");
  assert.equal(mirrorUpgrade("2", "1", "1"), "no-growth");
});
