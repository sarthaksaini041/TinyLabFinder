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
