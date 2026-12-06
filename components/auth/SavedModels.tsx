"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { Price } from "../../lib/finder";
import { MARKETPLACES, type MarketplaceId } from "../../lib/listings";
import { MarketSelector } from "../MarketSelector";
import { InlinePriceAlert } from "../InlinePriceAlert";
import { useMarketPrices } from "../useMarketPrices";
import type { AlertView } from "./AccountActions";
import { comparisonHref, PCIE_SHORTLIST_MAX as LIMIT, toggleShortlist } from "../../lib/shortlist";

export function SavedModels({ models, initialPrices, initialMarket, alerts }: {
  models: { slug: string; name: string }[];
  initialPrices: Record<string, Price>;
  initialMarket: MarketplaceId;
  alerts: AlertView[];
}) {
  const id = useId();
  const { prices, marketplace, setMarketplace } = useMarketPrices({ prices: initialPrices, images: {}, market: initialMarket });
  const [selected, setSelected] = useState<string[]>([]);
  const current = selected.filter((slug) => models.some((model) => model.slug === slug));
  const compare = models.length > 1;
  const href = comparisonHref(current);

  const rows = <ul className="watchlist">
    {models.map(({ slug, name }) => {
      const price = prices[slug];
      const modelAlerts = alerts.filter((alert) => alert.modelSlug === slug);
      return (
      <li className="panel" key={slug}>
        {compare && (
          <label className="check" style={{ display: "inline-flex", marginInlineEnd: 8 }}>
            <input type="checkbox" aria-label={`Select ${name} to compare`}
              checked={current.includes(slug)} disabled={!current.includes(slug) && current.length >= LIMIT}
              onChange={() => setSelected(toggleShortlist(current, slug))} />
          </label>
        )}
        <Link href={`/models/${slug}`}>{name}</Link>
        <p className="small muted">{price
          ? `From ${new Intl.NumberFormat("en", { style: "currency", currency: price.currency }).format(price.min)} on ${MARKETPLACES[marketplace].label}`
          : "No recent asking price"}</p>
        {modelAlerts.map((alert) => <p key={alert.id} className="small muted">Alert at or below {new Intl.NumberFormat("en", {
          style: "currency", currency: alert.currency,
        }).format(alert.maxPrice)} on {alert.market}</p>)}
        <InlinePriceAlert key={marketplace} modelSlug={slug} modelName={name} marketplace={marketplace} account />
      </li>
      );
    })}
  </ul>;

  return (
    <>
      <MarketSelector value={marketplace} onChange={setMarketplace} />
      {compare ? (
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
      ) : rows}
    </>
  );
}
