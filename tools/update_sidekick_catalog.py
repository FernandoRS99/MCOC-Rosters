"""Refresh the local name and portrait catalog from ChampSidekick."""

import json
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from urllib.parse import urljoin

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://champsidekick.com/champions/"
HEADERS = {"User-Agent": "Mozilla/5.0", "Accept": "text/html,image/webp,*/*"}
DEST = ROOT / "assets" / "catalog-portraits"


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=30) as response:
        return response.read()


class CatalogParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cards = []
        self.card = None
        self.depth = 0
        self.in_name = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and "cs-champion-card" in attrs.get("class", "").split():
            self.card = {"sourceName": "", "classId": attrs.get("data-class", "unknown"),
                         "slug": attrs.get("href", "").strip("/").split("/")[-1], "imageUrl": ""}
            self.depth = 1
            return
        if self.card is None:
            return
        if tag == "a":
            self.depth += 1
        if tag == "span" and "cs-champion-card__name" in attrs.get("class", "").split():
            self.in_name = True
        if tag == "source" and attrs.get("type") == "image/webp":
            sources = re.findall(r"https://[^\s,]+\.webp", attrs.get("srcset", attrs.get("srcSet", "")))
            if sources:
                self.card["imageUrl"] = sources[-1]
        if tag == "img" and not self.card["imageUrl"]:
            self.card["imageUrl"] = attrs.get("src", "")

    def handle_data(self, data):
        if self.card is not None and self.in_name:
            self.card["sourceName"] += data

    def handle_endtag(self, tag):
        if self.card is None:
            return
        if tag == "span" and self.in_name:
            self.in_name = False
        if tag == "a":
            self.depth -= 1
            if self.depth == 0:
                if self.card["sourceName"] and self.card["imageUrl"]:
                    self.cards.append(self.card)
                self.card = None


def download(item):
    slug = item["slug"]
    if not re.fullmatch(r"[a-z0-9-]+", slug):
        raise ValueError(f"Invalid slug: {slug}")
    output = DEST / f"{slug}.png"
    if not output.exists():
        data = fetch(item["imageUrl"])
        with Image.open(BytesIO(data)) as image:
            image.convert("RGBA").save(output, optimize=True)
    return {"name": item["sourceName"], "classId": item["classId"],
            "portrait": f"assets/catalog-portraits/{slug}.png",
            "source": urljoin(SOURCE, f"{slug}/")}


def main():
    parser = CatalogParser()
    parser.feed(fetch(SOURCE).decode("utf-8"))
    if len(parser.cards) < 300 or len({card["slug"] for card in parser.cards}) != len(parser.cards):
        raise RuntimeError(f"Unexpected catalog size or duplicate slug: {len(parser.cards)}")
    DEST.mkdir(parents=True, exist_ok=True)
    results = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(download, item): item for item in parser.cards}
        for future in as_completed(futures):
            results.append(future.result())
    results.sort(key=lambda row: row["name"].casefold())
    (ROOT / "sidekick-catalog.json").write_text(
        json.dumps({"source": SOURCE, "champions": results}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8")
    print(f"Saved {len(results)} champions and PNG portraits")


if __name__ == "__main__":
    main()
