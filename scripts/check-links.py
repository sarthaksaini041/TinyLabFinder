"""Check the crawl graph of actual server-rendered pages in a running build."""
import argparse
import json
from datetime import date
from collections import defaultdict, deque
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
from xml.etree import ElementTree


class Links(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.anchor = None
        self.noindex = False
        self.json_blocks = []
        self.ld = None

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.ld = ""
        if tag == "meta" and attrs.get("name") == "robots":
            self.noindex |= "noindex" in attrs.get("content", "").lower()
        if tag == "a":
            self.anchor = [attrs.get("href", ""), attrs.get("aria-label", "")]
        if tag == "img" and self.anchor:
            self.anchor[1] += attrs.get("alt", "")

    def handle_data(self, content):
        if self.ld is not None:
            self.ld += content
        if self.anchor:
            self.anchor[1] += content

    def handle_endtag(self, tag):
        if tag == "script" and self.ld is not None:
            value = json.loads(self.ld)
            self.json_blocks.extend(value if isinstance(value, list) else [value])
            self.ld = None
        if tag == "a" and self.anchor:
            self.links.append(self.anchor)
            self.anchor = None


def check_schema(path, page):
    blocks = {block.get("@type"): block for block in page.json_blocks}
    if path.startswith("/guides/"):
        article = blocks["Article"]
        assert article["headline"] and article["author"]["name"], path
        assert date.fromisoformat(article["datePublished"]) <= date.fromisoformat(article["dateModified"]), path
    if path.startswith("/models/") and not path.endswith("/parts"):
        product = blocks["Product"]
        assert product["name"] and product["model"] and product["brand"]["name"], path
        assert "review" not in product and "aggregateRating" not in product, path
        if "offers" in product:
            offer = product["offers"]
            assert offer["priceCurrency"] == "USD" and offer["offerCount"] >= 3, path
            assert isinstance(offer["lowPrice"], (int, float)) and offer["lowPrice"] > 0, path
            assert offer.get("highPrice", offer["lowPrice"]) >= offer["lowPrice"], path
            assert offer["availability"] == "https://schema.org/InStock", path
    if path.startswith("/best/"):
        listing = blocks["ItemList"]
        elements = listing["itemListElement"]
        assert listing["numberOfItems"] == len(elements) >= 3, path
        assert [e["position"] for e in elements] == list(range(1, len(elements) + 1)), path
        assert all(urlsplit(e["url"]).path.startswith("/models/") for e in elements), path


def check(origin):
    with urlopen(origin + "/sitemap.xml", timeout=60) as response:
        locations = ElementTree.parse(response).findall("{*}url/{*}loc")
    urls = {item.text for item in locations}
    paths = {urlsplit(url).path for url in urls}
    hosts = {urlsplit(url).netloc for url in urls} | {urlsplit(origin).netloc}
    assert "/" in paths, "Home missing from sitemap"

    def read(path):
        with urlopen(origin + path, timeout=60) as response:
            assert urlsplit(response.url).path == path, f"Sitemap redirect: {path}"
            assert "noindex" not in response.headers.get("X-Robots-Tag", "").lower(), path
            page = Links()
            page.feed(response.read().decode())
        assert not page.noindex, f"Noindex URL in sitemap: {path}"
        check_schema(path, page)
        edges = set()
        for href, label in page.links:
            dest = urlsplit(urljoin(origin + path, href))
            if (dest.netloc in hosts and dest.path in paths and dest.path != path
                    and label.strip().lower() not in {"", "here", "click here", "read more"}):
                edges.add(dest.path)
        return path, edges

    with ThreadPoolExecutor(max_workers=4) as pool:
        graph = dict(pool.map(read, sorted(paths)))
    incoming = defaultdict(set)
    for source, targets in graph.items():
        for target in targets:
            incoming[target].add(source)
    depths = {"/": 0}
    queue = deque(["/"])
    while queue:
        source = queue.popleft()
        for target in graph[source] - depths.keys():
            depths[target] = depths[source] + 1
            queue.append(target)
    errors = [f"{path}: {len(incoming[path])} referring pages, depth {depths.get(path, 'unreachable')}"
              for path in sorted(paths) if len(incoming[path]) < 2 or depths.get(path, 100) > 3]
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"{len(paths)} sitemap pages verified, maximum depth {max(depths.values())}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("origin", nargs="?", default="http://localhost:3000")
    check(parser.parse_args().origin.rstrip("/"))
