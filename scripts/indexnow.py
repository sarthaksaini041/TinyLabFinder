"""Notify IndexNow after a production deployment, using the last accepted sitemap."""
import json
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
from xml.etree import ElementTree

HOST = "tinylabfinder.online"
ORIGIN = "https://" + HOST
STATE = Path(".indexnow-state/pages.json")
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def submit():
    key_file, = Path("public").glob("????????????????????????????????.txt")
    key = key_file.stem
    with urlopen(ORIGIN + "/" + key_file.name, timeout=30) as response:
        if response.read().decode().strip() != key:
            raise ValueError("Production key file differs from release")
    with urlopen(ORIGIN + "/sitemap.xml", timeout=30) as response:
        entries = ElementTree.parse(response).findall("s:url", NS)
    current = {e.findtext("s:loc", namespaces=NS): e.findtext("s:lastmod", namespaces=NS) for e in entries}
    if not current or any(urlsplit(url).netloc != HOST for url in current):
        raise ValueError("Unexpected production sitemap")
    previous = json.loads(STATE.read_text()) if STATE.exists() else {}
    changed = sorted(url for url in previous.keys() | current.keys()
                     if url not in previous or url not in current or current[url] != previous[url])
    if changed:
        payload = {"host": HOST, "key": key, "urlList": changed}
        request = Request("https://api.indexnow.org/indexnow", data=json.dumps(payload).encode(),
                          headers={"Content-Type": "application/json"})
        with urlopen(request, timeout=30) as response:
            print(f"IndexNow accepted {len(changed)} URLs (HTTP {response.status})")
    STATE.parent.mkdir(exist_ok=True)
    STATE.write_text(json.dumps(current, sort_keys=True))


if __name__ == "__main__":
    submit()
