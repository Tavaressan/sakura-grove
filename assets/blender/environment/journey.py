"""O caminho da câmera pela jornada inteira, como a página o amostra, para os scripts de build (#143).

Cópia de src/components/experience/camera/waypoints.ts (WAYPOINTS, NARROW_ASPECT, JOURNEY_LENGTH) e de
sampleJourney e cameraFov em camera/interpolate.ts: mude junto. Espaço da cena.
"""

import math

import numpy as np

CHARACTER_POSITION = np.array([1.45, 0.02, -0.45])
CHARACTER_FACING_Y = 2.4
JOURNEY_LENGTH = 1500
NARROW_ASPECT = 1.4


def beside_character(ahead, right, up):
    s, c = math.sin(CHARACTER_FACING_Y), math.cos(CHARACTER_FACING_Y)
    p = CHARACTER_POSITION
    return [p[0] + ahead * s - right * c, p[1] + up, p[2] + ahead * c + right * s]


def scrolled(svh):
    return svh / (JOURNEY_LENGTH - 100)


M03_SHARE = scrolled(560)

WAYPOINTS = [
    dict(id="arrival", at=0, hold=0, position=beside_character(-4.4, 1.7, 1.7), target=beside_character(0.1, -0.35, 1.7), fov=44,
         narrow=dict(position=beside_character(-5.3, 2, 1.7), target=beside_character(0.6, 0, 0.8), fov=57, minHfov=35)),
    dict(id="grove", at=0.27 * M03_SHARE, hold=0.0525 * M03_SHARE, position=beside_character(-3.8, 4.4, 1.9), target=beside_character(1.2, 0, 1.9), fov=42, minHfov=34),
    dict(id="profile", at=0.54 * M03_SHARE, hold=0.0525 * M03_SHARE, position=beside_character(0.25, 1.6, 1.62), target=beside_character(0.55, 0, 1.52), fov=40,
         narrow=dict(position=beside_character(0.1, 1.45, 1.6), target=beside_character(0.15, 0, 1.47), minHfov=34)),
    dict(id="wishes", at=0.75 * M03_SHARE, hold=0.07 * M03_SHARE, position=[4.715, 2.25, -3.13], via=[2, 4.5, 8], target=[4.941, 2.21, -4.41], fov=30, minHfov=29.5),
    dict(id="companion", at=M03_SHARE, hold=0, position=[5.431, 2.48, -3.735], target=[5.655, 2.455, -4.315], fov=30,
         narrow=dict(position=[5.209, 2.385, -3.398], target=[5.576, 2.364, -4.329])),
    dict(id="katawaredoki", at=M03_SHARE + scrolled(140), hold=scrolled(40), position=[11.7, 3.15, -2.7], via=[5, 5, 4], target=[10.9, 4.0, -14], fov=46, minHfov=44,
         narrow=dict(position=[11.6, 3.1, -2.2], target=[9.6, 4.6, -14], fov=62)),
    dict(id="constellations", at=scrolled(980), hold=0, position=[16.4, 2.9, -15.8], via=[15, 5, -8], target=[7.54, 7.52, -15.49],
         fov=76, minHfov=62, narrow=dict(position=[14.65, 6, -11.2], via=[14.6, 5, -5], target=[5.67, 10.07, -9.54], fov=82, minHfov=58)),
    dict(id="night-sky", at=scrolled(1120), hold=scrolled(110), position=[13.2, 5.2, -12.6], target=[3.2, 12.4, -12.4],
         fov=64, minHfov=50, narrow=dict(position=[13.6, 5.4, -12.8], target=[3.6, 13.6, -12.6], fov=72, minHfov=44)),
    dict(id="horizon", at=1, hold=0, position=[10.72, 3.6, -10.06], via=[13.2, 3.8, -13.6], target=[11.23, 3.7, -7.33], targetVia=[8, 15, 5],
         fov=32, minHfov=30, narrow=dict(position=[10.9, 3.45, -10.2], via=[13.6, 3.8, -14], target=[10.62, 2.9, -7.5], targetVia=[8, 16, 5],
                                         fov=50, minHfov=24)),
]


def waypoints_for(aspect):
    return [{**w, **w.get("narrow", {})} for w in WAYPOINTS] if aspect < NARROW_ASPECT else WAYPOINTS


def ease(t):
    return 4 * t**3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_from_top(t):
    """A saída da abertura anda com a rolagem desde o primeiro pixel (camera/interpolate.ts)."""
    return t * (1 + t * (1 - t))


def sample(progress, waypoints):
    """Posição, alvo, fov vertical, piso do fov horizontal e o trecho: o id do waypoint enquanto a câmera
    descansa nele, `a>b` no caminho de a para b."""
    p = min(1.0, max(0.0, progress))
    a = b = waypoints[0]
    t = 0.0
    for i in range(len(waypoints) - 1):
        w, nxt = waypoints[i], waypoints[i + 1]
        start = w["at"] + w["hold"]
        if p <= start:
            a = b = w
            break
        if p < nxt["at"]:
            a, b, t = w, nxt, (ease if i else ease_from_top)((p - start) / (nxt["at"] - start))
            break
        a = b = nxt
    p0, p1, t0, t1 = (np.array(x, dtype=float) for x in (a["position"], b["position"], a["target"], b["target"]))
    via = b.get("via") if a is not b else None
    if via is not None:
        via = np.array(via, dtype=float)
        position = (p0 + (via - p0) * t) * (1 - t) + (via + (p1 - via) * t) * t
    else:
        position = p0 + (p1 - p0) * t
    fov = a["fov"] + (b["fov"] - a["fov"]) * t
    floor = a.get("minHfov", 0) + (b.get("minHfov", 0) - a.get("minHfov", 0)) * t
    # O alvo também curva, por `targetVia` (a virada da alvorada do #165).
    target_via = b.get("targetVia") if a is not b else None
    if target_via is not None:
        target_via = np.array(target_via, dtype=float)
        target = (t0 + (target_via - t0) * t) * (1 - t) + (target_via + (t1 - target_via) * t) * t
    else:
        target = t0 + (t1 - t0) * t
    return position, target, fov, floor, a["id"] if a is b else f"{a['id']}>{b['id']}"


def vertical_fov(fov, floor, aspect):
    if floor > 0:
        return max(fov, math.degrees(2 * math.atan(math.tan(math.radians(floor) / 2) / aspect)))
    return fov


def largest_on_screen(centers, radii, width, height, pixel_ratio, samples=20000):
    """Para cada esfera (centro, raio), o maior raio que ela tem na tela, em pixels do aparelho, pela
    jornada inteira (`samples` + 1 passos iguais de progresso), e o trecho onde o tem. Só conta enquanto
    alguma parte dela está no quadro e além do plano próximo (0,1 m)."""
    aspect = width / height
    waypoints = waypoints_for(aspect)
    poses = [sample(p, waypoints) for p in np.linspace(0, 1, samples + 1)]
    position = np.array([s[0] for s in poses])
    ahead = np.array([s[1] for s in poses]) - position
    ahead /= np.linalg.norm(ahead, axis=1, keepdims=True)
    right = np.cross(ahead, [0, 1, 0])
    right /= np.linalg.norm(right, axis=1, keepdims=True)
    up = np.cross(right, ahead)
    ty = np.tan(np.radians([vertical_fov(s[2], s[3], aspect) for s in poses]) / 2)
    tx = ty * aspect
    focal = height / 2 / ty * pixel_ratio
    best, when = np.zeros(len(centers)), np.zeros(len(centers), dtype=int)
    for k in range(0, len(poses), 1000):
        s = slice(k, k + 1000)
        rel = centers[None] - position[s, None]
        z = np.einsum("snk,sk->sn", rel, ahead[s])
        x = np.abs(np.einsum("snk,sk->sn", rel, right[s])) - radii[None]
        y = np.abs(np.einsum("snk,sk->sn", rel, up[s])) - radii[None]
        seen = (z > 0.1) & (x < z * tx[s, None]) & (y < z * ty[s, None])
        px = np.where(seen, radii[None] / np.maximum(z, 1e-6) * focal[s, None], 0)
        i = px.argmax(0)
        top = px[i, np.arange(len(centers))]
        better = top > best
        best[better], when[better] = top[better], (i + k)[better]
    return best, [poses[i][4] for i in when]
