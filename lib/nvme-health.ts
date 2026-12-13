export type HealthInputs = {
  warning: string; used: string; spare: string; threshold: string; errors: string;
};

export const EMPTY_HEALTH: HealthInputs = { warning: "", used: "", spare: "", threshold: "", errors: "" };

const WARNING_FLAGS = [
  "Available spare is below its threshold.",
  "Temperature is outside a controller threshold (high or low).",
  "Storage subsystem reliability is degraded.",
  "The media is in read-only mode.",
  "The volatile memory backup device has failed.",
  "The persistent memory region is read-only or unreliable; this flag is specific to that region.",
] as const;

export function describeCriticalWarning(warning: number): string[] {
  if (!Number.isInteger(warning) || warning < 1 || warning > 255) return [];
  const hex = (value: number) => "0x" + value.toString(16).toUpperCase().padStart(2, "0");
  const flags = WARNING_FLAGS.flatMap((description, bit) =>
    warning & (1 << bit) ? [hex(1 << bit) + ": " + description] : []
  );
  const unknown = warning & 0xc0;
  if (unknown) flags.push(hex(unknown) + ": not decoded by this checker; consult the controller documentation.");
  return flags;
}

// Up to 39 digits plus 12 grouping commas in an English smartctl count.
export const MEDIA_COUNT_LENGTH = 51;

// NVMe MediaErrors is a 16-byte unsigned counter.
export function parseMediaErrorCount(text: string): bigint | null {
  const value = text.trim();
  if (!/^(?:\d{1,39}|[1-9]\d{0,2}(?:,\d{3}){1,12})$/.test(value)) return null;
  const count = BigInt(value.replaceAll(",", ""));
  return count < (1n << 128n) ? count : null;
}

export type MediaErrorComparison =
  | { kind: "unconfirmed" | "missing" | "invalid" | "lower" | "unchanged" }
  | { kind: "increase"; count: string };

export function compareMediaErrors(earlier: string, later: string, sameScope: boolean): MediaErrorComparison {
  if (!sameScope) return { kind: "unconfirmed" };
  if (!earlier.trim() || !later.trim()) return { kind: "missing" };
  const first = parseMediaErrorCount(earlier), second = parseMediaErrorCount(later);
  if (first === null || second === null) return { kind: "invalid" };
  if (second < first) return { kind: "lower" };
  if (second === first) return { kind: "unchanged" };
  return { kind: "increase", count: String(second - first) };
}

export function boundNvmeInput(text: string, max: number): string {
  if (text.length <= max) return text;
  const value = text.trim();
  return value.length <= max ? value : value.slice(0, max - 1) + "…";
}

export function assessHealth(input: HealthInputs) {
  const warningText = input.warning.trim();
  const warning = /^(?:0x[0-9a-f]{1,2}|\d{1,3})$/i.test(warningText) ? Number(warningText) : NaN;
  const integer = (s: string, max: number) => /^\d{1,3}%?$/.test(s.trim()) && Number(s.trim().replace(/%$/, "")) <= max ? Number(s.trim().replace(/%$/, "")) : NaN;
  const used = integer(input.used, 255), spare = integer(input.spare, 100), threshold = integer(input.threshold, 100);
  const errors = parseMediaErrorCount(input.errors);
  const invalid = (Object.keys(input) as (keyof HealthInputs)[]).filter((k) => input[k].trim() &&
    ({ warning: !Number.isFinite(warning) || warning > 255, used: Number.isNaN(used), spare: Number.isNaN(spare), threshold: Number.isNaN(threshold), errors: errors === null })[k]);
  const missing = (Object.keys(input) as (keyof HealthInputs)[]).filter(k => !input[k].trim());
  const urgent: string[] = [], review: string[] = [];
  urgent.push(...describeCriticalWarning(warning));
  const hasSpareWarning = warning >= 1 && warning <= 255 && (warning & 0x01) !== 0;
  if (spare < threshold && !hasSpareWarning) urgent.push("Available Spare is below the drive’s own threshold.");
  if (used >= 100) review.push("The drive reports its estimated endurance has been used. This does not itself prove failure.");
  if (errors !== null && errors > 0n) review.push("The drive reports past unrecovered media or data integrity errors. Save the count and check whether it rises.");
  return { invalid, missing, urgent, review, clear: !invalid.length && !missing.length && !urgent.length && !review.length };
}
