# Bytes em gzip do que a página inicial carrega (HTML, CSS, JS referenciados no index.html)
# e dos chunks que só o som carrega. Uso: python3 bytes.py <out dir> [<string do engine>]
import gzip, re, sys, os, json
out = sys.argv[1]
html = open(f"{out}/index.html", encoding="utf8").read()
refs = sorted(set(re.findall(r'(?:src|href)="(/_next/static/[^"]+\.(?:js|css))"', html)))
def gz(path):
    return len(gzip.compress(open(path, "rb").read(), 9))
first = {"index.html": gz(f"{out}/index.html")}
for r in refs:
    first[r] = gz(out + r)
res = {"first_total": sum(first.values()), "first_files": len(first)}
if len(sys.argv) > 2:
    needle = sys.argv[2]
    hits = []
    for root, _, files in os.walk(f"{out}/_next/static/chunks"):
        for f in files:
            p = os.path.join(root, f)
            if f.endswith(".js") and needle in open(p, encoding="utf8", errors="ignore").read():
                hits.append((p.replace(out, ""), gz(p), p.replace(out, "") in first))
    res["engine_chunks"] = hits
print(json.dumps(res, indent=1))
