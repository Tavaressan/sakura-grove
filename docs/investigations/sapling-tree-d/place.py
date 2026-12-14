# Para cada rotação (yaw) da D: folgas do galho Tanabata, do galhinho do gesto e do personagem.
import json, sys, numpy as np
sk = json.load(open(sys.argv[1]))
SAK = np.array([3.4, 0, -2.6])
LIMB = np.array([SAK + (0.2, 1.72, -0.06), (3.74, 2.04, -3.15), (3.93, 2.22, -3.8), (4.2, 2.3, -4.45), (4.52, 2.31, -4.93), (4.85, 2.29, -5.14),
    (5.1, 2.268, -5.2), (5.3, 2.262, -5.21), (5.55, 2.262, -5.19), (5.8, 2.247, -5.2), (6.05, 2.245, -5.25), (6.28, 2.222, -5.31), (6.5, 2.215, -5.38)])
def dense(p, step=0.03):
    out = [p[0]]
    for a, b in zip(p[:-1], p[1:]):
        n = max(1, int(np.linalg.norm(b - a) / step)); out += [a + (b - a) * t for t in np.linspace(0, 1, n + 1)[1:]]
    return np.array(out)
limb = dense(LIMB)[8:]  # sem o trecho que sai do tronco
LOW = dense(np.array([(2.68, 2.42, -2.55), (2.64, 2.66, -2.2), (2.52, 2.7, -1.82), (2.36, 2.62, -1.48), (2.16, 2.42, -1.18), (1.9, 2.07, -0.92), (1.63, 1.64, -0.71)]))
FACE = np.array([1.63, 1.64, -0.71]); CHAR = np.array([1.45, 0.02, -0.45])
curves = sk["curves"]
P0 = np.concatenate([np.array(c["p"]) for c in curves]); R = np.concatenate([np.array(c["r"]) for c in curves])
cid = np.concatenate([[i] * len(c["p"]) for i, c in enumerate(curves)])
trunk = np.array(curves[0]["p"]); tr = np.array(curves[0]["r"])
y = np.interp(1.72, trunk[:, 1], np.arange(len(trunk)))
print("trunk: height of first point", trunk[0], "radius base", tr[0], "radius at 1.72 m ~", np.interp(1.72, trunk[:, 1], tr),
      "axis at 1.72 m", np.round([np.interp(1.72, trunk[:, 1], trunk[:, i]) for i in (0, 2)], 3), "trunk top", np.round(trunk[-1], 2))
rows = []
for yaw in range(0, 360, 5):
    a = np.radians(yaw); c, s = np.cos(a), np.sin(a)
    Rm = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    ax = np.array([np.interp(1.72, trunk[:, 1], trunk[:, i]) for i in (0, 2)])
    axr = Rm[[0, 2]][:, [0, 2]] @ ax
    # O tronco passa pela raiz do galho Tanabata a 1,72 m: a base anda o que for preciso.
    base = SAK + np.array([0.2 - axr[0], 0, -0.06 - axr[1]])
    P = P0 @ Rm.T + base
    thick = R > 0.006
    d_limb = np.min(np.linalg.norm(P[thick][:, None] - limb[None], axis=2) - R[thick][:, None])
    # galhinho do gesto: a raiz encosta num galho da D? e o resto, folga
    d_root = np.min(np.linalg.norm(P - LOW[0], axis=1) - R)
    d_low = np.min(np.linalg.norm(P[thick][:, None] - LOW[10:][None], axis=2) - R[thick][:, None])
    d_face = np.min(np.linalg.norm(P - FACE, axis=1))  # ponta da D mais perto do rosto do gesto
    h = np.hypot(P[:, 0] - CHAR[0], P[:, 2] - CHAR[2]); low = P[:, 1] < 1.95
    d_char = np.min(h[low]) if low.any() else 9
    rows.append((yaw, np.round(base[[0, 2]], 2).tolist(), round(d_limb, 3), round(d_root, 3), round(d_low, 3), round(d_face, 3), round(d_char, 3)))
print("yaw  base  folga_Tanabata  raiz_gesto  folga_gesto  ponta_mais_perto_do_rosto  folga_personagem(<1.95m)")
for r in rows: print(*r, sep="\t")
print("\nraiz do galho Tanabata: distância à superfície do tronco da D a 1,72 m (negativo = dentro)")
ax = np.array([np.interp(1.72, trunk[:, 1], trunk[:, i]) for i in (0, 2)]); rt = np.interp(1.72, trunk[:, 1], tr)
for yaw in (0, 10, 15, 20, 25, 35, 40, 70, 100, 150, 200, 255, 300, 330):
    a = np.radians(yaw); c, s = np.cos(a), np.sin(a)
    x, z = c * ax[0] + s * ax[1], -s * ax[0] + c * ax[1]
    print(yaw, round(float(np.hypot(0.2 - x, -0.06 - z) - rt), 3))
