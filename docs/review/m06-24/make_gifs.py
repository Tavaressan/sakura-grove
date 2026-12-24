# Junta os quadros da chegada (capture.mjs, arrive) num GIF por tela: hoje e as câmeras lado a lado, com rótulo.
import json, os, subprocess, sys
W = os.environ.get("W", os.path.dirname(os.path.abspath(__file__)))  # onde capture.mjs gravou gif/
FONT = "/usr/share/fonts/noto/NotoSans-Bold.ttf"
res = json.load(open(f"{W}/gif/results.json"))
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
TILE = {"d": (560, 350), "p": (234, 506), "s": (216, 384)}
LABEL = {"today": "hoje", "c1": "C1 perfil próximo", "c2": "C2 mais perto", "c3": "C3 meio corpo"}
for vp, (tw, th) in TILE.items():
    inputs, filters = [], []
    names = ["today", "c1", "c2", "c3"]
    for i, n in enumerate(names):
        job = f"arr-{n}-{vp}"
        times = res[job]["times"]
        d = f"{W}/gif/{job}"
        lst = f"{d}/list.txt"
        with open(lst, "w") as f:
            for k, t in enumerate(times):
                nxt = times[k + 1] if k + 1 < len(times) else t + 100
                f.write(f"file '{d}/{k:04d}.jpg'\nduration {(nxt - t) / 1000:.3f}\n")
            f.write(f"file '{d}/{len(times) - 1:04d}.jpg'\n")
        inputs += ["-f", "concat", "-safe", "0", "-i", lst]
        size = 13 if vp != "d" else 18
        filters.append(f"[{i}]fps=10,scale={tw}:{th}:flags=lanczos,drawtext=fontfile={FONT}:text='{LABEL[n]}':x=8:y=h-th-10:fontsize={size}:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=5,trim=duration=7,setpts=PTS-STARTPTS[v{i}]")
    if vp == "d":
        stack = "[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0[g]"
    else:
        stack = "[v0][v1][v2][v3]hstack=inputs=4[g]"
    fc = ";".join(filters) + ";" + stack + ";[g]split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle"
    gif = f"{out}/arrival-{ {'d': '1440', 'p': '390', 's': '360'}[vp] }.gif"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *inputs, "-filter_complex", fc, "-loop", "0", gif], check=True)
    print(gif, os.path.getsize(gif) // 1024, "KB")
