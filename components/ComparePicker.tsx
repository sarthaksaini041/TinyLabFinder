"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { ModelView } from "../lib/catalog";
import { editorialPairFor } from "../lib/editorial-pair";
import { track } from "./analytics/track";
import { CompareTable } from "./CompareTable";
import { DropdownSelect } from "./DropdownSelect";

const MAX = 3;

type PairLink = { a: string; b: string; slug: string; title: string };

export function ComparePicker({ items, editorialPairs }: { items: ModelView[]; editorialPairs: PairLink[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const restoreFocus = useRef(false);
  const available = new Map(items.map((model) => [model.slug, model]));
  const requested = [...new Set((params.get("m") ?? "").split(",").map((slug) => slug.trim()).filter(Boolean))];
  const slugs = requested
    .filter((slug) => available.has(slug))
    .slice(0, MAX);
  const chosen = slugs.map((s) => available.get(s)!);
  const editorial = editorialPairFor(requested, editorialPairs);

  useEffect(() => {
    if (chosen.length >= 2) track("compare_view", { count: chosen.length });
  }, [chosen.length]);

  useLayoutEffect(() => {
    if (chosen.length > 0 || !restoreFocus.current) return;
    restoreFocus.current = false;
    // The route transition can finish after the user has tabbed elsewhere.
    if (document.activeElement === document.body) document.getElementById("cmp-0")?.focus();
  }, [chosen.length]);

  const setSlugs = (next: string[]) => {
    router.replace(next.length ? `/compare?m=${next.join(",")}` : "/compare", { scroll: false });
    try {
      localStorage.setItem("tlf-compare", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <div>
      {chosen.length > 0 && <p className="btn-row"><button className="btn" type="button" onClick={(event) => {
        restoreFocus.current = event.detail === 0;
        setSlugs([]);
      }}>Clear comparison</button></p>}
      {chosen.length < 2 && <p className="small muted" id="compare-picker-order">
        {chosen.length === 0 ? "Choose Model 1 first to enable Model 2." : "Choose Model 2 to compare the pair and enable the optional third model."}
      </p>}
      <div className="two-col" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))" }}>
        {Array.from({ length: MAX }).map((_, i) => (
          <div className="field" key={i}>
            <label htmlFor={`cmp-${i}`}>Model {i + 1}</label>
            <DropdownSelect
              id={`cmp-${i}`}
              value={slugs[i] || ""}
              disabled={i > slugs.length}
              ariaDescribedBy={i === slugs.length && chosen.length < 2 ? "compare-picker-order" : undefined}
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
          <CompareTable models={chosen} />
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
