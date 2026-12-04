"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { comparisonHref, PCIE_SHORTLIST_MAX as LIMIT, toggleShortlist } from "../../lib/shortlist";

export function SavedModels({ models }: { models: { slug: string; name: string }[] }) {
  const id = useId();
  const [selected, setSelected] = useState<string[]>([]);
  const current = selected.filter((slug) => models.some((model) => model.slug === slug));
  const compare = models.length > 1;
  const href = comparisonHref(current);

  const rows = <ul>
    {models.map(({ slug, name }) => (
      <li key={slug}>
        {compare && (
          <label className="check" style={{ display: "inline-flex", marginInlineEnd: 8 }}>
            <input type="checkbox" aria-label={`Select ${name} to compare`}
              checked={current.includes(slug)} disabled={!current.includes(slug) && current.length >= LIMIT}
              onChange={() => setSelected(toggleShortlist(current, slug))} />
          </label>
        )}
        <Link href={`/models/${slug}`}>{name}</Link>
        {" · "}
        <Link href={`/alerts?model=${slug}`} aria-label={`Set price alert for ${name}`}>set price alert</Link>
      </li>
    ))}
  </ul>;

  return compare ? (
    <fieldset aria-describedby={id}>
      <legend>Choose two or three saved models to compare</legend>
      {rows}
      <p className="btn-row">
        {href ? <Link className="btn btn--primary" href={href}>Compare selected models</Link>
          : <button type="button" className="btn btn--primary" disabled>Compare selected models</button>}
        <span className="small muted" role="status" id={id}>
          {current.length} of {LIMIT} selected{current.length === LIMIT ? " · Remove one to choose another" : ""}
        </span>
      </p>
    </fieldset>
  ) : rows;
}
