# Monta GIFs e tiras de quadros (antes/depois) a partir de frames/<tag>/ e log.json.
# Uso: python3 evidence.py <saída> <tag>...
import json, subprocess, sys
from pathlib import Path

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
root = Path(__file__).parent / "frames"

for tag in sys.argv[2:]:
    log = json.loads((root / tag / "log.json").read_text())
    labelled = []
    for s in log:
        state = "panel open" if s["open"] else "panel CLOSED"
        text = f"{s['step']}. {s['label']}\n{state} - focus {s['active']} - progress {s['progress']}"
        dst = out / f".{tag}-{s['step']:02d}.png"
        subprocess.run([
            "magick", str(root / tag / f"{s['step']:02d}.png"), "-resize", "390x",
            "-gravity", "north", "-background", "#171A17", "-fill", "white",
            "-font", "Liberation-Sans", "-pointsize", "11", "-splice", "0x44",
            "-annotate", "+0+6", text, str(dst)], check=True)
        labelled.append(str(dst))
    subprocess.run(["magick", "-delay", "120", "-loop", "0", *labelled,
                    "-layers", "Optimize", str(out / f"{tag}.gif")], check=True)
    subprocess.run(["magick", "montage", *labelled, "-tile", f"{len(labelled)}x1",
                    "-geometry", "+4+0", "-background", "#171A17", "-resize", "50%",
                    "-quality", "82", str(out / f"{tag}-strip.jpg")], check=True)
    for f in labelled:
        Path(f).unlink()
    print(tag, "ok")
