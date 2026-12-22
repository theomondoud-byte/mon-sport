"""Historique international et résultats de club, issus des fiches publiques Eleven."""
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup

OUTPUT = Path(__file__).resolve().parents[1] / "data" / "ping.json"
PLAYERS = {"Félix Lebrun": "felix-lebrun", "Alexis Lebrun": "alexis-lebrun", "Flavien Coton": "flavien-coton"}
ROUNDS = {"Final": "Finale", "Semi-final": "Demi-finale", "Quarter-final": "Quart de finale",
          "Last 16": "Huitième de finale", "Last 32": "Seizième de finale",
          "Last 64": "32e de finale", "Group": "Poules"}


def profile(name):
    return "https://eleventabletennis.com/players/" + PLAYERS[name]


def text(node):
    return node.get_text(" ", strip=True) if node else ""


def games(value, score):
    pairs = [(int(a), int(b)) for a, b in re.findall(r"(\d{1,2})-(\d{1,2})", value)]
    if not pairs or len(pairs) != sum(score) or sum(a > b for a, b in pairs) != score[0]:
        return ""
    if any(max(a, b) != max(11, min(a, b) + 2) for a, b in pairs):
        return ""
    return " · ".join(f"{a}–{b}" for a, b in pairs)


def match(row, name, today):
    cells = row.find_all("td")
    if len(cells) != 4:
        return
    try:
        day = datetime.strptime(text(cells[0]), "%d %b %Y").date()
    except ValueError:
        return
    # Six mois calendaires au maximum. Le fil applique la borne exacte.
    if not today - timedelta(days=366) <= day <= today + timedelta(days=184):
        return
    event = text(cells[1].find("a"))
    label = text(cells[1].select_one(".pl-sub"))
    club = cells[1].select_one('a[href^="/clubs/"]')
    if not event or "U19" in label:
        return
    # Le score principal et les points par manche sont publiés dans deux nœuds distincts.
    result = text(cells[3])
    final = re.match(r"^([WL]) ([0-4])-([0-4])(?: |$)", result)
    if final:
        score = tuple(map(int, final.groups()[1:]))
        if day > today or score[0] == score[1] or (score[0] > score[1]) != (final[1] == "W"):
            return
    elif not club or day < today or not re.fullmatch(r"\d\d?:\d\d|TBC", result):
        return
    data = dict(date=day.isoformat(), favorite=name, sport="Tennis de table", source="Eleven",
                sourceUrl=profile(name), snapshot=True, status="Terminé" if final else "À venir")
    if club:
        teams = [text(a) for a in cells[2].select('a[href^="/clubs/teams/"]')]
        if len(teams) != 2 or not all(teams):
            return
        away = text(cells[2].select_one(".pl-sub")).startswith("at ")
        if away:
            teams.reverse()
        if final:
            data["homeScore"], data["awayScore"] = score[::-1] if away else score
        # Un résultat collectif ne prouve pas qu'un joueur a participé.
        return dict(data, type="ping-club", home=teams[0], away=teams[1],
                    competition="Clubs · " + event, uncertainParticipation=True,
                    notes="Rencontre de club. La composition de l’équipe reste à vérifier.")
    opponents = [text(a) for a in cells[2].find_all("a", recursive=False)]
    partner = text(cells[2].select_one(".pl-with a"))
    if not all(opponents) or len(opponents) != (2 if partner else 1):
        return
    if not re.search(r"singles|doubles|^XS\b", label, re.I) or ("doubles" in label.lower()) != bool(partner):
        return
    side = " / ".join(sorted([name, partner])) if partner else name
    event = event.replace("Mixed Team World Cup", "Coupe du monde mixte")
    stage = ROUNDS.get(label.split(", ")[-1], "")
    return dict(data, type="ping", title=side + " — " + " / ".join(sorted(opponents)),
                partner=partner, competition=event, round=("Double" if partner else "Simple") + (" · " + stage if stage else ""),
                score=f"{score[0]}–{score[1]}", outcome="Victoire" if final[1] == "W" else "Défaite",
                games=games(text(cells[3].select_one(".pl-sub")), score))


def parse_player(html, name, today):
    soup = BeautifulSoup(html, "html.parser", from_encoding="utf-8")
    if name not in text(soup.select_one("h1")):
        raise ValueError("Identité du joueur non confirmée")
    matches = [item for row in soup.select("table.pl-matches tbody tr") if (item := match(row, name, today))]
    if not any(item["type"] == "ping" for item in matches):
        raise ValueError("Historique introuvable")
    data = dict(checked=today.isoformat(), matches=matches, source=profile(name))
    for table in soup.select("table.pl-table"):
        if [text(h) for h in table.select("thead th")][:4] != ["Year", "Singles", "Won-lost", "Win %"]:
            continue
        row = table.select_one("tbody tr")
        if not row:
            continue
        entry = [text(c) for c in row.select("th, td")]
        if len(entry) < 5 or not re.fullmatch(r"\d{4} \d+ \d+-\d+ \d+% \d+", " ".join(entry[:5])):
            continue
        won, lost = map(int, entry[2].split("-"))
        if won + lost == int(entry[1]) and int(entry[0]) <= today.year:
            data["season"] = dict(year=entry[0], won=won, lost=lost, titles=int(entry[4]), rate=entry[3])
        break
    return data


def download(name):
    res = requests.get(profile(name), headers={"User-Agent": "LEpique/1.0 (table tennis results)"}, timeout=(5, 15))
    res.raise_for_status()
    return res.content


def key(m):
    return m["date"], m.get("title"), m.get("home"), m.get("away"), m["competition"], m.get("round")


def refresh(today, path=OUTPUT, loader=download):
    previous = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    output = dict(previous)
    for name in PLAYERS:
        try:
            fresh = parse_player(loader(name), name, today)
        except (requests.RequestException, ValueError) as error:
            print(name, "Relevé conservé", type(error).__name__)
            continue
        # Eleven fait tourner les derniers matchs. Conserver un an de résultats connus,
        # mais retirer les anciennes annonces si le club décale un match.
        past = [m for m in previous.get(name, {}).get("matches", []) if m["status"] == "Terminé"
                and m["date"] >= (today - timedelta(days=366)).isoformat()]
        unique = {key(m): m for m in past + fresh["matches"]}
        fresh["matches"] = sorted(unique.values(), key=lambda m: m["date"], reverse=True)
        output[name] = fresh
        print(name, len(fresh["matches"]), "rencontres")
    if output:
        path.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return output


if __name__ == "__main__":
    refresh(datetime.now(timezone.utc).date())
