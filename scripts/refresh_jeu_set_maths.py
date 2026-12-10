#!/usr/bin/env python3
"""Texte complet et médias des posts publics @JeuSetMaths pour L'Épique.

Lecture d'une page publique indexant les posts (pas de clé privée).
Si la source échoue, aucune publication fictive ne remplace le dernier relevé.
"""
import json
import re
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup

PROFILE = "https://x.com/JeuSetMaths"
PUBLIC_MIRROR = "https://teapawt.org/JeuSetMaths"
OUTPUT = Path("data/jeu-set-et-maths.json")
TWITTER_EPOCH_MS = 1288834974657
WEEK_MS = 7 * 86400000
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; LEpique/15; public sports posts)"}


def timestamp_from_id(value):
    if not re.fullmatch(r"\d{16,20}", str(value)):
        return None
    stamp = (int(value) >> 22) + TWITTER_EPOCH_MS
    try:
        return datetime.fromtimestamp(stamp / 1000, timezone.utc)
    except (ValueError, OverflowError, OSError):
        return None


def parse_posts(html, *, now=None):
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    soup = BeautifulSoup(html, "html.parser")
    output = []
    used = set()
    for item in soup.select(".timeline-item[data-username]"):
        if str(item.get("data-username", "")).casefold() != "jeusetmaths":
            continue
        a = item.select_one('a.tweet-link[href*="/JeuSetMaths/status/"]')
        content = item.select_one(".tweet-content")
        if not a or not content:
            continue
        match = re.search(r"/JeuSetMaths/status/(\d{16,20})", a.get("href", ""), re.I)
        if not match or match.group(1) in used:
            continue
        id = match.group(1)
        date = timestamp_from_id(id)
        if date is None or not (0 <= (now - date).total_seconds() <= 7 * 86400):
            continue
        # Le miroir conserve déjà les véritables sauts de ligne dans le texte.
        # Ne pas les écraser avec \s+ : les statistiques deviennent illisibles.
        text = content.get_text(" ", strip=True).replace("\r\n", "\n").replace("\r", "\n")
        text = re.sub(r"[^\S\n]+", " ", text)
        text = re.sub(r" *\n *", "\n", text)
        text = re.sub(r"\n{3,}", "\n\n", text).strip()
        if len(text) < 18 or text.startswith("@"):
            continue
        # Le titre sert seulement aux listes : il tient sur une ligne.
        headline = re.sub(r"\s+", " ", text).strip()
        title = headline[:170].rstrip()
        if len(headline) > 170:
            title = title.rsplit(" ", 1)[0] + "…"
        # Tous les visuels d'origine fournis par le miroir, sans galerie X externe.
        images = []
        for link in item.select(".attachments a.still-image[href]"):
            image_url = str(link.get("href") or "")
            if (re.match(r"^https://pbs\.twimg\.com/media/[\w.-]+(?:\?[^\s]*)?$", image_url)
                    and image_url not in images):
                images.append(image_url)
            if len(images) >= 4:
                break
        if not images:
            for img in item.select(".attachments img[src]"):
                image_url = str(img.get("src") or "")
                if (re.match(r"^https://pbs\.twimg\.com/media/", image_url)
                        and image_url not in images):
                    images.append(image_url)
                if len(images) >= 4:
                    break
        video = None
        for source in item.select(".attachments video source[src]"):
            video_url = str(source.get("src") or "")
            if re.match(r"^https://video\.twimg\.com/[\w/.-]+\.mp4(?:\?[^\s]*)?$", video_url):
                video = video_url
                break
        used.add(id)
        output.append({
            "title": title, "text": text[:30000],
            "link": f"https://x.com/JeuSetMaths/status/{id}",
            "date": date.isoformat(), "source": "Jeu, set et maths",
            "favorite": "Jeu, set et maths", "sport": "Tennis",
            "image": images[0] if images else None,
            "images": images, "video": video
        })
    return sorted(output, key=lambda x: x["date"], reverse=True)[:25]


def merge_posts(fresh, previous, *, now=None, days=7, limit=25):
    """Ajoute les posts lus aux posts déjà relevés (même lien = même post).

    Le miroir public ne montre parfois que les un ou deux derniers posts :
    remplacer le relevé ferait disparaître le reste de la semaine.
    """
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    by_link = {}
    for post in list(previous or []) + list(fresh or []):
        link = str(post.get("link") or "")
        if not re.match(r"^https://x\.com/JeuSetMaths/status/\d{16,20}$", link):
            continue
        try:
            date = datetime.fromisoformat(str(post.get("date")).replace("Z", "+00:00"))
        except ValueError:
            continue
        if date.tzinfo is None:
            date = date.replace(tzinfo=timezone.utc)
        if not (0 <= (now - date).total_seconds() <= days * 86400):
            continue
        by_link[link] = post  # le relevé le plus récent l'emporte
    return sorted(by_link.values(), key=lambda x: x["date"], reverse=True)[:limit]


def refresh():
    response = requests.get(PUBLIC_MIRROR, headers=HEADERS, timeout=25)
    response.raise_for_status()
    fresh = parse_posts(response.text)
    previous = []
    if OUTPUT.exists():
        try:
            previous = json.loads(OUTPUT.read_text(encoding="utf-8")).get("posts") or []
        except (ValueError, OSError):
            previous = []
    posts = merge_posts(fresh, previous)
    print("JSM_SOURCE", response.status_code, "POSTS_LUS", len(fresh), "POSTS_7D", len(posts), flush=True)
    if not posts:
        raise ValueError("Aucun post récent vérifiable, conservation du relevé précédent.")
    content = {
        "source": PROFILE,
        "retrievedFrom": PUBLIC_MIRROR,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
        "posts": posts
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(content, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("JSM_WRITTEN", str(OUTPUT), posts[0]["link"], flush=True)


if __name__ == "__main__":
    refresh()
