"""Relevé de presse. Conserver des titres, extraits courts et liens, jamais les pages."""
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree as ET

import requests
from urllib3.exceptions import HTTPError
from bs4 import BeautifulSoup

OUTPUT = Path(__file__).resolve().parents[1] / "data" / "press.json"
# Source, sport (vide pour les médias généralistes), langue, domaine des articles, flux.
FEEDS = [
    ("Rugbyrama", "Rugby", "fr", "rugbyrama.fr", "https://www.rugbyrama.fr/rss.xml"),
    ("Tennis Majors", "Tennis", "fr", "tennismajors.com", "https://www.tennismajors.com/fr/feed"),
    ("BeBasket", "Basketball", "fr", "bebasket.fr", "https://www.bebasket.fr/rss/feed.xml"),
    ("Foot Mercato", "Football", "fr", "footmercato.net", "https://www.footmercato.net/flux-rss"),
    ("RFI Sports", "", "fr", "rfi.fr", "https://www.rfi.fr/fr/sports/rss"),
    ("HandNews", "Handball", "fr", "handnews.fr", "https://handnews.fr/feed/"),
    ("BBC Sport", "", "en", "bbc.co.uk", "https://feeds.bbci.co.uk/sport/rss.xml"),
    ("Cyclingnews", "Cyclisme", "en", "cyclingnews.com", "https://www.cyclingnews.com/feeds.xml"),
    ("Tennis2Table", "Tennis de table", "fr", "tennis2table.com", "https://tennis2table.com/feed"),
    ("ETTU", "Tennis de table", "en", "ettu.org", "https://www.ettu.org/feed/"),
    ("SwimSwam", "Natation", "en", "swimswam.com", "https://swimswam.com/feed/"),
]


def date_of(value):
    if not isinstance(value, str):
        return None
    try:
        try:
            date = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            date = parsedate_to_datetime(value)
        if date.tzinfo:
            return date.astimezone(timezone.utc)
    except (ValueError, TypeError, OverflowError):
        pass
    return None


def plain(value):
    if not value:
        return ""
    if "<" in value:
        value = BeautifulSoup(value[:16000], "html.parser").get_text(" ")
    value = re.sub(r"\s+", " ", unescape(value)).strip()
    return re.sub(r"\s*(?:The post |L[’']article ).*(?:appeared first on|est apparu en premier sur).*", "", value).strip()


def parse_feed(xml, feed, now):
    source, sport, language, host, _ = feed
    if len(xml) > 4000000 or b"<!ENTITY" in xml.upper():
        raise ValueError("Format de flux inattendu")
    root = ET.fromstring(xml)
    articles = []
    for item in root.findall(".//item")[:150]:
        date = date_of(item.findtext("pubDate", ""))
        if not date or not now - timedelta(days=7) <= date <= now + timedelta(minutes=10):
            continue
        link = item.findtext("link", "").strip().split("#")[0]
        try:
            u = urlparse(link)
        except ValueError:
            continue
        if u.scheme != "https" or not (u.hostname == host or (u.hostname or "").endswith("." + host)):
            continue
        if source == "BBC Sport" and ("/sport/" not in u.path or "/videos/" in u.path or "/live/" in u.path):
            continue
        if any((e.text or "").lower() == "true" for e in item.findall("{*}isSponsored")):
            continue
        title = plain(item.findtext("title"))
        if not title or len(title) > 320:
            continue
        excerpt = plain(item.findtext("description") or item.findtext("{*}encoded"))
        if source == "SwimSwam":
            excerpt = re.sub(r"^By .{1,100}? on SwimSwam\s*", "", excerpt)
        if not excerpt or excerpt == title:
            continue
        if len(excerpt) > 300:
            excerpt = excerpt[:300].rsplit(" ", 1)[0].rstrip("…") + "…"
        image = next((e.get("url") for e in item if e.tag.split("}")[-1] in ("enclosure", "thumbnail", "content")
                      and e.get("url", "").startswith("https://") and e.get("type", "image/").startswith("image/")), "")
        category = sport
        if source == "BBC Sport":
            section = u.path.split("/sport/")[1].split("/")[0]
            category = {"football": "Football", "swimming": "Natation", "rugby-union": "Rugby",
                        "tennis": "Tennis", "table-tennis": "Tennis de table", "cycling": "Cyclisme",
                        "basketball": "Basketball", "athletics": "Athlétisme", "formula1": "Formule 1"}.get(section, "")
        articles.append(dict(title=title, link=link, date=date.isoformat(), source=source,
                             sport=category, language=language, excerpt=excerpt, image=image))
    return articles


def download(feed):
    try:
        with requests.get(feed[-1], headers={"User-Agent": "LEpique/1.0 (lecteur RSS sportif)"},
                          stream=True, timeout=(5, 14)) as response:
            response.raise_for_status()
            return response.raw.read(4000001, decode_content=True)
    except (requests.RequestException, HTTPError) as error:
        print(feed[0], type(error).__name__)
        return b""


def refresh(now, path=OUTPUT, loader=download):
    previous = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    result = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for feed, xml in zip(FEEDS, pool.map(loader, FEEDS)):
            try:
                fresh = parse_feed(xml, feed, now)
            except (ET.ParseError, ValueError, TypeError, LookupError) as error:
                fresh = []
                print(feed[0], type(error).__name__)
            # Une panne ponctuelle ne supprime pas les articles encore récents.
            kept = [a for a in previous if a["source"] == feed[0]
                    and (date := date_of(a.get("date")))
                    and now - timedelta(days=7) <= date <= now + timedelta(minutes=10)]
            unique = {a["link"]: a for a in kept + fresh}
            recent = sorted(unique.values(), key=lambda a: a["date"], reverse=True)[:80]
            result.extend(recent)
            print(f"{feed[0]} · {len(fresh)} reçus, {len(recent)} conservés")
    if result:
        path.write_text("[\n" + ",\n".join(json.dumps(a, ensure_ascii=False) for a in result) + "\n]\n", encoding="utf-8")
    return result


if __name__ == "__main__":
    refresh(datetime.now(timezone.utc))
