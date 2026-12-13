import assert from "node:assert/strict";
import test from "node:test";
import { additionalWrites, writtenRange } from "../lib/nvme-written";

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

test("bound changes using both rounded readings, including the same bucket", () => {
  assert.deepEqual(additionalWrites("1,000", "1,001", true), { lower: 512n, upper: 1023488n });
  assert.deepEqual(additionalWrites("1", "1", true), { lower: 0n, upper: 511488n });
  const max = (1n << 128n) - 1n;
  assert.deepEqual(additionalWrites(String(max - 2n), String(max), true), { lower: 512512n, upper: 1535488n });
});

test("do not infer writes for unreliable or missing readings", () => {
  assert.equal(additionalWrites("1", "2", false), "unconfirmed");
  assert.equal(additionalWrites("", "2", true), "missing");
  assert.equal(additionalWrites("2", "1", true), "decreased");
  assert.equal(additionalWrites("0", "1", true), "unreported");
  assert.equal(additionalWrites("1", "0", true), "unreported");
  assert.equal(additionalWrites("1", "1,00", true), "invalid");
  assert.equal(additionalWrites("1", String(1n << 128n), true), "invalid");
});
