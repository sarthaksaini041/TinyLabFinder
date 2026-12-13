// NVMe SMART log bytes 48–63: unsigned, in thousands of 512-byte units, rounded up.
export function writtenRange(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  if (!/^(?:\d{1,39}|[1-9]\d{0,2}(?:,\d{3}){1,12})$/.test(value)) return "invalid";
  const count = BigInt(value.replaceAll(",", ""));
  if (count >= (1n << 128n)) return "invalid";
  if (!count) return "unreported";
  const upper = count * 512000n;
  const decimal = (places: number) => {
    const digits = upper.toString().padStart(places + 1, "0");
    return (digits.slice(0, -places) + "." + digits.slice(-places)).replace(/\.?0+$/, "");
  };
  return { lower: upper - 999n * 512n, upper, gb: decimal(9), tb: decimal(12) };
}

// Both snapshots are rounded up independently. An unchanged count can
// conceal up to 999 more 512-byte units without entering a new bucket.
export function additionalWrites(earlier: string, later: string, sameScope: boolean) {
  if (!sameScope) return "unconfirmed";
  const a = writtenRange(earlier), b = writtenRange(later);
  if (!a || !b) return "missing";
  if (a === "invalid" || b === "invalid") return "invalid";
  if (a === "unreported" || b === "unreported") return "unreported";
  if (b.upper < a.upper) return "decreased";
  const lower = b.lower > a.upper ? b.lower - a.upper : 0n;
  return { lower, upper: b.upper - a.lower };
}

// Compare bytes before display rounding. A rounded-up counter may only
// *appear* to reach a whole decimal TB threshold (1 TB = 1,953,125 counts).
export function compareTbw(range: { lower: bigint; upper: bigint }, input: string) {
  const value = input.trim();
  if (!value) return null;
  if (!/^[1-9]\d{0,8}$/.test(value)) return "invalid";
  const rating = BigInt(value) * 1_000_000_000_000n;
  const relation = range.upper < rating ? "below" : range.lower > rating ? "above" : "boundary";
  // Round the percentage interval outwards to avoid overstating precision.
  const format = (n: bigint) => n / 100n + "." + String(n % 100n).padStart(2, "0");
  return {
    relation,
    low: format(range.lower * 10_000n / rating),
    high: format((range.upper * 10_000n + rating - 1n) / rating),
  };
}
