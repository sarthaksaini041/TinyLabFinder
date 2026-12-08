"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { applyFilters, DEFAULTS, fromQuery, SORT_OPTIONS, toQuery, WORKLOAD_LABELS, type Filters, type FinderModel, type Price, type Sort, type Workload } from "../lib/finder";
import { marketMoney } from "../lib/prices/format";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { track } from "./analytics/track";
import { DropdownSelect } from "./DropdownSelect";
import { FinderCard } from "./FinderCard";
import { MarketSelector } from "./MarketSelector";
import { useCompare } from "./useCompare";
import { useMarketPrices, type ListingImage } from "./useMarketPrices";

const WORKLOAD_GUIDES: Record<Workload, { href: string; explanation: string }> = {
  proxmox: { href: "/best/best-mini-pc-for-proxmox", explanation: "Models with room for two drives, at least 32 GB of official RAM and headroom for a Proxmox node." },
  plex: { href: "/best/best-mini-pc-for-plex-4k", explanation: "Intel mini PCs that can hardware-decode 10-bit HEVC in a qualifying configuration." },
  "home-assistant": { href: "/guides/home-assistant-mini-pc", explanation: "Three common models from our Home Assistant buying guide." },
  router: { href: "/best/mini-pcs-for-opnsense-router", explanation: "Models with a documented or owner-reported internal second Ethernet option." },
  nas: { href: "/best/mini-pcs-with-two-nvme-slots", explanation: "Models with two M.2 NVMe slots for a small SSD NAS." },
};

const CHECKS = [
  ["twoNvme", "2+ M.2 NVMe slots"],
  ["pcie", "PCIe / riser expansion"],
  ["secondNic", "Second NIC option (no USB)"],
  ["ram64", "64 GB RAM officially"],
] as const;

const INITIAL_RESULT_COUNT = 12;

function FilterFields({ filters: f, brands, update, money, bounds, marketName }: {
  filters: Filters;
  brands: string[];
  update: (patch: Partial<Filters>, name: string) => void;
  money: string;
  marketName: string;
  bounds: { low: number; high: number } | null;
}) {
  const id = useId();
  return (
    <>
      <fieldset>
        <legend>Budget ({money})</legend>
        <div className="budget-inputs">
          {(["min", "max"] as const).map((side) => (
            <label key={side}>{side === "min" ? "Minimum" : "Maximum"}
              <input aria-label={side === "min" ? "Minimum price" : "Maximum price"} type="number" min="0" max="9999999" step=".01" inputMode="decimal"
                disabled={!bounds && !f[side]} value={f[side]} onChange={(e) => update({ [side]: e.target.value }, side)} />
            </label>
          ))}
        </div>
        {bounds && bounds.low < bounds.high && <div className="budget-sliders">
          <label>Minimum slider
            <input type="range" min={bounds.low} max={bounds.high} step=".01" value={f.min || bounds.low}
              onChange={(event) => update({ min: event.target.value }, "min")} />
          </label>
          <label>Maximum slider
            <input type="range" min={bounds.low} max={bounds.high} step=".01" value={f.max || bounds.high}
              onChange={(event) => update({ max: event.target.value }, "max")} />
          </label>
        </div>}
        <p className="small muted">{bounds ? `Uses the lowest recent asking price on ${marketName}.` : "Budget filtering needs recent eBay prices."}</p>
        {f.min && f.max && Number(f.min) > Number(f.max) && <p className="field-error" role="alert">Minimum must be at or below maximum.</p>}
      </fieldset>
      <fieldset>
        <legend>Brand</legend>
        {brands.map((brand) => (
          <label key={brand} className="check">
            <input type="checkbox" checked={f.brands.includes(brand)}
              onChange={(e) => update({ brands: e.target.checked ? [...f.brands, brand] : f.brands.filter((x) => x !== brand) }, "brand")} />
            {brand}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Storage &amp; expansion</legend>
        {CHECKS.map(([key, label]) => <label key={key} className="check"><input type="checkbox" checked={f[key]} onChange={(e) => update({ [key]: e.target.checked }, key)} />{label}</label>)}
      </fieldset>
      <fieldset>
        <legend>Plex / Jellyfin transcoding</legend>
        {([["any", "Any"], ["hevc10", "4K HEVC 10-bit decode"], ["av1", "AV1 decode"]] as const).map(([value, label]) => (
          <label key={value} className="check"><input type="radio" name={`${id}-media`} checked={f.media === value} onChange={() => update({ media: value }, "media")} />{label}</label>
        ))}
      </fieldset>
      <fieldset>
        <legend>CPU</legend>
        {(["any", "Intel", "AMD"] as const).map((value) => (
          <label key={value} className="check"><input type="radio" name={`${id}-cpu`} checked={f.vendor === value} onChange={() => update({ vendor: value }, "cpu")} />{value === "any" ? "Any" : value}</label>
        ))}
      </fieldset>
    </>
  );
}

export function Finder({ items, initialPrices, initialImages, initialMarket, workloads }: {
  items: FinderModel[];
  initialPrices: Record<string, Price>;
  initialImages: Record<string, ListingImage>;
  initialMarket: MarketplaceId;
  workloads: Record<Workload, string[]>;
}) {
  const [f, setF] = useState<Filters>(DEFAULTS);
  const [searchText, setSearchText] = useState("");
  const deferredSearch = useDeferredValue(searchText);
  const searchInput = useRef<HTMLInputElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const cards = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const compare = useCompare();
  const brands = useMemo(() => [...new Set(items.map((model) => model.brand))], [items]);
  const { prices, images, marketplace, setMarketplace } = useMarketPrices({ prices: initialPrices, images: initialImages, market: initialMarket });
  const bounds = useMemo(() => {
    const values = Object.values(prices).map(({ min }) => min);
    return values.length ? { low: Math.min(...values), high: Math.max(...values) } : null;
  }, [prices]);
  const hasPrices = bounds !== null;

  useEffect(() => {
    const sync = () => {
      const query = new URLSearchParams(window.location.search);
      setF(fromQuery(query, brands));
      setSearchText((query.get("q") ?? "").slice(0, 80));
      setHydrated(true);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [brands]);
  useEffect(() => {
    if (!hydrated) return;
    const { pathname, search, hash } = window.location;
    const params = toQuery(f);
    if (searchText.trim()) params.set("q", searchText.trim());
    const query = params.size ? `?${params.toString()}` : "";
    if (query !== search) window.history.replaceState(null, "", `${pathname}${query}${hash}`);
  }, [f, hydrated, searchText]);
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 900px)");
    const close = () => { if (wide.matches) sheet.current?.close(); };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, [open]);
  useEffect(() => {
    if (showAll) cards.current?.children.item(INITIAL_RESULT_COUNT)?.querySelector<HTMLAnchorElement>(".card__title a")?.focus();
  }, [showAll]);

  const workloadSlugs = useMemo(() => f.workload ? new Set(workloads[f.workload]) : undefined, [f.workload, workloads]);
  const results = useMemo(() => {
    const words = deferredSearch.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches = words.length
      ? items.filter(({ searchText }) => words.every((word) => searchText.includes(word)))
      : items;
    return applyFilters(matches, f, prices, workloadSlugs);
  }, [items, f, prices, deferredSearch, workloadSlugs]);
  const visibleResults = showAll ? results : results.slice(0, INITIAL_RESULT_COUNT);
  const hiddenCount = results.length - visibleResults.length;
  const update = (patch: Partial<Filters>, name: string) => {
    setF((prev) => ({ ...prev, ...patch }));
    track("filter_change", { filter: name });
  };

  const currency = MARKETPLACES[marketplace].currency;
  const money = (value: string) => marketMoney(Number(value), marketplace);
  const chips: { label: string; remove: () => void }[] = [
    ...f.brands.map((brand) => ({ label: brand, remove: () => update({ brands: f.brands.filter((x) => x !== brand) }, "brand") })),
    ...CHECKS.filter(([key]) => f[key]).map(([key, label]) => ({ label, remove: () => update({ [key]: false }, key) })),
    ...(f.media === "any" ? [] : [{ label: f.media === "av1" ? "AV1 decode" : "4K HEVC 10-bit decode", remove: () => update({ media: "any" }, "media") }]),
    ...(f.vendor === "any" ? [] : [{ label: f.vendor, remove: () => update({ vendor: "any" }, "cpu") }]),
    ...(f.min ? [{ label: `Min ${money(f.min)}`, remove: () => update({ min: "" }, "min") }] : []),
    ...(f.max ? [{ label: `Max ${money(f.max)}`, remove: () => update({ max: "" }, "max") }] : []),
    ...(f.workload ? [{ label: WORKLOAD_LABELS[f.workload], remove: () => update({ workload: "" }, "workload") }] : []),
  ];
  const reset = () => update({ ...DEFAULTS, sort: f.sort }, "reset");
  const fields = <FilterFields filters={f} brands={brands} update={update} money={currency} marketName={MARKETPLACES[marketplace].label} bounds={bounds} />;
  const hasSearch = Boolean(searchText.trim());

  return (
    <div className="finder">
      <div className="finder-search">
        <label htmlFor="finder-search">Search by model or CPU</label>
        <div className="finder-search__controls">
          <input id="finder-search" ref={searchInput} type="search" maxLength={80} placeholder="Try M920q or i5-8500T"
            value={searchText} onChange={(event) => setSearchText(event.target.value)} />
          {hasSearch && <button className="btn finder-search__clear" aria-label="Clear search" type="button" onClick={() => {
            setSearchText("");
            searchInput.current?.focus();
          }}><span aria-hidden="true">×</span></button>}
        </div>
        <button type="button" className="btn filters-toggle" aria-expanded={open} aria-controls="finder-filter-sheet" onClick={() => {
          sheet.current?.showModal();
          setOpen(true);
        }}>
          <span className="filters-toggle__label">
            Filters{chips.length > 0 && <span className="filters-toggle__count" aria-label={`${chips.length} active`}>{chips.length}</span>}
          </span>
          <span className="filters-toggle__chev" aria-hidden="true" />
        </button>
      </div>
      <section className="filters panel finder-sidebar" aria-label="Filters">
        <h3 className="filters__heading">Filters</h3>
        {fields}
        {chips.length > 0 && <button type="button" className="btn" onClick={reset}>Clear filters</button>}
      </section>
      <dialog id="finder-filter-sheet" ref={sheet} className="filter-sheet" aria-labelledby="finder-sheet-title" onClose={() => setOpen(false)}>
        <div className="filter-sheet__content">
          <div className="dialog-heading">
            <h2 id="finder-sheet-title">Filters</h2>
            <button type="button" className="btn" aria-label="Close filters" onClick={() => sheet.current?.close()}>×</button>
          </div>
          <div className="filters">{open && fields}</div>
          <div className="filter-sheet__actions">
            <button type="button" className="btn" onClick={reset} disabled={!chips.length}>Clear filters</button>
            <button type="button" className="btn btn--primary" onClick={() => sheet.current?.close()}>Show {results.length} {results.length === 1 ? "model" : "models"}</button>
          </div>
        </div>
      </dialog>

      <section className="finder-results" aria-label="Results">
        <div className="finder-quick" aria-label="Workload quick picks">
          {(Object.entries(WORKLOAD_LABELS) as [Workload, string][]).map(([value, label]) =>
            <button key={value} type="button" className="btn" aria-pressed={f.workload === value} onClick={() => update({ workload: f.workload === value ? "" : value }, "workload")}>{label}</button>)}
          <Link href="/which-mini-pc" className="btn" prefetch={false}>Take the quiz</Link>
        </div>
        {f.workload && <p className="finder-workload-note small muted">{WORKLOAD_GUIDES[f.workload].explanation} <Link href={WORKLOAD_GUIDES[f.workload].href}>See criteria and buying tips</Link></p>}
        {chips.length > 0 && (
          <ul className="finder-chips" aria-label="Active filters">
            {chips.map(({ label, remove }) => <li key={label}><button type="button" aria-label={`Remove ${label} filter`} className="btn" onClick={(event) => {
              const group = event.currentTarget.closest("ul");
              const nearby = event.currentTarget.parentElement?.nextElementSibling ?? event.currentTarget.parentElement?.previousElementSibling;
              remove();
              const next = nearby?.querySelector("button");
              if (next && group?.contains(next)) next.focus();
              else searchInput.current?.focus();
            }}>{label}<span aria-hidden="true">×</span></button></li>)}
          </ul>
        )}
        <div className="results-bar">
          <p className="muted results-count" role="status" aria-live="polite">{results.length} of {items.length} models</p>
          <MarketSelector value={marketplace} onChange={(next) => {
            setMarketplace(next);
            if (next !== marketplace && (f.min || f.max)) update({ min: "", max: "" }, "market");
          }} />
          <div className="sort-control">
            <span className="sort-label" id="sort-label">Sort</span>
            <DropdownSelect<Sort> id="sort-select" ariaLabelledBy="sort-label" value={f.sort}
              onChange={(next) => update({ sort: next }, "sort")}
              options={SORT_OPTIONS.map((option) => ({ ...option, disabled: !hasPrices && (option.value === "price" || option.value === "value") }))}
              size="small" />
          </div>
        </div>
        {(f.sort === "price" || f.sort === "value") && <p className="small muted">
          {f.sort === "value" ? "Value uses the chassis’s maximum CPU threads divided by its median asking price. Check the CPU in the listing." : "Sorted by the lowest recent asking price."} Models without a recent price appear last.
        </p>}
        {results.length === 0 ? (
          <div className="empty">
            <p><strong>No matching models.</strong></p>
            <p className="muted">{hasSearch ? "Try a shorter model name or CPU number." : "Try removing a filter."}</p>
            {chips.length > 0 && <button type="button" className="btn" onClick={reset}>Clear filters</button>}
          </div>
        ) : (
          <>
            <ul id="finder-models" className="cards finder-cards" ref={cards}>
              {visibleResults.map((model) => {
                const selected = compare.list.includes(model.slug);
                return <FinderCard key={model.slug} model={model} price={prices[model.slug]} image={images[model.slug]} marketplace={marketplace}
                  selected={selected} compareDisabled={!selected && compare.full} />;
              })}
            </ul>
            {hiddenCount > 0 && <div className="btn-row">
              <button type="button" className="btn" aria-controls="finder-models" onClick={() => setShowAll(true)}>
                Show {hiddenCount} more {hiddenCount === 1 ? "model" : "models"}
              </button>
            </div>}
          </>
        )}
        {compare.list.length > 0 && (
          <div className="compare-tray" role="region" aria-label="Compare selection">
            <span>{compare.list.length} of {compare.max} selected</span>
            <span className="btn-row">
              <button type="button" className="btn" onClick={compare.clear}>Clear</button>
              <Link className="btn btn--primary" href={`/compare?m=${compare.list.join(",")}`}>Compare now</Link>
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
