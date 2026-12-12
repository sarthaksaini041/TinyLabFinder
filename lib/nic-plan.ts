const speeds = [0.1, 1, 2.5, 5, 10];
function positive(s: string, max: number) {
  if (!/^(?:\d{1,6}(?:[.,]\d{1,3})?|[.,]\d{1,3})$/.test(s.trim())) return null;
  // "1,000" can mean one or one thousand. Never choose silently.
  if (/^[1-9]\d{0,2},\d{3}$/.test(s.trim())) return null;
  const n = Number(s.trim().replace(",", "."));
  return n > 0 && n <= max ? n : null;
}
export function planNic(gb: string, oldPort: number, newPort: number, path: number, disk: string) {
  const size = positive(gb, 100000);
  const storage = positive(disk, 100000);
  if (!size || (disk.trim() && !storage) || ![oldPort, newPort, path].every(x => speeds.includes(x))) return null;
  const rate = (port: number) => Math.min(port * 125, path * 125, storage ?? Infinity);
  const oldRate = rate(oldPort), newRate = rate(newPort);
  // Both inputs have at most three decimal places. Divide scaled integers so
  // exact whole seconds are not accidentally rounded up due to binary floats.
  const sizeMilliGb = Math.round(size * 1000);
  const secondsAt = (mbps: number) => (sizeMilliGb * 1000) / Math.round(mbps * 1000);
  return { oldRate, newRate, oldSeconds: secondsAt(oldRate), newSeconds: secondsAt(newRate), storageKnown: storage !== null };
}
export function duration(seconds: number) {
  if (seconds < 1) return "under 1 sec";
  const s = Math.ceil(seconds), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return [h && h + " hr", m && m + " min", (s % 60 || (!h && !m)) && s % 60 + " sec"].filter(Boolean).join(" ");
}

// Diagnose all tied constraints, not just the first minimum. The inverse
// calculation holds the external path and storage fixed across listed ports.
export function diagnoseNic(port: number, path: number, disk: string) {
  const storage = positive(disk, 100000);
  if ((disk.trim() && !storage) || !speeds.includes(port) || !speeds.includes(path)) return null;
  const limit = Math.min(port * 125, path * 125, storage ?? Infinity);
  const links = [
    ...(limit === port * 125 ? ["mini PC port"] : []),
    ...(limit === path * 125 ? ["switch or peer"] : []),
    ...(limit === storage ? ["slower drive"] : []),
  ];
  if (storage === null) return { links, ceiling: null, minimumPort: null };
  const ceiling = Math.min(path * 125, storage);
  return { links, ceiling, minimumPort: speeds.find(speed => speed * 125 >= ceiling)! };
}
