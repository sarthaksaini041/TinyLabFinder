import { BRAND_COLLECTIONS } from "../data/brands";
import { COMPARISONS, COMPARISONS_UPDATED } from "../data/comparisons";
import { GUIDES } from "../data/guides";
import { BUDGET_USE_CASES, BUYING_GUIDES_UPDATED, EDITORIAL_UPDATED, PUBLISHED_USE_CASES, budgetIndexable } from "../data/usecases";
import { CATALOG, getView } from "./catalog";
import { comparisonIndexable } from "./comparison-evidence";
import { getAllMarket } from "./prices/server";
import { SITE, absoluteUrl } from "./site";
import type { SitemapEntry } from "./sitemap-xml";

const newest = (...dates: (string | undefined)[]) => dates.filter((date): date is string => Boolean(date)).sort().at(-1);
const modelModified = () => newest(EDITORIAL_UPDATED, ...CATALOG.map(({ pageUpdated }) => pageUpdated));

export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const { prices, images } = await getAllMarket("EBAY_US");
  const budgets = BUDGET_USE_CASES.filter((budget) => budgetIndexable(budget, prices));
  const comparisons = COMPARISONS.filter(({ a, b, verdict }) => {
    const first = getView(a);
    const second = getView(b);
    return first && second && comparisonIndexable(verdict, first, second, prices);
  });
  const guidesModified = newest(...GUIDES.map(({ updated }) => updated));
  return [
    { url: absoluteUrl("/"), lastModified: modelModified() },
    { url: absoluteUrl("/compare"), lastModified: EDITORIAL_UPDATED },
    { url: absoluteUrl("/guides"), lastModified: guidesModified },
    { url: absoluteUrl("/digest"), lastModified: EDITORIAL_UPDATED },
    { url: absoluteUrl("/alerts"), lastModified: EDITORIAL_UPDATED },
    { url: absoluteUrl("/best"), lastModified: EDITORIAL_UPDATED },
    { url: absoluteUrl("/which-mini-pc"), lastModified: EDITORIAL_UPDATED },
    { url: absoluteUrl("/about"), lastModified: EDITORIAL_UPDATED },
    { url: absoluteUrl("/glossary"), lastModified: EDITORIAL_UPDATED },
    ...["/privacy", "/terms", "/contact"].map((path) => ({ url: absoluteUrl(path), lastModified: SITE.dataUpdated })),
    { url: absoluteUrl("/cookies"), lastModified: "2026-11-23" },
    ...BRAND_COLLECTIONS.map(({ brand, slug }) => ({
      url: absoluteUrl(`/brands/${slug}`),
      lastModified: newest(EDITORIAL_UPDATED, ...CATALOG.filter((model) => model.brand === brand).map(({ pageUpdated }) => pageUpdated)),
    })),
    ...[...PUBLISHED_USE_CASES, ...budgets].map(({ slug }) => ({ url: absoluteUrl(`/best/${slug}`), lastModified: BUYING_GUIDES_UPDATED })),
    ...CATALOG.map(({ slug, pageUpdated }) => ({
      url: absoluteUrl(`/models/${slug}`),
      lastModified: newest(EDITORIAL_UPDATED, pageUpdated),
      ...(images[slug] ? { images: [images[slug].imageUrl] } : {}),
    })),
    ...CATALOG.filter(({ confidence }) => confidence === "high").map(({ slug, pageUpdated }) => ({
      url: absoluteUrl(`/models/${slug}/parts`), lastModified: newest(EDITORIAL_UPDATED, pageUpdated),
    })),
    ...comparisons.map(({ slug }) => ({ url: absoluteUrl(`/compare/${slug}`), lastModified: COMPARISONS_UPDATED })),
    ...GUIDES.map(({ slug, updated }) => ({ url: absoluteUrl(`/guides/${slug}`), lastModified: updated })),
  ];
}
