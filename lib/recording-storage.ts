// Integer thousandths of decimal Mb/s. Each contributes 0.0108 GB per day.
function readRate(rate: string) {
  const r = /^(\d{1,5})(?:\.(\d{1,3}))?$/.exec(rate.trim());
  if (!r) return null;
  const milliMbps = Number(r[1]) * 1000 + Number((r[2] ?? "").padEnd(3, "0"));
  return milliMbps >= 1 && milliMbps <= 10_000_000 ? milliMbps : null;
}

export function recordingStorage(rate: string, days: string) {
  const milliMbps = readRate(rate);
  const d = /^\d{1,4}$/.test(days.trim()) ? Number(days.trim()) : 0;
  if (milliMbps === null || d < 1 || d > 3650) return null;
  // All 0.0001 GB units below are exact safe integers, even at the maximum inputs.
  const dailyUnits = milliMbps * 108;
  const totalGB = dailyUnits * d / 10_000;
  return { dailyGB: dailyUnits / 10_000, totalGB, totalGiB: totalGB * (1e9 / 2 ** 30) };
}

export function fullRecordingDays(rate: string, capacityGB: string) {
  const milliMbps = readRate(rate);
  const c = /^(\d{1,7})(?:\.(\d{1,3}))?$/.exec(capacityGB.trim());
  if (milliMbps === null || !c) return null;
  const milliGB = Number(c[1]) * 1000 + Number((c[2] ?? "").padEnd(3, "0"));
  if (milliGB > 1_000_000_000) return null;
  // Divide in the same integer units to keep exact cutoffs from rounding down an extra day.
  return Math.floor(milliGB * 10 / (milliMbps * 108));
}
