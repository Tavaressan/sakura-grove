import csv, sys
rows = list(csv.DictReader(open(sys.argv[1])))
LIM = {  # degrees; sources in REVIEW.md
    "wrist_flex": (-66.7, 74.0),      # extension, flexion: Lendner et al. 2019, goniometer means
    "wrist_radial": (-39.4, 28.8),    # ulnar, radial
    "pronation": (-85.0, 76.9),       # supination, pronation: Soucie et al. 2011, men 20-44
}
keys = ["elbow_flex", "forearm_twist", "wrist_axial", "pronation", "wrist_flex", "wrist_radial", "humeral_internal"]
for clip in dict.fromkeys(r["clip"] for r in rows):
    R = [r for r in rows if r["clip"] == clip]
    print(f"== {clip} ({len(R)} frames)")
    for side in ("Left", "Right"):
        for k in keys:
            v = [(float(r[f"{side}_{k}"]), int(r["frame"])) for r in R]
            lo, hi = min(v), max(v)
            flag = ""
            if k in LIM:
                out = [f for x, f in v if not LIM[k][0] <= x <= LIM[k][1]]
                if out:
                    flag = f"  OUT {len(out)} frames {out[0]}-{out[-1]}"
            print(f"  {side:5} {k:17} min {lo[0]:8.1f} @{lo[1]:3}  max {hi[0]:8.1f} @{hi[1]:3}{flag}")
        if f"{side}_hand_inside" in R[0]:
            for part in ("hand", "forearm"):
                bad = [(int(r["frame"]), int(r[f"{side}_{part}_inside"]), float(r[f"{side}_{part}_depth_mm"])) for r in R if int(r[f"{side}_{part}_inside"])]
                if bad:
                    worst = max(bad, key=lambda b: b[2])
                    print(f"  {side:5} {part} inside torso: {len(bad)} frames ({bad[0][0]}-{bad[-1][0]}), worst frame {worst[0]}: {worst[1]} verts, {worst[2]} mm")
                else:
                    print(f"  {side:5} {part} inside torso: none")
