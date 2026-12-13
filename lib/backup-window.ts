// A thousandth of decimal GB is one MB. Compare integer kB before formatting.
function milli(value: string, max: number) {
  const raw = value.trim();
  if (/^\d+,\d{3}$/.test(raw)) return null; // could be a grouped integer
  const decimal = raw.replace(",", ".").replace(/^\./, "0.");
  const match = /^(\d{1,7})(?:\.(\d{1,3}))?$/.exec(decimal);
  if (!match) return null;
  const n = Number(match[1]) * 1000 + Number((match[2] ?? "").padEnd(3, "0"));
  return n <= max * 1000 && n > 0 ? n : null;
}
function windowMinutes(minutes: string) {
  const n = /^\d{1,5}$/.test(minutes.trim()) ? Number(minutes) : 0;
  return n >= 1 && n <= 10080 ? n : null;
}
export function backupInputErrors(data: string, minutes: string, rate: string) {
  return [
    !!data.trim() && milli(data, 1_000_000) === null,
    !!minutes.trim() && windowMinutes(minutes) === null,
    !!rate.trim() && milli(rate, 100_000) === null,
  ];
}
// Safe integer product even at 100000 MB/s for 10080 minutes.
// Floor to the largest whole MB the forward data field can express.
export function backupCapacityMB(minutes: string, measuredMBps: string) {
  const mins = windowMinutes(minutes);
  const rate = milli(measuredMBps, 100_000);
  return mins === null || rate === null ? null : Math.floor(rate * mins * 60 / 1000);
}

export function backupWindow(dataGB: string, minutes: string, measuredMBps: string) {
  const mb = milli(dataGB, 1_000_000);
  const mins = windowMinutes(minutes);
  if (mb === null || mins === null) return null;
  const kb = mb * 1000, seconds = mins * 60;
  const required = Math.ceil(kb / seconds) / 1000; // never round a positive requirement down
  const rate = milli(measuredMBps, 100_000);
  if (!rate) return { required, validRate: !measuredMBps.trim(), elapsed: null, fits: null };
  return { required, validRate: true, elapsed: Math.ceil(kb / rate), fits: kb <= rate * seconds };
}

// Model the whole outage, not the nightly changed-data transfer. Rates are
// integer decimal kB/s, so an exact threshold is never rounded up a second.
export function recoveryDrill(size: string, measuredRate: string, overhead: string, objective: string) {
  const mb = milli(size, 1_000_000);
  const rate = milli(measuredRate, 100_000);
  const extra = /^\d{1,5}$/.test(overhead.trim()) ? Number(overhead.trim()) : -1;
  const target = windowMinutes(objective);
  const invalid = [!!size.trim() && mb === null, !!measuredRate.trim() && rate === null,
    !!overhead.trim() && (extra < 0 || extra > 10080), !!objective.trim() && target === null];
  if (mb === null || invalid.some(Boolean) || extra < 0 || target === null)
    return { kind: "incomplete", invalid } as const;
  // Round required throughput up; there is no possible positive transfer
  // when non-copy steps consume the entire downtime objective.
  const required = target > extra ? Math.ceil(mb * 1000 / ((target - extra) * 60)) / 1000 : null;
  if (rate === null) return { kind: "size", invalid, required, transferMinutes: Math.max(0, target - extra) } as const;
  const restoreSeconds = Math.ceil(mb * 1000 / rate);
  const totalSeconds = restoreSeconds + extra * 60;
  const spareSeconds = target * 60 - totalSeconds;
  // spareSeconds floors the true margin. When there's a remainder, the
  // actual margin is strictly between spareSeconds and spareSeconds + 1.
  const fractional = (mb * 1000) % rate !== 0;
  return { kind: "ready", invalid, restoreSeconds, totalSeconds, spareSeconds, fractional, required } as const;
}
