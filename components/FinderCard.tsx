"use client";

import Link from "next/link";
import { memo } from "react";
import type { FinderModel, Price } from "../lib/finder";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { marketDate, marketMoney } from "../lib/prices/format";
import { track } from "./analytics/track";
import { InlinePriceAlert } from "./InlinePriceAlert";
import { ModelPhoto } from "./ModelPhoto";
import { toggleCompare } from "./useCompare";
import type { ListingImage } from "./useMarketPrices";

export const FinderCard = memo(function FinderCard({ model, price, image, marketplace, selected, compareDisabled }: {
  model: FinderModel;
  price?: Price;
  image?: ListingImage;
  marketplace: MarketplaceId;
  selected: boolean;
  compareDisabled: boolean;
}) {
  return (
    <li className="card card--photo">
      <div className="card__photo"><ModelPhoto name={model.name} image={image?.imageUrl} listingUrl={image?.listingUrl} /></div>
      <div className="card__top">
        <h3 className="card__title"><Link href={`/models/${model.slug}`} prefetch={false}>{model.name}</Link></h3>
        <span className="muted small">{model.subtitle}</span>
      </div>
      {price ? (
        <p className="card__price">
          <strong>From {marketMoney(price.min, marketplace)}</strong>
          <span className="muted small">{MARKETPLACES[marketplace].label} asking price · {price.n} listings · {marketDate(price.at, marketplace)}</span>
        </p>
      ) : <p className="card__price small muted">No recent asking price</p>}
      <dl className="kv">
        <div><dt>Max RAM</dt><dd>{model.ramLabel}</dd></div>
        <div><dt>Drive bays</dt><dd>{model.nvme} NVMe · {model.sata} SATA</dd></div>
        <div><dt>Expansion</dt><dd>{model.expansion}</dd></div>
      </dl>
      <p className="verdict small">{model.verdict}</p>
      <div className="btn-row card__actions">
        <details className="card__evidence">
          <summary className={`badge badge--${model.confidence}`}>{model.confidence === "check" ? "Verify specs" : "Official sources cited"}</summary>
          <p className="small muted">{model.confidence === "check"
            ? "Confirm key specifications for the exact unit before buying."
            : "Manufacturer documents support the key specifications."} <Link href={`/models/${model.slug}#evidence`} prefetch={false}>View the evidence</Link></p>
        </details>
        <Link className="btn" href={`/models/${model.slug}`} prefetch={false}>View specs</Link>
        <button type="button" className="btn" aria-pressed={selected} disabled={compareDisabled} onClick={() => {
          toggleCompare(model.slug);
          if (!selected) track("compare_add", { model: model.slug });
        }}>{selected ? "✓ In compare" : "Add to compare"}</button>
        <InlinePriceAlert key={marketplace} modelSlug={model.slug} modelName={model.name} marketplace={marketplace} />
      </div>
    </li>
  );
});
