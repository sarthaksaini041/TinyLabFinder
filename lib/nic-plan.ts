const speeds = [0.1, 1, 2.5, 5, 10];
function positive(s: string, max: number) {
  if (!/^\d{1,6}(?:[.,]\d{1,3})?$/.test(s.trim())) return null;
  const n = Number(s.trim().replace(",", "."));
  return n > 0 && n <= max ? n : null;
}
export function planNic(gb: string, oldPort: number, newPort: number, path: number, disk: string) {
  const size = positive(gb, 100000);
  const storage = positive(disk, 100000);
  if (!size || (disk.trim() && !storage) || ![oldPort, newPort, path].every(x => speeds.includes(x))) return null;
  const rate = (port: number) => Math.min(port * 125, path * 125, storage ?? Infinity);
  const oldRate = rate(oldPort), newRate = rate(newPort);
  return { oldRate, newRate, oldSeconds: size * 1000 / oldRate, newSeconds: size * 1000 / newRate, storageKnown: storage !== null };
}
export function duration(seconds: number) {
  if (seconds < 1) return "under 1 sec";
  const s = Math.ceil(seconds), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return [h && h + " hr", m && m + " min", (s % 60 || (!h && !m)) && s % 60 + " sec"].filter(Boolean).join(" ");
}
