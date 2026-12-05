import { sitemapEntries } from "../../lib/sitemap-entries";
import { renderSitemap } from "../../lib/sitemap-xml";

export const dynamic = "force-static";
export const revalidate = 21600;

export async function GET(): Promise<Response> {
  return new Response(renderSitemap(await sitemapEntries()), {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
