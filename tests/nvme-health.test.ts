import assert from "node:assert/strict";
import { test } from "node:test";
import { assessHealth, describeCriticalWarning, EMPTY_HEALTH } from "../lib/nvme-health";
const noFlags = { warning: "0x00", used: "8%", spare: "100%", threshold: "10", errors: "0" };
test("only complete valid NVMe readings can yield no flags", () => {
  assert.equal(assessHealth(noFlags).clear, true);
  assert.equal(assessHealth(EMPTY_HEALTH).clear, false);
  assert.deepEqual(assessHealth({ ...noFlags, errors: "" }).missing, ["errors"]);
  assert.deepEqual(assessHealth({ ...noFlags, warning: "0x100", spare: "101%", used: "256", errors: "1.1" }).invalid, ["warning", "used", "spare", "errors"]);
});
test("NVMe warning and below-threshold spare take priority even with incomplete health log", () => {
  assert.equal(assessHealth({ ...EMPTY_HEALTH, warning: "0x04" }).urgent.length, 1);
  assert.equal(assessHealth({ ...noFlags, spare: "9" }).urgent.length, 1);
  assert.equal(assessHealth({ ...noFlags, spare: "10" }).urgent.length, 0);
});
test("consumed rated endurance and historical media errors warrant review, not certain failure", () => {
  const result = assessHealth({ ...noFlags, used: "100", errors: "12345678901234567890123456789" });
  assert.equal(result.review.length, 2);
  assert.equal(result.urgent.length, 0);
});

test("media errors stay within the unsigned 128-bit field without rounding", () => {
  const limit = 1n << 128n;
  assert.deepEqual(assessHealth({ ...noFlags, errors: String(limit - 1n) }).invalid, []);
  assert.equal(assessHealth({ ...noFlags, errors: String(limit - 1n) }).review.length, 1);
  for (const errors of [String(limit), "9".repeat(39), "1" + "0".repeat(39)]) {
    const result = assessHealth({ ...noFlags, errors });
    assert.deepEqual(result.invalid, ["errors"]);
    assert.deepEqual(result.review, []);
    assert.equal(result.clear, false);
  }
});

test("each of 256 warning values decodes exactly its known flags and reports unknown bits", () => {
  const hex = (value: number) => "0x" + value.toString(16).toUpperCase().padStart(2, "0");
  for (let warning = 0; warning <= 255; warning++) {
    const expected = [1, 2, 4, 8, 16, 32].filter(bit => warning & bit).map(hex);
    if (warning & 0xc0) expected.push(hex(warning & 0xc0));
    assert.deepEqual(describeCriticalWarning(warning).map(line => line.split(":")[0]), expected);
    assert.deepEqual(assessHealth({ ...noFlags, warning: hex(warning) }).urgent,
      assessHealth({ ...noFlags, warning: String(warning) }).urgent);
  }
  assert.match(describeCriticalWarning(0x08)[0], /read-only mode/);
  assert.match(describeCriticalWarning(0x20)[0], /specific to that region/);
  assert.match(describeCriticalWarning(0x80)[0], /not decoded/);
  for (const invalid of [NaN, 256, -1, 2.5]) assert.deepEqual(describeCriticalWarning(invalid), []);
});
