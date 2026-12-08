"use client";
import { MARKETPLACES, ebaySearchUrl, isAffiliate, type ListingModel, type ListingPlacement, type MarketplaceId } from "../lib/listings";
import { track } from "./analytics/track";

export function ListingLinks({
  model, market, placement = "model", disclosure = true,
}: {
  model: ListingModel;
  market?: MarketplaceId;
  placement?: ListingPlacement;
  disclosure?: boolean;
}) {
  const affiliate = isAffiliate();
  const markets = market ? [market] : (Object.keys(MARKETPLACES) as MarketplaceId[]);
  return (
    <div>
      <div className="btn-row">
        {markets.map((id) => (
          <a
            key={id}
            className="btn"
            href={ebaySearchUrl(model, id, placement)}
            aria-label={`Search ${MARKETPLACES[id].label} for ${model.name} (opens in a new tab)`}
            target="_blank"
            rel={affiliate ? "sponsored nofollow noopener" : "nofollow noopener"}
            onClick={() => track("listing_click", { model: model.slug, market: id, placement, page: window.location.pathname, sponsored: affiliate })}
          >
            Search {MARKETPLACES[id].label} ↗
          </a>
        ))}
      </div>
      {affiliate && disclosure && <p className="small muted">These are affiliate links. We may earn a commission if you buy through them.</p>}
    </div>
  );
}
