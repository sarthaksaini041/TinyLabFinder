import { assessHealth, EMPTY_HEALTH, parseMediaErrorCount, type HealthInputs } from "./nvme-health";

export const SMARTCTL_MAX_CHARS = 32768;
const MAX_LINES = 400;
const NAMES = {
  "Critical Warning": "warning",
  "Percentage Used": "used",
  "Available Spare": "spare",
  "Available Spare Threshold": "threshold",
  "Media and Data Integrity Errors": "errors",
} as const;

export function parseSmartctlText(text: string): { values: HealthInputs; count: number } | { error: string } {
  if (text.length > SMARTCTL_MAX_CHARS) return { error: "Paste only the SMART/Health section (up to 32,768 characters)." };
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.length > MAX_LINES) return { error: "Paste only the SMART/Health section (up to 400 lines)." };
  const headers = lines.map((line, index) =>
    /^SMART\/Health Information \(NVMe Log 0x02(?:, NSID 0x[0-9a-f]+)?\)$/i.test(line.trim()) ? index : -1
  ).filter(index => index >= 0);
  if (headers.length !== 1 || lines.filter(line => /^\s*SMART\/Health Information\b/i.test(line)).length !== 1) {
    return { error: "Include exactly one English smartctl NVMe SMART/Health Information header." };
  }
  const banner = /^\s*smartctl\s+\d+\./i;
  const otherSection = /^\s*=== START OF (?:INFORMATION|READ SMART DATA) SECTION ===/i;
  const otherLog = /^\s*(?:SMART Attributes Data Structure revision number:|Vendor Specific SMART Attributes with Thresholds:|ID#\s+ATTRIBUTE_NAME|SMART Health Status:)/i;
  if (lines.filter(line => banner.test(line)).length > 1 || lines.some(line => otherLog.test(line)) ||
      lines.slice(headers[0] + 1).some(line => banner.test(line) || otherSection.test(line))) {
    return { error: "That text appears to contain more than one report or a non-NVMe report." };
  }

  const values = { ...EMPTY_HEALTH };
  const seen = new Set<keyof HealthInputs>();
  const invalid = "A reading is not a supported NVMe value. Check it or enter the fields manually.";
  let count = 0;
  let ended = false;
  for (const line of lines.slice(headers[0] + 1)) {
    if (!line.trim() || /^\s*===/.test(line)) { ended = true; continue; }
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const name = line.slice(0, colon).trim();
    if (!Object.hasOwn(NAMES, name)) continue;
    const key = NAMES[name as keyof typeof NAMES];
    if (seen.has(key)) return { error: "A reading appears twice. Paste one drive’s health block." };
    if (ended) return { error: "A reading is outside the health block. Paste one continuous section." };
    seen.add(key);
    let token = line.slice(colon + 1).trim();
    if (/^(?:n\/a|not reported|unknown|-)?$/i.test(token)) continue;
    if (key === "errors" && token.includes(",")) {
      const count = parseMediaErrorCount(token);
      if (count === null) return { error: invalid };
      token = String(count);
    }
    if (token.length > 39) return { error: invalid };
    values[key] = token;
    count++;
  }
  if (assessHealth(values).invalid.length) return { error: invalid };
  if (!count) return { error: "No supported readings found. Enter the available values manually." };
  return { values, count };
}
