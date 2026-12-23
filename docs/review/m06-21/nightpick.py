"""Issue #192: the night cameras of nightsearch.ts that pass every check, nearest to today's first.

A camera passes when, on every screen of its group (the desktop, or the two phones), the stars fit, no name of
today's sky is lost, the ume and the right-hand tree touch no star button or name, no point of the ume is in the
header's name, no other tree of the grove touches more star buttons or names than under today's camera (the far
tree line touches a few today), he is whole on the screen and above the introduction's card (".constellations-intro", measured: its top at 748.8,
692.8 and 488.8 px, 15 px kept), and the camera
is over 3.4 m and outside the canopies of horizonTravel.test.ts's NEAR_TREES. "Nearest" adds the
metres the camera moves to the degrees it turns (yaw and pitch) against today's pose.

    python3 nightpick.py <wide|narrow> <rows.jsonl> ... [--top N]
"""

import json
import math
import sys

args = [a for a in sys.argv[1:] if not a.startswith("--")]
top = int(sys.argv[sys.argv.index("--top") + 1]) if "--top" in sys.argv else 10
which, files = args[0], [a for a in args[1:] if not a.isdigit()]
SCREENS = {"wide": {"d": (1440, 900)}, "narrow": {"p": (390, 844), "s": (360, 640)}}[which]
# Today's #constellations camera (waypoints.ts): position, yaw and pitch of the aim.
# The introduction's card at #constellations (left, top, right), measured in the page.
CARD = {"d": (536.5, 748.8, 888.5), "p": (19, 692.8, 371), "s": (16, 488.8, 344)}
TODAY = {"wide": ([12.6, 3.9, -1.2], -13.19, -5.65), "narrow": ([12.6, 3.9, -1.2], -13.19, 5.21)}[which]

rows = [json.loads(line) for f in files for line in open(f) if '"today"' not in line]
VP = {"d": "desktop", "p": "phone", "s": "small"}
today_others = next((json.loads(line)["todayOthers"] for f in files for line in open(f) if '"todayOthers"' in line), {})


def more_than_today(v, others):
    base = today_others.get(VP[v], {})
    return any(n > m for kind, hits in others.items() for n, m in zip(hits, base.get(kind, [0, 0])))


def passes(r):
    if r["pos"][1] <= 3.4 or r.get("canopy", 0) < 0:
        return False
    for v, (w, h) in SCREENS.items():
        if not r[f"{v}fits"] or r[f"{v}lost"] or r[f"{v}ume"] != [0, 0] or r[f"{v}tree"] != [0, 0] or r[f"{v}hdr"] or more_than_today(v, r.get(f"{v}others", {})):
            return False
        if any(e is None or not (0 <= e[0] <= w and 0 <= e[1] <= h) for e in r[f"{v}him"]):
            return False
        left, top, right = CARD[v]
        if any(left <= e[0] <= right and e[1] > top - 15 for e in r[f"{v}him"]):
            return False
    return True


def distance(r):
    p, yaw, pitch = TODAY
    return math.dist(r["pos"], p) + abs(r["yaw"] - yaw) + abs(r["pitch"] - pitch)


good = sorted(filter(passes, rows), key=distance)
print(json.dumps({"rows": len(rows), "pass": len(good)}))
for r in good[:top]:
    print(json.dumps({"move": round(distance(r), 2), **{k: r[k] for k in ("pos", "yaw", "pitch", "floor", "target")},
                      **{f"{v}him": r[f"{v}him"] for v in SCREENS}, **{f"{v}names": r[f"{v}names"] for v in SCREENS}}))
