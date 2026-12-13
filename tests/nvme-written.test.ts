import assert from "node:assert/strict";
import test from "node:test";
import { writtenRange } from "../lib/nvme-written";

test("reported host writes cover a rounded interval, not a precise total", () => {
  assert.deepEqual(writtenRange("1"), { lower: 512n, upper: 512000n, gb: "0.000512", tb: "0.000000512" });
  assert.deepEqual(writtenRange(" 1,000,000 "), { lower: 511999488512n, upper: 512000000000n, gb: "512", tb: "0.512" });
  assert.deepEqual(writtenRange("1953125"), { lower: 999999488512n, upper: 1000000000000n, gb: "1000", tb: "1" });
  const max = (1n << 128n) - 1n;
  const huge = writtenRange(String(max));
  assert.ok(huge && typeof huge === "object");
  assert.equal(huge.upper, max * 512000n);
});

test("unreported and missing differ; reject ambiguous, formatted-size or overflowing counts", () => {
  assert.equal(writtenRange("0"), "unreported");
  assert.equal(writtenRange(" "), null);
  for (const input of ["1e6", "1,00", "1.5", "-1", "1,000 [512 MB]", "0,512", String(1n << 128n)]) {
    assert.equal(writtenRange(input), "invalid");
  }
});
