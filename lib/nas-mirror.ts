const TIB = 2 ** 40;
const TB = 10 ** 12;

function terabytes(value: string, allowZero = false): number | null {
  if (!/^(?:\d{1,3}(?:\.\d{1,3})?|\.\d{1,3})$/.test(value.trim())) return null;
  const n = Number(value);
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

/** Integer decimal GB avoids floating-point rounding at exact boundaries. */
export function minimumMirrorGB(data: string, reserve: string): number | null {
  const tb = terabytes(data);
  if (tb === null || !/^(?:0|[1-9]\d?)$/.test(reserve)) return null;
  return Math.ceil(Math.round(tb * 1000) * 100 / (100 - Number(reserve)));
}
