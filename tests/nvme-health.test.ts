import assert from "node:assert/strict";
import { test } from "node:test";
import { assessHealth, boundNvmeInput, compareMediaErrors, describeCriticalWarning, EMPTY_HEALTH, MEDIA_COUNT_LENGTH } from "../lib/nvme-health";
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

test("media error comparison respects scope and preserves integer precision", () => {
  assert.deepEqual(compareMediaErrors("0", "2", false), { kind: "unconfirmed" });
  assert.deepEqual(compareMediaErrors("", "2", true), { kind: "missing" });
  assert.deepEqual(compareMediaErrors("9", "8", true), { kind: "lower" });
  assert.deepEqual(compareMediaErrors("0", "0", true), { kind: "unchanged" });
  assert.deepEqual(compareMediaErrors("9007199254740992", "9007199254740993", true), { kind: "increase", count: "1" });
  assert.deepEqual(compareMediaErrors("0", String((1n << 128n) - 1n), true), { kind: "increase", count: String((1n << 128n) - 1n) });
  assert.deepEqual(compareMediaErrors("0", String(1n << 128n), true), { kind: "invalid" });
});

test("bounded input never silently truncates a long value into a valid short one", () => {
  assert.equal(boundNvmeInput(" 0x01 ", 4), "0x01");
  for (const [input, max, key] of [["0x001", 4, "warning"], ["09999%", 4, "used"], ["99999", 4, "spare"], ["10000%", 4, "threshold"], ["9".repeat(400), 40, "errors"]] as const) {
    const safe = boundNvmeInput(input, max);
    assert.equal(safe.endsWith("…"), true);
    assert.equal(safe.length, max);
    assert.deepEqual(assessHealth({ ...noFlags, [key]: safe }).invalid, [key]);
  }
});

test("NVMe spare byte and numeric readings report one issue, preserving other flags and fallback", () => {
  const readings = { used: "10", spare: "5", threshold: "10", errors: "0" };
  const raw = assessHealth({ ...readings, warning: "0x01" });
  assert.deepEqual(raw.urgent, describeCriticalWarning(1));
  assert.deepEqual(assessHealth({ ...readings, warning: "0x03" }).urgent, describeCriticalWarning(3));
  assert.deepEqual(assessHealth({ ...readings, warning: "0x01", spare: "" }).urgent, raw.urgent);
  for (const warning of ["", "0x00", "257"]) {
    const result = assessHealth({ ...readings, warning });
    assert.equal(result.urgent.length, 1);
    assert.match(result.urgent[0], /Available Spare is below/);
    if (warning === "257") assert(result.invalid.includes("warning"));
  }
});

test("manual NVMe media error readings accept whole grouped counts without losing precision", () => {
  assert.equal(assessHealth({ ...noFlags, errors: "1,000" }).review.length, 1);
  assert.deepEqual(compareMediaErrors("1,000", "1002", true), { kind: "increase", count: "2" });
  assert.deepEqual(compareMediaErrors("9,007,199,254,740,992", "9,007,199,254,740,993", true), { kind: "increase", count: "1" });
  const max = (1n << 128n) - 1n;
  assert.deepEqual(compareMediaErrors((max - 1n).toLocaleString("en-US"), max.toLocaleString("en-US"), true), { kind: "increase", count: "1" });
  for (const v of ["1,00", "1,000.0", "0,015", "00,000", "1,000,00", "~1,000", "1 000", (max + 1n).toLocaleString("en-US")]) {
    assert.deepEqual(compareMediaErrors("0", v, true), { kind: "invalid" });
    assert.deepEqual(assessHealth({ ...noFlags, errors: v }).invalid, ["errors"]);
  }
});

test("a maximum-length grouped media count followed by junk cannot become a valid prefix", () => {
  const max = ((1n << 128n) - 1n).toLocaleString("en-US");
  assert.equal(max.length, MEDIA_COUNT_LENGTH);
  const clipped = boundNvmeInput(max + "x", MEDIA_COUNT_LENGTH);
  assert.ok(clipped.endsWith("…"));
  assert.deepEqual(compareMediaErrors("0", clipped, true), { kind: "invalid" });
  assert.equal(boundNvmeInput(" " + max + " ", MEDIA_COUNT_LENGTH), max);
});
