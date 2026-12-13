export const memoryFields = {
  host: "Installed RAM (GiB, optional)",
  reserve: "Reserve for host, storage, overhead and headroom (MiB)",
  existing: "Other guests running at the same time (total MiB; 0 if none)",
  each: "RAM per new guest (MiB)",
  count: "Number of new guests",
};
type Field = keyof typeof memoryFields;
export const memoryKeys = Object.keys(memoryFields) as Field[];
export type Plan = Record<Field, string>;

export function planMemory(values: Plan) {
  const invalid = memoryKeys.filter(key => {
    const raw = values[key].trim();
    return raw !== "" && (!/^\d{1,7}$/.test(raw) || (key !== "existing" && Number(raw) === 0));
  });
  if (invalid.length) return { kind: "invalid", invalid } as const;
  if (memoryKeys.some(key => key !== "host" && !values[key].trim())) return { kind: "incomplete" } as const;
  const installed = Number(values.host) * 1024;
  const reserved = Number(values.reserve);
  const base = reserved + Number(values.existing);
  const each = Number(values.each);
  const required = base + each * Number(values.count);
  if (!values.host.trim()) {
    const example = [8, 16, 32, 64].find(gib => gib * 1024 >= required);
    return {
      kind: "size", required, minGiB: Math.ceil(required / 1024), example,
      belowMinimum: reserved * 1048576 < 2000000000,
    } as const;
  }
  return {
    kind: "ready", required, remaining: installed - required,
    capacity: Math.max(0, Math.floor((installed - base) / each)),
    // Proxmox states 2 GB, not 2 GiB. Compare bytes without silently changing units.
    belowMinimum: reserved * 1048576 < 2000000000,
  } as const;
}
