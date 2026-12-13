"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { driveCount, hasInternalSecondEthernet, type ModelView } from "../lib/catalog";
import { finderCpuIndex, finderWords, matchingFinderCpus } from "../lib/finder-cpus";
import { transcodeVerdict, VERDICT_TEXT } from "../lib/media";
import { track } from "./analytics/track";
import { ModelPhoto } from "./ModelPhoto";
import { DropdownSelect } from "./DropdownSelect";
import { useCompare } from "./useCompare";

type Sort = "newest" | "oldest" | "threads" | "drives";

const SORT_OPTIONS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "threads", label: "Most CPU threads" },
  { value: "drives", label: "Most drives together" },
];
interface Filters {
  brands: string[];
  drives?: "any" | "2" | "3";
  twoNvme: boolean;
  pcie: boolean;
  secondNic: boolean;
  ram64: boolean;
  media: "any" | "hevc10" | "av1";
  vendor: "any" | "Intel" | "AMD";
  sort: Sort;
}
const DEFAULTS: Filters = { brands: [], drives: "any", twoNvme: false, pcie: false, secondNic: false, ram64: false, media: "any", vendor: "any", sort: "newest" };

function fromQuery(q: URLSearchParams, knownBrands: readonly string[]): Filters {
  const drives = q.get("drives");
  const media = q.get("media");
  const vendor = q.get("cpu");
  const sort = q.get("sort");
  return {
    brands: [...new Set((q.get("brand") ?? "").split(",").map((brand) => brand.trim()))]
      .filter((brand) => knownBrands.includes(brand)),
    drives: drives === "2" || drives === "3" ? drives : "any",
    twoNvme: q.get("nvme") === "2",
    pcie: q.get("pcie") === "1",
    secondNic: q.get("nic2") === "1",
    ram64: q.get("ram") === "64",
    media: media === "hevc10" || media === "av1" ? media : "any",
    vendor: vendor === "Intel" || vendor === "AMD" ? vendor : "any",
    sort: sort === "oldest" || sort === "threads" || sort === "drives" ? sort : "newest",
  };
}
function toQuery(f: Filters): string {
  const q = new URLSearchParams();
  if (f.brands.length) q.set("brand", f.brands.join(","));
  if (f.drives && f.drives !== "any") q.set("drives", f.drives);
  if (f.twoNvme) q.set("nvme", "2");
  if (f.pcie) q.set("pcie", "1");
  if (f.secondNic) q.set("nic2", "1");
  if (f.ram64) q.set("ram", "64");
  if (f.media !== "any") q.set("media", f.media);
  if (f.vendor !== "any") q.set("cpu", f.vendor);
  if (f.sort !== "newest") q.set("sort", f.sort);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export function applyFilters(items: ModelView[], f: Filters, matchingThreads: ReadonlyMap<string, number> = new Map()): ModelView[] {
  const out = items.filter(
    (m) =>
      (!f.brands.length || f.brands.includes(m.brand)) &&
      (!f.drives || f.drives === "any" || driveCount(m, f.secondNic, f.pcie) >= Number(f.drives)) &&
      (!f.twoNvme || m.storage.m2Nvme >= 2) &&
      (!f.pcie || m.pcieSlot !== "none") &&
      (!f.secondNic || hasInternalSecondEthernet(m)) &&
      (!f.ram64 || m.ram.maxOfficialGB >= 64) &&
      (f.media === "any" || (f.media === "hevc10" ? m.hevc10 : m.av1)) &&
      (f.vendor === "any" || m.vendor === f.vendor),
  );
  const by: Record<Sort, (a: ModelView, b: ModelView) => number> = {
    newest: (a, b) => b.released - a.released || b.maxGen - a.maxGen,
    oldest: (a, b) => a.released - b.released,
    threads: (a, b) => (matchingThreads.get(b.slug) ?? b.maxThreads) - (matchingThreads.get(a.slug) ?? a.maxThreads),
    drives: (a, b) => driveCount(b, f.secondNic, f.pcie) - driveCount(a, f.secondNic, f.pcie) || b.storage.m2Nvme - a.storage.m2Nvme,
  };
  return out.sort(by[f.sort]);
}

type Price = { min: number; median: number; currency: string; n: number };
type Img = { imageUrl: string; listingUrl: string | null };

export function Finder({ items, initialPrices = {}, initialImages = {} }: { items: ModelView[]; initialPrices?: Record<string, Price>; initialImages?: Record<string, Img> }) {
  const [f, setF] = useState<Filters>(DEFAULTS);
  const [searchText, setSearchText] = useState("");
  const anyCpu = useRef<HTMLInputElement>(null);
  const resultsSort = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const firstCompared = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const compare = useCompare();
  const brands = useMemo(() => [...new Set(items.map((model) => model.brand))], [items]);
  const [prices, setPrices] = useState<Record<string, Price>>(initialPrices);
  const [images, setImages] = useState<Record<string, Img>>(initialImages);
  const priceLabels = useMemo(() => {
    const formatters = new Map<string, Intl.NumberFormat>();
    return Object.fromEntries(Object.entries(prices).map(([slug, price]) => {
      let formatter = formatters.get(price.currency);
      if (!formatter) {
        formatter = new Intl.NumberFormat("en", { style: "currency", currency: price.currency, maximumFractionDigits: 0 });
        formatters.set(price.currency, formatter);
      }
      return [slug, { from: formatter.format(price.min), median: formatter.format(price.median), count: price.n }];
    }));
  }, [prices]);
  useEffect(() => {
    if (Object.keys(initialPrices).length) return; // server already rendered fresh data
    fetch("/api/prices").then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (j?.prices) setPrices(j.prices);
      if (j?.images) setImages(j.images);
    }).catch(() => {});
  }, [initialPrices]);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setF(fromQuery(query, brands));
    // Keep a search typed into the server-rendered field before the scripts loaded.
    setSearchText((searchInput.current?.value || query.get("q") || "").slice(0, 80));
    setHydrated(true);
  }, [brands]);
  useEffect(() => {
    if (!hydrated) return;
    const { pathname, search, hash } = window.location;
    const params = new URLSearchParams(toQuery(f));
    if (searchText.trim()) params.set("q", searchText.trim());
    const query = params.size ? `?${params.toString()}` : "";
    if (query !== search) window.history.replaceState(null, "", `${pathname}${query}${hash}`);
  }, [f, hydrated, searchText]);

  const searchIndex = useMemo(() => items.map(model => ({ model, cpus: finderCpuIndex(model) })), [items]);
  const { results, cpuMatches } = useMemo(() => {
    const words = finderWords(searchText);
    const cpuMatches = new Map<string, ModelView["cpuList"]>();
    const matchingThreads = new Map<string, number>();
    const candidates = searchIndex.flatMap(({ model, cpus }) => {
      const match = matchingFinderCpus(cpus, words, f.media);
      if (!match.length) return [];
      cpuMatches.set(model.slug, match);
      if (f.sort === "threads") matchingThreads.set(model.slug, Math.max(...match.map(cpu => cpu.threads)));
      return [model];
    });
    return { results: applyFilters(candidates, f, matchingThreads), cpuMatches };
  }, [searchIndex, f, searchText]);
  const visibleSelection = compare.list.length ? results.find(model => compare.list.includes(model.slug)) : undefined;
  const hasSearch = searchText.trim().length > 0;
  const update = (patch: Partial<Filters>, name: string) => {
    setF((prev) => ({ ...prev, ...patch }));
    track("filter_change", { filter: name });
  };
  const clearFilters = (from: "panel" | "results") => {
    // Both reset buttons disappear when the last hardware filter is cleared.
    const next = from === "panel" ? anyCpu.current : resultsSort.current?.querySelector<HTMLButtonElement>("button");
    (next ?? searchInput.current)?.focus();
    update({ ...DEFAULTS, sort: f.sort }, "reset");
  };
  const driveContext = f.secondNic ? " with the second network port installed" : f.pcie ? " with a PCIe card installed" : "";
  const driveFilter = f.drives === "2" || f.drives === "3";
  const activeCount =
    f.brands.length + [driveFilter, f.twoNvme, f.pcie, f.secondNic, f.ram64, f.media !== "any", f.vendor !== "any"].filter(Boolean).length;
  const active = activeCount > 0;

  return (
    <div className="finder">
      <div className="finder-search">
        <label htmlFor="finder-search">Search by model or CPU</label>
        <div className="finder-search__controls">
          <input
            id="finder-search"
            ref={searchInput}
            type="search"
            maxLength={80}
            placeholder="Try M920q or i5-8500T"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          {hasSearch && <button className="btn finder-search__clear" aria-label="Clear search" type="button" onClick={() => {
            setSearchText("");
            searchInput.current?.focus();
          }}><span aria-hidden="true">×</span></button>}
        </div>
        <button type="button" className="btn filters-toggle" aria-expanded={open} aria-controls="filters-body" onClick={() => setOpen(!open)}>
          <span className="filters-toggle__label">
            {open ? "Hide filters" : "Filters"}
            {activeCount > 0 && <span className="filters-toggle__count" aria-label={`${activeCount} active`}>{activeCount}</span>}
          </span>
          <span className="filters-toggle__chev" aria-hidden="true" />
        </button>
      </div>
      <section className="filters panel" data-open={open} aria-label="Filters">
        <h3 className="filters__heading">Filters</h3>
        <div className="filters__body" id="filters-body">
          <fieldset>
            <legend>Brand</legend>
            {brands.map((b) => (
              <label key={b} className="check">
                <input
                  type="checkbox"
                  checked={f.brands.includes(b)}
                  onChange={(e) => update({ brands: e.target.checked ? [...f.brands, b] : f.brands.filter((x) => x !== b) }, "brand")}
                />
                {b}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Storage &amp; expansion</legend>
            <label id="drive-label" htmlFor="drive-select" className="small">Internal drives together</label>
            <DropdownSelect<"any" | "2" | "3">
              id="drive-select"
              ariaLabelledBy="drive-label drive-select"
              value={f.drives ?? "any"}
              options={[
                { value: "any", label: "Any number" },
                { value: "2", label: "2 or more" },
                { value: "3", label: "3 or more" },
              ] as const}
              onChange={(drives) => update({ drives }, "drives")}
              size="small"
            />
            <label className="check"><input type="checkbox" checked={f.twoNvme} onChange={(e) => update({ twoNvme: e.target.checked }, "nvme2")} />2+ M.2 NVMe slots</label>
            <label className="check"><input type="checkbox" checked={f.pcie} onChange={(e) => update({ pcie: e.target.checked }, "pcie")} />PCIe / riser expansion</label>
            {f.pcie && <p className="small muted">Drive counts assume a PCIe card is fitted. Check the specific card and riser before buying.</p>}
            <label className="check"><input type="checkbox" checked={f.secondNic} onChange={(e) => update({ secondNic: e.target.checked }, "nic2")} />Second NIC option (no USB)</label>
            <label className="check"><input type="checkbox" checked={f.ram64} onChange={(e) => update({ ram64: e.target.checked }, "ram64")} />64 GB RAM officially</label>
          </fieldset>
          <fieldset>
            <legend>Plex / Jellyfin transcoding</legend>
            {([["any", "Any"], ["hevc10", "4K HEVC 10-bit decode"], ["av1", "AV1 decode"]] as const).map(([v, l]) => (
              <label key={v} className="check">
                <input type="radio" name="media" checked={f.media === v} onChange={() => update({ media: v }, "media")} />
                {l}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>CPU</legend>
            {(["any", "Intel", "AMD"] as const).map((v) => (
              <label key={v} className="check">
                <input type="radio" name="cpu" ref={v === "any" ? anyCpu : undefined} checked={f.vendor === v} onChange={() => update({ vendor: v }, "cpu")} />
                {v === "any" ? "Any" : v}
              </label>
            ))}
          </fieldset>
          {active && (
            <button type="button" className="btn" onClick={() => clearFilters("panel")}>
              Clear filters
            </button>
          )}
        </div>
      </section>

      <section className="finder-results" aria-label="Results">
        <div className="results-bar">
          <p className="muted" role="status" aria-live="polite" style={{ margin: 0 }}>
            {results.length} of {items.length} models
          </p>
          <div className="sort-control" ref={resultsSort}>
            <span className="sort-label" id="sort-label">Sort</span>
            <DropdownSelect<Sort>
              id="sort-select"
              ariaLabelledBy="sort-label"
              value={f.sort}
              onChange={(next) => update({ sort: next }, "sort")}
              options={SORT_OPTIONS}
              size="small"
            />
          </div>
        </div>

        {driveFilter && (
          <p className="small muted">
            {f.drives}+ internal drives together{driveContext}.{" "}
            {f.pcie ? "On some ThinkCentre Tiny models the card replaces the SATA bay. " : f.secondNic && "A network card can take the place of a SATA bay. "}
            <Link href="/guides/mini-pc-nvme-ssd-upgrade#three-drive-configurations">Check shared bays and drive combinations</Link> before buying.
          </p>
        )}
        {results.length === 0 ? (
          <div className="empty">
            <p><strong>No matching models.</strong></p>
            <p className="muted">{hasSearch ? "Try a shorter model name or CPU number." : "Try removing a hardware filter."}</p>
            {active && <button type="button" className="btn" onClick={() => clearFilters("results")}>Clear filters</button>}
          </div>
        ) : (
          <>
          {!driveFilter && f.sort === "drives" && <p className="small muted">Sorted by internal drives that can fit together, accounting for known shared bays{driveContext}. Check the actual configuration, caddies and cables before buying.</p>}
          <ul className="cards finder-cards">
            {results.map((m) => {
              const inCompare = compare.list.includes(m.slug);
              const price = priceLabels[m.slug];
              const cpus = cpuMatches.get(m.slug)!;
              const scoped = cpus.length < m.cpuList.length;
              const verdict = scoped ? transcodeVerdict(cpus.reduce((best, cpu) => cpu.genNumber > best.genNumber ? cpu : best).igpuFamily) : m.verdict;
              return (
                <li key={m.slug} className="card card--photo">
                  <Link href={`/models/${m.slug}`} className="card__photo" tabIndex={-1} aria-hidden="true">
                    <ModelPhoto name={m.name} image={images[m.slug]?.imageUrl} />
                  </Link>
                  <div className="card__top">
                    <h3 className="card__title"><Link href={`/models/${m.slug}`}>{m.name}</Link></h3>
                    <span className="muted small">{m.released} · {m.chipset ?? m.family}</span>
                  </div>
                  <span className="verdict small"><span className={`dot dot--${verdict}`} aria-hidden="true" />{VERDICT_TEXT[verdict]}</span>
                  {price && (
                    <p className="card__price">
                      <strong>From {price.from}</strong>
                      <span className="muted small"> used on eBay · median {price.median} ({price.count} listings)</span>
                    </p>
                  )}
                  <dl className="kv">
                    <div><dt>{scoped ? "Matching CPUs" : "CPUs"}</dt><dd>{cpus.map((c) => c.name.replace(/^(Core|Ryzen \d PRO) /, "")).join(", ")}</dd></div>
                    {(driveFilter || f.sort === "drives") && <div><dt>{f.secondNic ? "Drives with second NIC" : f.pcie ? "Drives with card" : "Drives together"}</dt><dd>Up to {driveCount(m, f.secondNic, f.pcie)}</dd></div>}
                    <div><dt>NVMe / 2.5&quot;</dt><dd>{m.storage.m2Nvme} / {m.storage.sata25}</dd></div>
                    <div><dt>Max RAM</dt><dd>{m.ram.capacityDisagreement ? `${m.ram.maxOfficialGB}–${m.ram.capacityDisagreement.otherGB} GB (verify)` : `${m.ram.maxOfficialGB} GB official`}</dd></div>
                    <div><dt>Expansion</dt><dd>{m.pcieSlot === "none" ? (m.extraNicOption ? "Flex IO" : "None") : "PCIe"}</dd></div>
                  </dl>
                  <div className="btn-row card__actions">
                    <Link className="btn" href={`/models/${m.slug}`}>View specs</Link>
                    <button
                      type="button"
                      className="btn"
                      ref={visibleSelection === m ? firstCompared : undefined}
                      aria-pressed={inCompare}
                      disabled={!inCompare && compare.full}
                      onClick={() => {
                        compare.toggle(m.slug);
                        if (!inCompare) track("compare_add", { model: m.slug });
                      }}
                    >
                      {inCompare ? "✓ In compare" : "Add to compare"}
                    </button>
                    {m.confidence === "check" && <span className="badge badge--check" title="Some specs not yet verified against the official manual">Verify specs</span>}
                  </div>
                </li>
              );
            })}
          </ul></>
        )}

        {compare.list.length > 0 && (
          <div className="compare-tray" role="region" aria-label="Compare selection">
            <span>{compare.list.length} of {compare.max} selected</span>
            <span className="btn-row" style={{ margin: 0 }}>
              <button type="button" className="btn" onClick={(event) => {
                // Clearing removes the tray. Keep keyboard users in the results, even after filtering.
                if (event.detail === 0) (firstCompared.current ?? searchInput.current)?.focus();
                compare.clear();
              }}>Clear</button>
              <Link className="btn btn--primary" href={`/compare?m=${compare.list.join(",")}`}>Compare now</Link>
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
