"""Monta jobs de captura: python3 jobs.py <out.json> <name>=<camj json or ''> ...
Celular e tela pequena, #constellations: <name>-c-<p|s>-ui (com o texto), <name>-c-<p|s> (só a cena) e, para nomes
terminados em 0, a mesma câmera sem a ameixeira (base da cobertura). Nome 'today': a página sem parâmetros."""
import json, sys, urllib.parse
out, *pairs = sys.argv[1:]
jobs = []
for p in pairs:
    name, cam = p.split("=", 1)
    camq = f"camj={urllib.parse.quote(cam)}" if cam else ""
    if name == "today":
        q = ""
    elif name.endswith("0"):
        q = camq
    else:
        q = "ume=9.2,-7.6,1.6,210&umeglb=v1a" + ("&" + camq if camq else "")
    for vp, v in (("phone", "p"), ("small", "s")):
        if not name.endswith("0"):
            jobs.append({"name": f"{name}-c-{v}-ui", "site": "proto", "query": q, "vp": vp, "hash": "constellations", "ui": True})
            jobs.append({"name": f"{name}-c-{v}-txt", "site": "proto", "query": q, "vp": vp, "hash": "constellations", "textOff": True})
        jobs.append({"name": f"{name}-c-{v}", "site": "proto", "query": q, "vp": vp, "hash": "constellations"})
json.dump(jobs, open(out, "w"), indent=1)
