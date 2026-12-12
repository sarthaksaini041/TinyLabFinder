// A thousandth of decimal GB is one MB. Compare integer kB before formatting.
function milli(value: string, max: number) {
  const match = /^(\d{1,7})(?:\.(\d{1,3}))?$/.exec(value.trim());
  if (!match) return null;
  const n = Number(match[1]) * 1000 + Number((match[2] ?? "").padEnd(3, "0"));
  return n <= max * 1000 && n > 0 ? n : null;
}
export function backupWindow(dataGB: string, minutes: string, measuredMBps: string) {
  const mb = milli(dataGB, 1_000_000);
  const mins = /^\d{1,5}$/.test(minutes.trim()) ? Number(minutes) : 0;
  if (mb === null || mins < 1 || mins > 10080) return null;
  const kb = mb * 1000, seconds = mins * 60;
  const required = Math.ceil(kb / seconds) / 1000; // never round a positive requirement down
  const rate = milli(measuredMBps, 100_000);
  if (!rate) return { required, validRate: !measuredMBps.trim(), elapsed: null, fits: null };
  return { required, validRate: true, elapsed: Math.ceil(kb / rate), fits: kb <= rate * seconds };
}
