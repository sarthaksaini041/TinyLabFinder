import assert from "node:assert/strict";
import { test } from "node:test";
import { assessHealth, EMPTY_HEALTH } from "../lib/nvme-health";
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
