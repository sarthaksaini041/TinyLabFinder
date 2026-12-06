"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import type { ModelView } from "../lib/catalog";
import type { Price } from "../lib/finder";
import type { MarketplaceId } from "../lib/listings";
import { absoluteUrl } from "../lib/site";
import { editorialPairFor } from "../lib/editorial-pair";
import { track } from "./analytics/track";
import { CompareTable, differences } from "./CompareTable";
import { DropdownSelect } from "./DropdownSelect";
import { MarketSelector } from "./MarketSelector";
import { ListingLinks } from "./ListingLinks";
import { ShareLinks } from "./ShareLinks";
import { saveCompare } from "./useCompare";
import { useMarketPrices } from "./useMarketPrices";

const MAX = 3;

type PairLink = { a: string; b: string; slug: string; title: string };

export function ComparePicker({ items, editorialPairs, initialPrices, initialMarket }: {
  items: ModelView[];
  editorialPairs: PairLink[];
  initialPrices: Record<string, Price>;
  initialMarket: MarketplaceId;
}) {
  const params = useSearchParams();
  const { prices, marketplace, setMarketplace } = useMarketPrices({ prices: initialPrices, images: {}, market: initialMarket });
  const available = new Map(items.map((model) => [model.slug, model]));
  const requested = [...new Set((params.get("m") ?? "").split(",").map((slug) => slug.trim()).filter(Boolean))];
  const slugs = requested
    .filter((slug) => available.has(slug))
    .slice(0, MAX);
  const chosen = slugs.map((s) => available.get(s)!);
  const editorial = editorialPairFor(requested, editorialPairs);
  const pairs = chosen.flatMap((a, i) => chosen.slice(i + 1).map((b) => ({ a, b, notes: differences(a, b) })));
  const selectedSlugs = slugs.join(",");
  const fromUrl = params.has("m");
  useEffect(() => {
    if (fromUrl) saveCompare(selectedSlugs ? selectedSlugs.split(",") : []);
  }, [fromUrl, selectedSlugs]);
  const shareUrl = absoluteUrl(`/compare?m=${slugs.join(",")}`);

  useEffect(() => {
    if (chosen.length >= 2) track("compare_view", { count: chosen.length });
  }, [chosen.length]);

  const setSlugs = (next: string[]) => {
    window.history.replaceState(null, "", next.length ? `/compare?m=${next.join(",")}` : "/compare");
    saveCompare(next);
  };

  return (
    <div>
      {chosen.length > 0 && <p className="btn-row"><button className="btn" type="button" onClick={() => setSlugs([])}>Clear comparison</button></p>}
      <div className="two-col" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))" }}>
        {Array.from({ length: MAX }).map((_, i) => (
          <div className="field" key={i}>
            <label htmlFor={`cmp-${i}`}>Model {i + 1}</label>
            <DropdownSelect
              id={`cmp-${i}`}
              value={slugs[i] || ""}
              placeholder={i < 2 ? "Choose a model…" : "(optional)"}
              options={[
                { value: "", label: i < 2 ? "Choose a model…" : "(optional)" },
                ...items.map((m) => ({
                  value: m.slug,
                  label: m.name,
                  disabled: slugs.includes(m.slug) && slugs[i] !== m.slug,
                })),
              ]}
              onChange={(val) => {
                const next = [...slugs];
                if (val) next[i] = val;
                else next.splice(i, 1);
                setSlugs([...new Set(next.filter(Boolean))]);
              }}
            />
          </div>
        ))}
      </div>
      {chosen.length >= 2 ? (
        <>
          {editorial && <p className="small"><Link href={`/compare/${editorial.slug}`}>Read the buying guide: {editorial.title}</Link></p>}
          <div className="compare-summary panel">
            <h2>Biggest differences</h2>
            {pairs.map(({ a, b, notes }) => (
              <section key={`${a.slug}:${b.slug}`}>
                {pairs.length > 1 && <h3>{a.shortName} and {b.shortName}</h3>}
                <ul>{notes.slice(0, pairs.length > 1 ? 2 : 4).map((note) => <li key={note}>{note}</li>)}</ul>
              </section>
            ))}
            <ShareLinks url={shareUrl} title={chosen.map((model) => model.shortName).join(" vs ")} />
          </div>
          <MarketSelector value={marketplace} onChange={setMarketplace} />
          <CompareTable models={chosen} prices={prices} market={marketplace} remove={(slug) => {
            setSlugs(slugs.filter((value) => value !== slug));
            requestAnimationFrame(() => document.getElementById("cmp-0")?.focus());
          }} />
          <h2>Find current listings</h2>
          <ul className="compare-market-links">
            {chosen.map((model) => <li key={model.slug}><strong>{model.shortName}</strong><ListingLinks model={model} market={marketplace} placement="comparison" /></li>)}
          </ul>
        </>
      ) : (
        <div className="empty">
          <p><strong>Choose at least two models to compare.</strong></p>
          <p className="muted">Or use &quot;Add to compare&quot; on the finder.</p>
        </div>
      )}
    </div>
  );
}
