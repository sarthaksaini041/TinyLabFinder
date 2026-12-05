import { renderSitemap } from "../../lib/sitemap-xml";
import { BRAND_COLLECTIONS } from "../../data/brands";
import { COMPARISONS } from "../../data/comparisons";
import { GUIDES } from "../../data/guides";
import { PUBLISHED_USE_CASES } from "../../data/usecases";
import { CATALOG } from "../../lib/catalog";
import { getAllMarket } from "../../lib/prices/server";
import { SITE, absoluteUrl } from "../../lib/site";

export const dynamic = "force-static";
export const revalidate = 21600;

export async function GET(): Promise<Response> {
  const { images } = await getAllMarket();
  const entries = [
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
  return new Response(renderSitemap(entries), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
