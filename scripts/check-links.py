"""Check the crawl graph of actual server-rendered pages in a running build."""
import argparse
import json
from datetime import date
from collections import defaultdict, deque
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.error import HTTPError
from urllib.parse import urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, build_opener
from xml.etree import ElementTree


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Links(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.anchor = None
        self.noindex = False
        self.canonicals = []
        self.h1 = []
        self.heading = None
        self.h3_links = []
        self.times = []
        self.price_box_depth = 0
        self.price_text = []
        self.json_blocks = []
        self.ld = None

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.ld = ""
        if tag == "meta" and attrs.get("name") == "robots":
            self.noindex |= "noindex" in attrs.get("content", "").lower()
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "h1":
            self.h1.append("")
        if tag in ("h1", "h3"):
            self.heading = tag
        if tag == "time":
            self.times.append(attrs.get("datetime"))
        if tag == "div" and (self.price_box_depth or "price-box" in attrs.get("class", "").split()):
            self.price_box_depth += 1
        if tag == "a":
            self.anchor = [attrs.get("href", ""), attrs.get("aria-label", "")]
        if tag == "img" and self.anchor:
            self.anchor[1] += attrs.get("alt", "")

    def handle_data(self, content):
        if self.ld is not None:
            self.ld += content
        if self.anchor:
            self.anchor[1] += content
        if self.heading == "h1":
            self.h1[-1] += content
        if self.price_box_depth:
            self.price_text.append(content)

    def handle_endtag(self, tag):
        if tag == "script" and self.ld is not None:
            value = json.loads(self.ld)
            self.json_blocks.extend(value if isinstance(value, list) else [value])
            self.ld = None
        if tag == "a" and self.anchor:
            self.links.append(self.anchor)
            if self.heading == "h3":
                self.h3_links.append(self.anchor)
            self.anchor = None
        if tag == self.heading:
            self.heading = None
        if tag == "div" and self.price_box_depth:
            self.price_box_depth -= 1


def check_schema(path, canonical, page):
    blocks = {block.get("@type"): block for block in page.json_blocks}
    if path.startswith("/guides/"):
        article = blocks["Article"]
        assert article["headline"] == page.h1[0].strip() and article["author"]["name"], path
        assert article["url"] == article["mainEntityOfPage"] == canonical, path
        assert [article["datePublished"], article["dateModified"]] == page.times[:2], path
        assert date.fromisoformat(article["datePublished"]) <= date.fromisoformat(article["dateModified"]), path
    if path.startswith("/models/") and not path.endswith("/parts"):
        product = blocks["Product"]
        assert product["name"] == page.h1[0].strip() and product["model"] and product["brand"]["name"], path
        assert product["url"] == blocks["WebPage"]["url"] == canonical, path
        assert blocks["WebPage"]["mainEntity"]["@id"] == product["@id"] == canonical + "#product", path
        assert "review" not in product and "aggregateRating" not in product, path
        price_text = "".join(page.price_text)
        assert page.price_text and ("offers" not in product) == ("No current price sample for eBay US." in price_text), path
        if "offers" in product:
            offer = product["offers"]
            assert offer["@type"] == "AggregateOffer", path
            assert offer["priceCurrency"] == "USD" and offer["offerCount"] >= 3, path
            assert isinstance(offer["lowPrice"], (int, float)) and offer["lowPrice"] > 0, path
            assert offer.get("highPrice", offer["lowPrice"]) >= offer["lowPrice"], path
            assert offer["availability"] == "https://schema.org/InStock", path
            display = f'${offer["lowPrice"]:,.2f}'
            display = f'{display}–${offer["highPrice"]:,.2f}' if "highPrice" in offer else f"From {display}"
            assert f"{display} on eBay US." in price_text and f'across {offer["offerCount"]} listings.' in price_text, path
    if path.startswith("/best/"):
        listing = blocks["ItemList"]
        elements = listing["itemListElement"]
        assert listing["url"] == canonical and listing["name"] == page.h1[0].strip(), path
        assert listing["numberOfItems"] == len(elements) >= 3, path
        assert [e["position"] for e in elements] == list(range(1, len(elements) + 1)), path
        assert [(e["url"], e["name"]) for e in elements] == [
            (urljoin(canonical, href), name.strip()) for href, name in page.h3_links if href.startswith("/models/")
        ], f"Ranked structured data differs from the displayed picks: {path}"


def check(origin):
    opener = build_opener(NoRedirect)
    with opener.open(origin + "/sitemap.xml", timeout=60) as response:
        locations = ElementTree.parse(response).findall("{*}url/{*}loc")
    canonical_by_path = {urlsplit(item.text).path: item.text for item in locations}
    paths = set(canonical_by_path)
    assert len(paths) == len(locations), "Duplicate paths in sitemap"
    assert "/" in paths, "Home missing from sitemap"
    canonical_origin = canonical_by_path["/"]
    assert all(url == urljoin(canonical_origin, path) for path, url in canonical_by_path.items()), "Noncanonical sitemap URL"
    hosts = {urlsplit(canonical_origin).netloc, urlsplit(origin).netloc}

    def read_page(path, status=200):
        try:
            response = opener.open(origin + path, timeout=60)
        except HTTPError as error:
            response = error
        with response:
            assert response.code == status, f"{path}: expected HTTP {status}, got {response.code}"
            page = Links()
            page.noindex = "noindex" in response.headers.get("X-Robots-Tag", "").lower()
            page.feed(response.read().decode())
            if status == 200:
                assert len(page.h1) == 1 and page.h1[0].strip(), f"Expected one H1: {path}"
                expected = urljoin(canonical_origin, path)
                assert page.canonicals in ([expected], [expected.rstrip("/")]), f"Incorrect canonical: {path}"
            return page

    def read(path):
        page = read_page(path)
        assert not page.noindex, f"Noindex URL in sitemap: {path}"
        check_schema(path, canonical_by_path[path], page)
        edges = set()
        for href, label in page.links:
            dest = urlsplit(urljoin(origin + path, href))
            if (dest.netloc in hosts and dest.path in paths and dest.path != path
                    and label.strip().lower() not in {"", "here", "click here", "read more"}):
                edges.add(dest.path)
        return path, edges

    with ThreadPoolExecutor(max_workers=4) as pool:
        graph = dict(pool.map(read, sorted(paths)))

        comparison_paths = {href for href, _ in read_page("/compare").links if href.startswith("/compare/")}
        assert comparison_paths, "Compare hub is missing head-to-heads"
        budget_paths = {f"/best/best-used-mini-pc-under-{cap}" for cap in (100, 150, 200, 300)}
        excluded = (comparison_paths | budget_paths) - paths
        for path, page in zip(sorted(excluded), pool.map(read_page, sorted(excluded))):
            assert page.noindex, f"URL missing noindex and absent from sitemap: {path}"
            assert not any(block.get("@type") == "ItemList" for block in page.json_blocks), path

        unknown_paths = [f"/{section}/not-an-existing-slug" for section in ("best", "brands", "compare", "guides", "models")]
        unknown_paths.append("/models/not-an-existing-slug/parts")
        for path, page in zip(unknown_paths, pool.map(lambda path: read_page(path, 404), unknown_paths)):
            assert page.noindex, f"Missing noindex on HTTP 404: {path}"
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
    print(f"{len(paths)} sitemap pages verified, maximum depth {max(depths.values())}, "
          f"{len(excluded)} noindex pages and {len(unknown_paths)} unknown slugs checked")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("origin", nargs="?", default="http://localhost:3000")
    check(parser.parse_args().origin.rstrip("/"))
