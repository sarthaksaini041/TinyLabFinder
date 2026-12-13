import assert from "node:assert/strict";
import test from "node:test";
import { parseSmartctlText, SMARTCTL_MAX_CHARS } from "../lib/smartctl-text";

const header = "SMART/Health Information (NVMe Log 0x02, NSID 0xffffffff)";
const read = (...lines: string[]) => parseSmartctlText([header, ...lines].join("\r\n"));
const error = (result: ReturnType<typeof parseSmartctlText>) => assert.ok("error" in result);

test("extracts only the five supported fields and preserves reported zero", () => {
  assert.deepEqual(read("Serial Number: MADE-UP-TEST-ONLY", "Critical Warning: 0x00", "Percentage Used: 8%", "Available Spare: 100%",
    "Available Spare Threshold: 10%", "Media and Data Integrity Errors: 0", "Error Information Log Entries: 77"),
    { values: { warning: "0x00", used: "8%", spare: "100%", threshold: "10%", errors: "0" }, count: 5 });
});

test("partial, unknown and malformed entries cannot masquerade as zero or another drive", () => {
  assert.deepEqual(read("Available Spare: N/A", "Media and Data Integrity Errors: 1,234"),
    { values: { warning: "", used: "", spare: "", threshold: "", errors: "1234" }, count: 1 });
  error(read("Critical Warning: 0", "Critical Warning: 0"));
  error(read("Available Spare: 101%"));
  error(read("Media and Data Integrity Errors: 12,34"));
  error(read("Available Spare: unknown"));
  error(read("Available Spare: 10%", "", header, "Percentage Used: 8%"));
  error(parseSmartctlText("ID# ATTRIBUTE_NAME\nPercentage Used: 8%"));
  error(read("Critical Warning: 0", "", "SMART/Health Information (NVMe Log 0x99)", "Percentage Used: 8%"));
  error(read("Critical Warning: 0", "", "=== START OF INFORMATION SECTION ===", "Serial Number: OTHER-DEMO-DRIVE"));
  error(read("Critical Warning: 0", "", "smartctl 7.4", "ID# ATTRIBUTE_NAME"));
  error(parseSmartctlText(" ".repeat(SMARTCTL_MAX_CHARS + 1)));
  error(read(...Array(400).fill("Version: demo")));
});

test("supports older smartctl header and checks 128 bits without Number rounding", () => {
  const max = String((1n << 128n) - 1n);
  const result = parseSmartctlText("SMART/Health Information (NVMe Log 0x02)\nMedia and Data Integrity Errors: " + max);
  assert.ok("values" in result);
  assert.equal(result.values.errors, max);
  error(read("Media and Data Integrity Errors: " + String(1n << 128n)));
});

test("a separated conflicting reading must not leave the first block looking clean", () => {
  const clean = ["Critical Warning: 0x00", "Percentage Used: 4%", "Available Spare: 100%", "Available Spare Threshold: 10%", "Media and Data Integrity Errors: 0"];
  error(read(...clean, "", "Media and Data Integrity Errors: 42"));
  error(read(...clean, "=== other section ===", "Critical Warning: 0x01"));
  error(read("Critical Warning: 0", "", "Available Spare: 1%"));
  assert.deepEqual(read(...clean, "", "Error Information (NVMe Log 0x01)", "No Errors Logged"), read(...clean));
});

test("grouped logs and manual readings reject the same malformed and overflowing counters", () => {
  for (const v of ["0,000", "00,005", "1,00", (1n << 128n).toLocaleString("en-US")]) {
    error(read("Media and Data Integrity Errors: " + v));
  }
  const max = (1n << 128n) - 1n;
  const result = read("Media and Data Integrity Errors: " + max.toLocaleString("en-US"));
  assert.ok("values" in result);
  assert.equal(result.values.errors, String(max));
});
