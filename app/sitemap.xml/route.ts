import { sitemapEntries } from "../../lib/sitemap-entries";
import { renderSitemap } from "../../lib/sitemap-xml";

// Read the same current evidence used by the budget and pair page metadata.
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  return new Response(renderSitemap(await sitemapEntries()), {
    headers: {
      "Content-Type": "application/xml",
      "Content-Disposition": 'inline; filename="sitemap.xml"',
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
