import unittest
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from scripts.refresh_ping import games, parse_player, refresh

DAY = date(2026, 12, 22)
NAME = "Félix Lebrun"
ROW = """<tr><td>10 Dec 2026</td><td><a href="/events/finals">WTT Finals</a>
<span class="pl-sub">Men's singles, Last 16</span></td>
<td><a>Un adversaire</a></td><td><b>L</b> 0-3<span class="pl-sub">9-11, 6-11, 13-15</span></td></tr>"""
CLUB = """<tr><td>5 Jan 2027</td><td><a href="/clubs/pro-a">Pro A</a></td>
<td><a href="/clubs/teams/a">Bruille</a><span class="pl-sub">at <a href="/clubs/teams/b">Chartres</a></span></td>
<td>18:00</td></tr>"""
STATS = """<table class="pl-table"><thead><tr><th>Year</th><th>Singles</th><th>Won-lost</th>
<th>Win %</th><th>Titles</th></tr></thead><tbody><tr><th>2026</th><td>10</td><td>7-3</td>
<td>70%</td><td>2</td></tr></tbody></table>"""


def html(rows):
    return (f'<h1>{NAME}</h1><table class="pl-matches"><tbody>{rows}</tbody></table>' + STATS).encode()


class PingTests(unittest.TestCase):
    def test_singles_season_club(self):
        player = parse_player(html(ROW + CLUB), NAME, DAY)
        self.assertEqual(player["season"]["won"], 7)
        single, club = player["matches"]
        self.assertEqual(single["outcome"], "Défaite")
        self.assertEqual(single["games"], "9–11 · 6–11 · 13–15")
        self.assertEqual(club["status"], "À venir")
        self.assertTrue(club["uncertainParticipation"])
        self.assertEqual(club["home"], "Chartres")
        self.assertNotIn("score", club)

    def test_future_club_season(self):
        spring = CLUB.replace("5 Jan", "15 May")
        summer = CLUB.replace("5 Jan", "10 Jul")
        player = parse_player(html(ROW + spring + summer), NAME, DAY)
        self.assertEqual([m["date"] for m in player["matches"] if m["status"] == "À venir"], ["2027-05-15"])

    def test_reject_inconsistent(self):
        with self.assertRaises(ValueError):
            parse_player(html(ROW), "Alexis Lebrun", DAY)
        with self.assertRaises(ValueError):
            parse_player(html(ROW.replace("0-3", "3-0")), NAME, DAY)
        self.assertEqual(games("11-1, 11-2, 11-3", (0, 3)), "")
        self.assertEqual(games("11-10", (1, 0)), "")

    def test_keep_records_during_outage(self):
        with TemporaryDirectory() as folder:
            out = Path(folder) / "ping.json"
            first = refresh(DAY, out, loader=lambda name: html(ROW * 2))
            self.assertEqual(len(first[NAME]["matches"]), 1)
            second = refresh(DAY, out, loader=lambda name: html(""))
            self.assertEqual(second, first)
