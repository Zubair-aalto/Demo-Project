"""Independent check of build/puzzles.json: every word exactly once, in an allowed direction; no rude words in filler."""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).parent
data = json.loads((HERE / "build/puzzles.json").read_text())
D = {"E": (0, 1), "S": (1, 0), "SE": (1, 1), "NE": (-1, 1), "W": (0, -1), "N": (-1, 0), "NW": (-1, -1), "SW": (1, -1)}
BAD = ["FUCK","SHIT","CUNT","COCK","DICK","PISS","TWAT","SLUT","WHORE","FAG","NIGG","BITCH","RAPE","PORN","TITS",
       "CRAP","ARSE","PENIS","SEX","ANUS","BOOB","NAZI","FART","KIKE","SPIC","HELL","DAMN","KILL","DIE","POO"]
errors = 0
assert len(data) == 100
for p in data:
    g = p["grid"]; n = len(g)
    assert n == 15 and all(len(r) == 15 and r.isalpha() and r.isupper() for r in g)
    wordcells = set()
    for w in p["words"]:
        k = re.sub(r"[^A-Z]", "", w)
        hits = []
        for r in range(n):
            for c in range(n):
                for name, (dr, dc) in D.items():
                    cells = [(r + dr * i, c + dc * i) for i in range(len(k))]
                    if all(0 <= a < n and 0 <= b < n for a, b in cells) and "".join(g[a][b] for a, b in cells) == k:
                        hits.append((frozenset(cells), name, cells))
        uniq = {h[0] for h in hits}
        if len(uniq) != 1:
            print("COUNT", p["n"], w, len(uniq)); errors += 1; continue
        dirs = {h[1] for h in hits}
        if not dirs & set(p["dirs"]):
            print("DIR", p["n"], w, dirs); errors += 1
        wordcells |= set(hits[0][2])
    for r in range(n):
        for c in range(n):
            for dr, dc in D.values():
                for b in BAD:
                    cells = [(r + dr * i, c + dc * i) for i in range(len(b))]
                    if all(0 <= a < n and 0 <= x < n for a, x in cells) and "".join(g[a][x] for a, x in cells) == b:
                        if not set(cells) <= wordcells:
                            print("BAD", p["n"], b); errors += 1
levels = [p["level"] for p in data]
print("puzzles", len(data), "easy/med/hard", levels.count("Easy"), levels.count("Medium"), levels.count("Hard"),
      "words", sum(len(p["words"]) for p in data), "errors", errors)
sys.exit(1 if errors else 0)
