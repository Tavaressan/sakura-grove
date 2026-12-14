# Esqueleto da D a 6 m em coordenadas da cena (Y para cima), tronco na origem, sem rotação.
import sys, json
sys.dont_write_bytecode = True
a = sys.argv[sys.argv.index("--") + 1 :]
sys.path.insert(0, a[0])
import bpy, numpy as np
import sapling as S
S.load(); S.clear(); S.make(scale=6.0, scaleV=6.0 * 3 / 13)
c = bpy.data.objects["tree_curves"].data
P = np.array([p.position[:] for p in c.points]); R = np.array([p.radius for p in c.points])
out = []
for cv in c.curves:
    s = slice(cv.first_point_index, cv.first_point_index + cv.points_length)
    p = P[s]; out.append({"p": np.round(np.c_[p[:, 0], p[:, 2], -p[:, 1]], 4).tolist(), "r": np.round(R[s], 4).tolist()})
json.dump({"height": bpy.data.objects["tree"].dimensions[2], "curves": out}, open(a[1], "w"))
print("RESULT", len(out))
