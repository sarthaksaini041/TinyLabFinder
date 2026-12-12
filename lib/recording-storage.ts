// Integer thousandths of decimal Mb/s. Each contributes 0.0108 GB per day.
function readRate(rate: string) {
  const r = /^(\d{1,5})(?:\.(\d{1,3}))?$/.exec(rate.trim().replace(/^\./, "0."));
  if (!r) return null;
  const milliMbps = Number(r[1]) * 1000 + Number((r[2] ?? "").padEnd(3, "0"));
  return milliMbps >= 1 && milliMbps <= 10_000_000 ? milliMbps : null;
}

function readDays(days: string) {
  const d = /^\d{1,4}$/.test(days.trim()) ? Number(days.trim()) : 0;
  return d >= 1 && d <= 3650 ? d : null;
}

export function recordingStorage(rate: string, days: string) {
  const milliMbps = readRate(rate);
  const d = readDays(days);
  if (milliMbps === null || d === null) return null;
  // All 0.0001 GB units below are exact safe integers, even at the maximum inputs.
  const dailyUnits = milliMbps * 108;
  const totalGB = dailyUnits * d / 10_000;
  return { dailyGB: dailyUnits / 10_000, totalGB, totalGiB: totalGB * (1e9 / 2 ** 30) };
}

function readSpace(capacityGB: string) {
  const c = /^(\d{1,7})(?:\.(\d{1,3}))?$/.exec(capacityGB.trim().replace(/^\./, "0."));
  if (!c) return null;
  const milliGB = Number(c[1]) * 1000 + Number((c[2] ?? "").padEnd(3, "0"));
  return milliGB <= 1_000_000_000 ? milliGB : null;
}

export function fullRecordingDays(rate: string, capacityGB: string) {
  const milliMbps = readRate(rate);
  const milliGB = readSpace(capacityGB);
  if (milliMbps === null || milliGB === null) return null;
  // Divide in the same integer units to keep exact cutoffs from rounding down an extra day.
  return Math.floor(milliGB * 10 / (milliMbps * 108));
}

// Decimal kb/s: one kb/s uses 108 ten-thousandths of a GB per day.
// Floor the total and each equal share without rounding up at a storage boundary.
export function recordingBitrateBudget(capacityGB: string, days: string, cameras: string) {
  const space = readSpace(capacityGB), d = readDays(days);
  const count = /^\d{1,3}$/.test(cameras.trim()) ? Number(cameras.trim()) : 0;
  if (space === null || d === null || !count) return null;
  const combined = Math.floor(space * 10 / (108 * d));
  return { combined, each: Math.floor(combined / count), count, days: d, zeroSpace: space === 0 };
}

// One kb/s for one hour is 450,000 bytes. Compare in 10,000-byte units
// to keep even the largest supported plan within safe integer precision.
export function recordingHeadroom(rate: string, days: string, capacityGB: string) {
  const kbps = readRate(rate), d = readDays(days), space = readSpace(capacityGB);
  if (kbps === null || d === null) return null;
  const hour = kbps * 45;
  const target = hour * (24 * d + 1);
  return {
    hourGB: hour / 100_000,
    targetGB: target / 100_000,
    balanceGB: space === null ? null : (space * 100 - target) / 100_000,
  };
}
