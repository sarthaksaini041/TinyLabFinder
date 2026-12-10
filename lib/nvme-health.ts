export type HealthInputs = {
  warning: string; used: string; spare: string; threshold: string; errors: string;
};

export const EMPTY_HEALTH: HealthInputs = { warning: "", used: "", spare: "", threshold: "", errors: "" };

export function assessHealth(input: HealthInputs) {
  const warningText = input.warning.trim();
  const warning = /^(?:0x[0-9a-f]{1,2}|\d{1,3})$/i.test(warningText) ? Number(warningText) : NaN;
  const integer = (s: string, max: number) => /^\d{1,3}%?$/.test(s.trim()) && Number(s.trim().replace(/%$/, "")) <= max ? Number(s.trim().replace(/%$/, "")) : NaN;
  const used = integer(input.used, 255), spare = integer(input.spare, 100), threshold = integer(input.threshold, 100);
  const rawErrors = /^\d{1,39}$/.test(input.errors.trim()) ? BigInt(input.errors.trim()) : null;
  // MediaErrors is a 16-byte unsigned counter, not just any 39 digits.
  const errors = rawErrors !== null && rawErrors < (1n << 128n) ? rawErrors : null;
  const invalid = (Object.keys(input) as (keyof HealthInputs)[]).filter((k) => input[k].trim() &&
    ({ warning: !Number.isFinite(warning) || warning > 255, used: Number.isNaN(used), spare: Number.isNaN(spare), threshold: Number.isNaN(threshold), errors: errors === null })[k]);
  const missing = (Object.keys(input) as (keyof HealthInputs)[]).filter(k => !input[k].trim());
  const urgent: string[] = [], review: string[] = [];
  if (warning > 0 && warning <= 255) urgent.push("Critical Warning is nonzero. Read the decoded warning and do not rely on the drive until you know why.");
  if (spare < threshold) urgent.push("Available Spare is below the drive’s own threshold.");
  if (used >= 100) review.push("The drive reports its estimated endurance has been used. This does not itself prove failure.");
  if (errors !== null && errors > 0n) review.push("The drive reports past unrecovered media or data integrity errors. Save the count and check whether it rises.");
  return { invalid, missing, urgent, review, clear: !invalid.length && !missing.length && !urgent.length && !review.length };
}
