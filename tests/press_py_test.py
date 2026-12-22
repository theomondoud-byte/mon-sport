import json
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory

from scripts.refresh_press import FEEDS, parse_feed, refresh

NOW = datetime(2026, 12, 22, 16, tzinfo=timezone.utc)
ITEM = """<item>
<title>Le Racing gagne</title>
<link>https://www.rugbyrama.fr/sport/racing#partage</link>
<pubDate>Tue, 22 Dec 2026 15:00:00 +0100</pubDate>
<description><![CDATA[<p>Le Racing <b>gagne</b> la finale.</p>]]></description>
<enclosure type="image/jpeg" url="https://images.rugbyrama.fr/racing.jpg"/>
</item>"""


def xml(*items):
    return ("<rss><channel>" + "".join(items) + "</channel></rss>").encode()


class PressTests(unittest.TestCase):
    def test_extract(self):
        result = parse_feed(xml(ITEM), FEEDS[0], NOW)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["date"], "2026-12-22T14:00:00+00:00")
        self.assertEqual(result[0]["link"], "https://www.rugbyrama.fr/sport/racing")
        self.assertEqual(result[0]["excerpt"], "Le Racing gagne la finale.")
        self.assertEqual(result[0]["image"], "https://images.rugbyrama.fr/racing.jpg")

    def test_filter(self):
        bad = xml(ITEM.replace("www.rugbyrama.fr", "rugbyrama.fr.example.com"),
                  ITEM.replace("https:", "http:"),
                  ITEM.replace("22 Dec", "01 Dec"),
                  ITEM.replace("</item>", "<isSponsored>true</isSponsored></item>"),
                  ITEM.replace("22 Dec", "25 Dec"))
        self.assertEqual(parse_feed(bad, FEEDS[0], NOW), [])
        with self.assertRaises(ValueError):
            parse_feed(b"<!ENTITY test>", FEEDS[0], NOW)

    def test_cache(self):
        with TemporaryDirectory() as folder:
            p = Path(folder) / "press.json"
            items = refresh(NOW, p, loader=lambda feed: xml(ITEM, ITEM))
            self.assertEqual(len(items), 1)
            p.write_text(json.dumps(items + [dict(items[0], date="invalide")]))
            self.assertEqual(refresh(NOW, p, loader=lambda feed: b"error"), items)
            self.assertEqual(json.loads(p.read_text()), items)
            self.assertEqual(refresh(NOW + timedelta(days=8), p, loader=lambda feed: xml()), [])
