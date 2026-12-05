import assert from "node:assert/strict";
import { test } from "node:test";
import { renderSitemap } from "../lib/sitemap-xml";

test("sitemap writes the optional core date before image extensions", () => {
  const xml = renderSitemap([{
    url: "https://example.com/models/example",
    lastModified: "2026-12-05",
    images: ["https://example.com/a.webp", "https://example.com/b.webp"],
  }]);
  assert.match(xml, /<loc>[^<]+<\/loc>\n<lastmod>2026-12-05<\/lastmod>\n<image:image>/);
  assert.match(xml, /a\.webp[\s\S]+b\.webp/);
  assert.match(xml, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
});

test("sitemap escapes URL entities and leaves missing dates and images omitted", () => {
  const image = "https://example.com/item.png?first=1&second=2";
  const url = `https://example.com/?x='<>"&y=1`;
  const xml = renderSitemap([{ url, images: [image] }]);
  assert.ok(xml.includes("x=&apos;&lt;&gt;&quot;&amp;y=1"));
  assert.ok(xml.includes("first=1&amp;second=2"));
  assert.doesNotMatch(xml, /<lastmod>/);
  const textOnly = renderSitemap([{ url: "https://example.com/guide", lastModified: "2026-11-10" }]);
  assert.doesNotMatch(textOnly, /image:/);
  assert.match(textOnly, /<lastmod>2026-11-10<\/lastmod>/);
});
