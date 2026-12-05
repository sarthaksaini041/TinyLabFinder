export type SitemapEntry = {
  url: string;
  lastModified?: string;
  images?: readonly string[];
};

const XML_ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
};

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character]);
}

export function renderSitemap(entries: readonly SitemapEntry[]): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"' +
      (entries.some(({ images }) => images?.length)
        ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
        : '') +
      '>',
  ];
  for (const { url, lastModified, images } of entries) {
    lines.push('<url>', `<loc>${escapeXml(url)}</loc>`);
    // Sitemap XML schema requires core fields to precede extension namespaces.
    if (lastModified) lines.push(`<lastmod>${escapeXml(lastModified)}</lastmod>`);
    for (const image of images ?? []) {
      lines.push('<image:image>', `<image:loc>${escapeXml(image)}</image:loc>`, '</image:image>');
    }
    lines.push('</url>');
  }
  return lines.concat('</urlset>', '').join('\n');
}
