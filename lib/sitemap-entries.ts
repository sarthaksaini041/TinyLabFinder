import { BRAND_COLLECTIONS } from "../data/brands";
import { COMPARISONS } from "../data/comparisons";
import { GUIDES } from "../data/guides";
import { PUBLISHED_USE_CASES } from "../data/usecases";
import { CATALOG } from "./catalog";
import { getAllMarket } from "./prices/server";
import { SITE, absoluteUrl } from "./site";
import type { SitemapEntry } from "./sitemap-xml";

export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const { images } = await getAllMarket();
  return [
    ...["/", "/compare", "/guides", "/alerts", "/best", "/which-mini-pc", "/about", "/privacy", "/cookies", "/terms", "/contact"]
      .map((path) => ({ url: absoluteUrl(path) })),
    ...BRAND_COLLECTIONS.map(({ slug }) => ({ url: absoluteUrl(`/brands/${slug}`) })),
    ...PUBLISHED_USE_CASES.map(({ slug }) => ({ url: absoluteUrl(`/best/${slug}`), lastModified: SITE.dataUpdated })),
    ...CATALOG.map(({ slug, pageUpdated }) => ({
      url: absoluteUrl(`/models/${slug}`),
      lastModified: pageUpdated ?? SITE.dataUpdated,
      ...(images[slug] ? { images: [images[slug].imageUrl] } : {}),
    })),
    ...COMPARISONS.map(({ slug }) => ({ url: absoluteUrl(`/compare/${slug}`), lastModified: SITE.dataUpdated })),
    ...GUIDES.map(({ slug, updated }) => ({ url: absoluteUrl(`/guides/${slug}`), lastModified: updated })),
  ];
}
