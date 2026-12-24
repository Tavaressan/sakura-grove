import json, sys, numpy as np
# variants.json: as poses de cada variante quadro a quadro (posições das mãos e dedos), do probe no Blender
d = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "variants.json")); fps = 24
res = {}
for name, rows in d.items():
    r = {}
    for q in ("qL", "qR"):
        Q = np.array([x[q] for x in rows])
        def ang(a, b):  # ângulo entre quatérnios (w, x, y, z), estável perto de zero
            wq = a[...,0]*b[...,0] + np.sum(a[...,1:]*b[...,1:], axis=-1)
            v = a[...,0,None]*b[...,1:] - b[...,0,None]*a[...,1:] - np.cross(a[...,1:], b[...,1:])
            return 2*np.degrees(np.arctan2(np.linalg.norm(v, axis=-1), np.abs(wq)))
        seam = float(ang(Q[0], Q[-1]))
        Q = Q[:-1]
        w = ang(Q, np.roll(Q,-1,0))*fps
        aw = (np.roll(w,-1)-w)*fps
        jw = (np.roll(aw,-1)-aw)*fps
        r[q] = dict(seam_deg=round(seam,3), speed_max=round(w.max(),1), speed_mean=round(w.mean(),1), stopped_pct=round(100*np.mean(w<1.0)), accel_max=round(np.abs(aw).max()), jerk_p99=round(np.percentile(np.abs(jw),99)))
    for k in ("LeftIndex3",):
        p = np.array([x[k] for x in rows])[:-1]
        v = (np.roll(p,-1,0)-p)*fps; a = (np.roll(v,-1,0)-v)*fps; j=(np.roll(a,-1,0)-a)*fps
        r[k] = dict(speed_max_cm=round(100*np.linalg.norm(v,axis=1).max(),1), stopped_pct=round(100*np.mean(np.linalg.norm(v,axis=1)<0.005)), accel_max=round(np.linalg.norm(a,axis=1).max(),3), jerk_p99=round(np.percentile(np.linalg.norm(j,axis=1),99),2))
    F = np.array([x["fL"] for x in rows])[:-1]  # (n,5,4)
    fv = np.abs(np.diff(F[:,1:,1:], axis=0)).max(axis=(1,2))*fps
    r["fingers"] = dict(curl_range_deg=round(float((F[:,1:,1:].max(0)-F[:,1:,1:].min(0)).max()),1), curl_speed_max=round(float(fv.max()),1), still_pct=round(100*float(np.mean(fv<0.5))))
    res[name] = r
    print(name, json.dumps(r))
json.dump(res, open("metrics.json","w"), indent=1)
