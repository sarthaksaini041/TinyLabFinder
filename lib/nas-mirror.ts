const TIB = 2 ** 40;
const TB = 10 ** 12;

function terabytes(value: string, allowZero = false): number | null {
  // A comma followed by three digits after an integer could be grouping.
  const raw = value.trim();
  if (/^\d+,\d{3}$/.test(raw)) return null;
  const decimal = raw.replace(",", ".");
  if (!/^(?:\d{1,3}(?:\.\d{1,3})?|\.\d{1,3})$/.test(decimal)) return null;
  const n = Number(decimal);
  return (n > 0 || (allowZero && n === 0)) && n <= 100 ? n : null;
}

/** Two dedicated data drives. Excludes metadata, snapshots, reserved space and boot. */
export function estimateMirror(first: string, second: string, target: string) {
  const a = terabytes(first);
  const b = terabytes(second);
  const needed = target.trim() ? terabytes(target, true) : null;
  if (a === null || b === null || (target.trim() && needed === null)) return null;
  const tb = Math.min(a, b);
  const marginTB = needed === null ? null : Math.round((tb - needed) * 1000) / 1000;
  return { tb, tib: tb * TB / TIB, unusedTB: Math.round(Math.abs(a - b) * 1000) / 1000, marginTB };
}

/** Exact thousandths of TB or TiB. Round only the final per-drive GB up. */
export function minimumMirrorGB(data: string, reserve: string, unit: "TB" | "TiB" = "TB"): number | null {
  const size = terabytes(data);
  if (size === null || !/^(?:0|[1-9]\d?)$/.test(reserve)) return null;
  const numerator = BigInt(Math.round(size * 1000)) * BigInt(unit === "TiB" ? TIB : TB) * 100n;
  const denominator = 1000n * 1000000000n * BigInt(100 - Number(reserve));
  return Number((numerator + denominator - 1n) / denominator);
}

/** Drive-label ceilings only, not current pool size or a compatibility check. */
export function mirrorUpgrade(first: string, second: string, replacement: string) {
  const a = terabytes(first), b = terabytes(second), next = terabytes(replacement);
  if (a === null || b === null || next === null) return null;
  const current = Math.min(a, b);
  if (next <= current) return "no-growth";
  const afterOne = Math.min(Math.max(a, b), next);
  return { current, afterOne, afterBoth: next, gainAfterOne: Math.round((afterOne - current) * 1000) / 1000 };
}
