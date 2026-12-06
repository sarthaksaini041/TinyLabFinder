import { AUTHORS, publishedAuthor } from "../data/authors";
import { isFreshUsPrice, type MarketSummary } from "./prices/evidence";
import { SITE, absoluteUrl } from "./site";

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function itemListLd(path: string, title: string, description: string, picks: { slug: string; name: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    description,
    url: absoluteUrl(path),
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: picks.length,
    itemListElement: picks.map(({ slug, name }, index) => ({
      "@type": "ListItem", position: index + 1, url: absoluteUrl(`/models/${slug}`), name,
    })),
  };
}

export function aggregateOffer(price: MarketSummary | null, now = Date.now()) {
  if (!isFreshUsPrice(price, now)) return undefined;
  return {
    "@type": "AggregateOffer",
    priceCurrency: "USD",
    lowPrice: price.min,
    ...(price.max !== undefined && Number.isFinite(price.max) && price.max >= price.median ? { highPrice: price.max } : {}),
    offerCount: price.n,
    itemCondition: "https://schema.org/UsedCondition",
    availability: "https://schema.org/InStock",
  };
}

export type EditorialPerson = { name: string; path: string };
export const editorialAuthor = publishedAuthor(AUTHORS.author);
export const editorialReviewer = publishedAuthor(AUTHORS.reviewer);

export const personLd = ({ name, path }: EditorialPerson) => ({ "@type": "Person", name, url: absoluteUrl(path) });
export function authorLd(person: EditorialPerson | null) {
  return person ? personLd(person) : { "@type": "Organization", name: SITE.name, url: absoluteUrl("/about") };
}
