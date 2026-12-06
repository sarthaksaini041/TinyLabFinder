import type { ModelView } from "./catalog";

export interface FinderModel {
  slug: string;
  name: string;
  brand: ModelView["brand"];
  vendor: ModelView["vendor"];
  released: number;
  subtitle: string;
  searchText: string;
  maxGen: number;
  maxThreads: number;
  nvme: number;
  sata: number;
  totalDrives: number;
  pcie: boolean;
  secondNic: boolean;
  ram64: boolean;
  ramLabel: string;
  expansion: string;
  verdict: string;
  confidence: ModelView["confidence"];
  hevc10: boolean;
  av1: boolean;
}

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "threads", label: "Most CPU threads" },
  { value: "drives", label: "Most drive bays" },
  { value: "price", label: "Lowest asking price" },
  { value: "value", label: "Most threads per price" },
] as const;

export type Sort = (typeof SORT_OPTIONS)[number]["value"];
export type Workload = "proxmox" | "plex" | "home-assistant" | "router" | "nas";
export const WORKLOAD_LABELS: Record<Workload, string> = { proxmox: "Proxmox", plex: "Plex & Jellyfin", "home-assistant": "Home Assistant", router: "Router / firewall", nas: "NAS" };
export type Price = { min: number; median: number; currency: string; n: number; at: string };

export interface Filters {
  brands: string[];
  twoNvme: boolean;
  pcie: boolean;
  secondNic: boolean;
  ram64: boolean;
  media: "any" | "hevc10" | "av1";
  vendor: "any" | "Intel" | "AMD";
  sort: Sort;
  min: string;
  max: string;
  workload: Workload | "";
}
export const DEFAULTS: Filters = {
  brands: [], twoNvme: false, pcie: false, secondNic: false, ram64: false, media: "any", vendor: "any",
  sort: "newest", min: "", max: "", workload: "",
};

function budget(raw: string | null) {
  return raw && /^\d{1,7}(\.\d{1,2})?$/.test(raw) ? raw : "";
}

export function fromQuery(q: URLSearchParams, knownBrands: readonly string[]): Filters {
  const media = q.get("media");
  const vendor = q.get("cpu");
  const sort = SORT_OPTIONS.find((option) => option.value === q.get("sort"))?.value ?? "newest";
  const workload = q.get("use");
  return {
    brands: [...new Set((q.get("brand") ?? "").split(",").map((brand) => brand.trim()))]
      .filter((brand) => knownBrands.includes(brand)),
    twoNvme: q.get("nvme") === "2",
    pcie: q.get("pcie") === "1",
    secondNic: q.get("nic2") === "1",
    ram64: q.get("ram") === "64",
    media: media === "hevc10" || media === "av1" ? media : "any",
    vendor: vendor === "Intel" || vendor === "AMD" ? vendor : "any",
    sort,
    min: budget(q.get("min")),
    max: budget(q.get("max")),
    workload: workload && Object.hasOwn(WORKLOAD_LABELS, workload) ? workload as Workload : "",
  };
}

export function toQuery(f: Filters): URLSearchParams {
  const q = new URLSearchParams();
  if (f.brands.length) q.set("brand", f.brands.join(","));
  if (f.twoNvme) q.set("nvme", "2");
  if (f.pcie) q.set("pcie", "1");
  if (f.secondNic) q.set("nic2", "1");
  if (f.ram64) q.set("ram", "64");
  if (f.media !== "any") q.set("media", f.media);
  if (f.vendor !== "any") q.set("cpu", f.vendor);
  if (f.sort !== "newest") q.set("sort", f.sort);
  if (budget(f.min)) q.set("min", f.min);
  if (budget(f.max)) q.set("max", f.max);
  if (f.workload) q.set("use", f.workload);
  return q;
}

export function applyFilters(items: FinderModel[], f: Filters, prices: Record<string, Price>, workloadSlugs?: ReadonlySet<string>): FinderModel[] {
  const price = (m: FinderModel) => prices[m.slug]?.min ?? Infinity;
  const score = (m: FinderModel) => m.maxThreads / (prices[m.slug]?.median ?? Infinity);
  const min = budget(f.min);
  const max = budget(f.max);
  const out = items.filter(
    (m) =>
      (!workloadSlugs || workloadSlugs.has(m.slug)) &&
      (!f.brands.length || f.brands.includes(m.brand)) &&
      (!f.twoNvme || m.nvme >= 2) &&
      (!f.pcie || m.pcie) &&
      (!f.secondNic || m.secondNic) &&
      (!f.ram64 || m.ram64) &&
      (f.media === "any" || (f.media === "hevc10" ? m.hevc10 : m.av1)) &&
      (f.vendor === "any" || m.vendor === f.vendor) &&
      ((!min && !max) || (Object.hasOwn(prices, m.slug) && (!min || price(m) >= Number(min)) && (!max || price(m) <= Number(max)))),
  );
  const newest = (a: FinderModel, b: FinderModel) => b.released - a.released || b.maxGen - a.maxGen;
  const by: Record<Sort, (a: FinderModel, b: FinderModel) => number> = {
    newest,
    oldest: (a, b) => a.released - b.released,
    threads: (a, b) => b.maxThreads - a.maxThreads,
    drives: (a, b) => b.totalDrives - a.totalDrives || b.nvme - a.nvme,
    price: (a, b) => price(a) - price(b) || newest(a, b),
    value: (a, b) => score(b) - score(a) || newest(a, b),
  };
  return out.sort(by[f.sort]);
}
