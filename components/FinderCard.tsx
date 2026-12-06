"use client";

import Link from "next/link";
import { memo } from "react";
import { hasInternalSecondEthernet, onlyGraphicsExpansionDocumented, type ModelView } from "../lib/catalog";
import type { Price } from "../lib/finder";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { VERDICT_TEXT } from "../lib/media";
import { track } from "./analytics/track";
import { InlinePriceAlert } from "./InlinePriceAlert";
import { ModelPhoto } from "./ModelPhoto";
import { toggleCompare } from "./useCompare";
import type { ListingImage } from "./useMarketPrices";

const MARKET_LOCALES: Record<MarketplaceId, string> = { EBAY_US: "en-US", EBAY_GB: "en-GB", EBAY_DE: "de-DE" };

export const FinderCard = memo(function FinderCard({ model, price, image, marketplace, selected, compareDisabled }: {
  model: ModelView;
  price?: Price;
  image?: ListingImage;
  marketplace: MarketplaceId;
  selected: boolean;
  compareDisabled: boolean;
}) {
  const locale = MARKET_LOCALES[marketplace];
  const money = price ? new Intl.NumberFormat(locale, { style: "currency", currency: price.currency }) : null;
  const date = price ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(price.at)) : null;
  const expansion = onlyGraphicsExpansionDocumented(model) ? "Optional graphics"
    : model.pcieSlot !== "none" ? "PCIe option"
    : hasInternalSecondEthernet(model) ? "Second Ethernet option" : "No internal option";
  return (
    <li className="card card--photo">
      <div className="card__photo"><ModelPhoto name={model.name} image={image?.imageUrl} listingUrl={image?.listingUrl} /></div>
      <div className="card__top">
        <h3 className="card__title"><Link href={`/models/${model.slug}`}>{model.name}</Link></h3>
        <span className="muted small">{model.released} · {model.chipset ?? model.family}</span>
      </div>
      {price && money ? (
        <p className="card__price">
          <strong>From {money.format(price.min)}</strong>
          <span className="muted small">{MARKETPLACES[marketplace].label} asking price · {price.n} listings · {date}</span>
        </p>
      ) : <p className="card__price small muted">No recent asking price</p>}
      <dl className="kv">
        <div><dt>Max RAM</dt><dd>{model.ram.capacityDisagreement ? `${model.ram.maxOfficialGB}–${model.ram.capacityDisagreement.otherGB} GB by source` : `${model.ram.maxOfficialGB} GB official`}</dd></div>
        <div><dt>Drive bays</dt><dd>{model.storage.m2Nvme} NVMe · {model.storage.sata25} SATA</dd></div>
        <div><dt>Expansion</dt><dd>{expansion}</dd></div>
      </dl>
      <p className="verdict small"><span className={`dot dot--${model.verdict}`} aria-hidden="true" />{VERDICT_TEXT[model.verdict]}</p>
      <div className="btn-row card__actions">
        <details className="card__evidence">
          <summary className={`badge badge--${model.confidence}`}>{model.confidence === "check" ? "Verify specs" : "Official sources cited"}</summary>
          <p className="small muted">{model.confidence === "check"
            ? "Confirm key specifications for the exact unit before buying."
            : "Manufacturer documents support the key specifications."} <Link href={`/models/${model.slug}#evidence`}>View the evidence</Link></p>
        </details>
        <Link className="btn" href={`/models/${model.slug}`}>View specs</Link>
        <button type="button" className="btn" aria-pressed={selected} disabled={compareDisabled} onClick={() => {
          toggleCompare(model.slug);
          if (!selected) track("compare_add", { model: model.slug });
        }}>{selected ? "✓ In compare" : "Add to compare"}</button>
        <InlinePriceAlert key={marketplace} modelSlug={model.slug} modelName={model.name} marketplace={marketplace} />
      </div>
    </li>
  );
});
