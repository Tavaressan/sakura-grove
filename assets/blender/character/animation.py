"""The four animation clips of the character: poses over time, baked to actions.

Nothing is keyed by hand. Each clip is a function of time that returns a pose; the
legs, and the hands when they touch something, are solved with two-bone IK (Blender's
own IK does not work on this rig). Everything here is in the axes of the GLB: meters,
X = the subject's left, Y = up, Z = forward. Angles are degrees, with the signs of
rig.py.

POSE-nnn are logical IDs of docs/references/reference-matrix.md. `Walk` and
`LyingDown` have no photograph behind them: they are interpretation.
"""

import functools
import math

import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

import rig

FPS = 24
WALK_PERIOD, WALK_SPEED = 1.2, 0.8  # s, m/s: the speed at which the feet do not slide
# These two clips play once up to this time (s) and then repeat the rest.
# Keep in sync with src/components/experience/scene/characterAnimator.ts.
LOOK_HOLD, LIE_HOLD = 2.6, 9.0
DURATION = {"Idle": 24.0, "Walk": WALK_PERIOD, "LookAtSakura": LOOK_HOLD + 10.0, "LyingDown": LIE_HOLD + 10.0}


def glb(v):
    """From Blender's axes (rig.py) to those of the GLB."""
    x, y, z = v
    return Vector((x, z, -y))


JOINT = {n: glb(p) for n, (_, p) in rig.BONES.items()}
PARENT = {n: p for n, (p, _) in rig.BONES.items()}
ANKLE = {n: JOINT[f"{n}Foot"] for n, _ in rig.SIDES}
BALL = {n: JOINT[f"{n}Toes"] for n, _ in rig.SIDES}
HEEL = {n: Vector((ANKLE[n].x, 0.0, -0.070)) for n, _ in rig.SIDES}
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


# --- curves ---------------------------------------------------------------------


def ease(t, a, b):
    u = min(max((t - a) / (b - a), 0.0), 1.0)
    return u * u * u * (u * (6 * u - 15) + 10)


def track(t, *keys):
    """Value at `t` of (time, value) keys: monotone cubic, at rest at both ends."""
    ts = np.array([k[0] for k in keys], float)
    vs = np.array([np.atleast_1d(k[1]) for k in keys], float)
    h = np.diff(ts)
    d = np.diff(vs, axis=0) / h[:, None]
    m = np.zeros_like(vs)
    for i in range(1, len(ts) - 1):
        a, b = d[i - 1], d[i]
        with np.errstate(divide="ignore", invalid="ignore"):
            m[i] = np.where(a * b > 0, 2 * a * b / (a + b), 0)
    q = min(max(t, ts[0]), ts[-1])
    i = min(int(np.searchsorted(ts, q, side="right")) - 1, len(h) - 1)
    u = (q - ts[i]) / h[i]
    v = (vs[i] * (1 + 2 * u) * (1 - u) ** 2 + m[i] * h[i] * u * (1 - u) ** 2
         + vs[i + 1] * u * u * (3 - 2 * u) + m[i + 1] * h[i] * u * u * (u - 1))
    return float(v[0]) if len(v) == 1 else v


def blink(t, *times):
    """0 = open, 1 = closed: quick down, a moment shut, slower up."""
    return max(ease(t, b, b + 0.10) * (1 - ease(t, b + 0.16, b + 0.40)) for b in times)


LIDS_REST = 0.25
ON_FLOWER = (4, 3)  # o olhar, em relação à cabeça, enquanto o dedo está na flor


def saccade(t, *keys):
    """Os olhos saltam de um ponto ao outro, em vez de deslizar: (tempo, valor), parados entre as chaves."""
    v = np.atleast_1d(np.array(keys[0][1], float))
    for at, to in keys[1:]:
        v = v + (np.atleast_1d(np.array(to, float)) - v) * ease(t, at, at + 0.09)
    return float(v[0]) if len(v) == 1 else v


def breath(t, period):
    """0 = out, 1 = in: in a little faster than out."""
    a = 2 * math.pi * t / period
    return 0.5 - 0.5 * math.cos(a + 0.35 * math.sin(a))


def loop(f, period, harmonics=8, n=480):
    """`f`, periódica em [0, period), como soma de harmônicos (com o fator de Lanczos, sem ondulação):
    contínua em todas as derivadas, também na emenda do loop. Para curvas de `track` que não devem parar
    em cada chave."""
    k = np.arange(harmonics + 1)
    vals = np.array([np.atleast_1d(f(t)) for t in np.arange(n) / n * period], float)
    c = np.fft.rfft(vals, axis=0)[: harmonics + 1] / n * np.sinc(k / (harmonics + 1))[:, None]
    c[1:] *= 2

    def g(t):
        v = np.real(np.exp(2j * math.pi * k * (t % period) / period) @ c)
        return float(v[0]) if len(v) == 1 else v
    return g


# --- pose -----------------------------------------------------------------------


def quat(degrees):
    return Euler([math.radians(a) for a in degrees]).to_quaternion()


def basis(u, hinge):
    u = u.normalized()
    h = (hinge - u * hinge.dot(u)).normalized()
    return Matrix((u, h, u.cross(h))).transposed()


def turn(a1, b1, a2, b2):
    """Rotation that takes direction a1 to a2 and, as near as possible, b1 to b2."""
    return (basis(a2, b2) @ basis(a1, b1).transposed()).to_quaternion()


def shape(thumb, index, middle, ring, little):
    """How a hand is closed, in degrees. Fingers: lean toward the thumb, then each joint.
    Thumb: away from the palm, toward the fingers, then each joint."""
    return np.array((thumb, index, middle, ring, little), float)


# Polegar junto da palma e quase reto: aberto e curvo, a ponta entrava no paletó com as mãos
# pendentes (#198, docs/review/m06-24).
RELAXED = shape((-8, 4, 6, 6), (-3, 17, 26, 12), (-1, 24, 33, 15), (1, 29, 38, 17), (5, 31, 40, 18))
# POSE-001: the index reaches for the blossom, the others fall into the palm in turn.
REACHING = shape((6, 16, 16, 14), (0, 10, 20, 12), (-2, 34, 48, 24), (0, 46, 58, 30), (5, 52, 60, 32))
# The brim between the thumb, below, and the fingers, above.
BRIM = shape((52, 20, 4, 8), (-3, 32, 38, 22), (-1, 34, 42, 24), (2, 34, 44, 25), (6, 36, 45, 26))
# The top of the crown, pinched from above.
CROWN = shape((40, 22, 10, 10), (-3, 22, 20, 8), (-1, 22, 20, 8), (2, 22, 22, 8), (6, 24, 24, 8))
FLAT = shape((22, -6, 6, 4), (5, 2, 10, 4), (1, 0, 10, 4), (-3, 2, 11, 4), (-8, 6, 12, 4))  # weight on the palm
# Polegar rente à mão: aberto para a palma, entrava na barriga (#116).
DRAPED = shape((-20, 4, 6, 4), (2, 8, 14, 8), (0, 10, 18, 9), (-1, 13, 22, 10), (-2, 17, 26, 12))  # on his own body

HAND, FINGER = {}, {}  # side -> its (along, palm) directions; (side, finger) -> its axes at rest
for _side, _s in rig.SIDES:
    _m = rig.hand_frame(_s)
    HAND[_side] = glb(_m[:, 0]), glb(_m[:, 2])
    for _name in rig.DIGITS:
        _along, _palm, _toward = (glb(_m @ v) for v in rig.finger_axes(_name))
        _aside = HAND[_side][1] if _name == "Thumb" else _toward
        FINGER[_side, _name] = _along.cross(_palm), _along.cross(_aside)


class Pose:
    """Local rotations of the bones, plus where the hips and the hat are."""

    def __init__(self):
        self.q = {n: Quaternion() for n in rig.BONES}
        self.hips = Vector()  # offset from the rest position
        self.breast = 0.0  # quanto o peito avança ao respirar, em metros
        self.hat = None  # (position, rotation) in the character's space; None = on the head
        self.hands = {n: np.zeros((5, 4)) for n, _ in rig.SIDES}

    def turn(self, **bones):
        """Add rotations, in degrees."""
        for n, degrees in bones.items():
            self.q[n] = self.q[n] @ quat(degrees)

    def lids(self, closed):
        """0 = bem abertos, 1 = fechados; soltos, os olhos ficam em LIDS_REST."""
        for n, _ in rig.SIDES:
            self.q[f"{n}Lid"] = quat((rig.LID_CLOSED * closed, 0, 0))

    def look(self, yaw, pitch):
        """Para onde os olhos vão, em graus, em relação à cabeça: + é a esquerda dele e para baixo."""
        for n, _ in rig.SIDES:
            self.q[f"{n}Eye"] = quat((float(np.clip(pitch, -12, 14)), float(np.clip(yaw, -15, 15)), 0))

    def express(self, smile=0.0, brow=0.0):
        """Meio sorriso (os cantos da boca e as maçãs sobem e abrem) e sobrancelhas levantadas, de 0 a 1."""
        for n, s in rig.SIDES:
            self.q[f"{n}Mouth"] = quat((-2.6 * smile, 1.6 * smile * s, 0))
            self.q[f"{n}Cheek"] = quat((-2.6 * smile, 1.5 * smile * s, 0))
            self.q[f"{n}Brow"] = quat((-2.4 * brow, 0, 0.8 * brow * s))

    def close(self, side, to, weight=1.0):
        """Bring a hand to a shape. `weight`: one number, or one per finger."""
        hand = self.hands[side]
        hand += (to - hand) * np.reshape(weight, (-1, 1))
        for name, (aside, *joints) in zip(rig.DIGITS, np.radians(hand)):
            curl, lean = FINGER[side, name]
            for i, angle in enumerate(joints):
                self.q[f"{side}{name}{i + 1}"] = Quaternion(curl, angle)
            first = f"{side}{name}1"
            self.q[first] = Quaternion(lean, aside) @ self.q[first]

    def forward(self):
        """Position and rotation of every bone in the character's space."""
        P, G = {}, {}
        for n, parent in PARENT.items():
            if parent is None:
                P[n], G[n] = JOINT[n].copy(), self.q[n].copy()
            else:
                offset = JOINT[n] - JOINT[parent] + (self.hips if n == "Hips" else Vector())
                P[n], G[n] = P[parent] + G[parent] @ offset, G[parent] @ self.q[n]
        return P, G

    def reach(self, upper, lower, end, target, pole, end_turn, weight=1.0):
        """Two-bone IK: bring joint `end` to `target`, bending toward `pole`."""
        if weight <= 0:
            return
        P, G = self.forward()
        v1, v2 = JOINT[lower] - JOINT[upper], JOINT[end] - JOINT[lower]
        l1, l2 = v1.length, v2.length
        a, d = P[upper], target - P[upper]
        dist = min(max(d.length, abs(l1 - l2) + 0.02), (l1 + l2) * 0.9995)
        d.normalize()
        p = (pole - d * pole.dot(d)).normalized()
        c = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)
        mid = a + d * (l1 * c) + p * (l1 * math.sqrt(max(0.0, 1 - c * c)))
        leg = "Leg" in upper
        hinge = p.cross(d) * (1 if leg else -1)
        g1 = turn(v1, X, mid - a, hinge)
        g2 = turn(v2, X, a + d * dist - mid, hinge)
        if not leg:  # the forearm turns with the hand, so the wrist does not wring
            axis, q = v2.normalized(), g2.inverted() @ end_turn
            wring = 2 * math.atan2(Vector(q[1:]).dot(axis), q.w)
            wring = math.radians(90) * math.sin(wring)
            g2 = g2 @ Quaternion(axis, 0.7 * wring)
        local = {upper: G[PARENT[upper]].inverted() @ g1, lower: g1.inverted() @ g2, end: g2.inverted() @ end_turn}
        for n, q in local.items():
            self.q[n] = self.q[n].slerp(q, weight)

    def leg(self, side, ankle, pitch=0.0, yaw=0.0, knee=Z):
        """Place a foot by its ankle; pitch > 0 lifts the heel, yaw > 0 turns it left."""
        foot = Quaternion(Y, math.radians(yaw)) @ Quaternion(X, math.radians(pitch))
        self.reach(f"{side}UpperLeg", f"{side}LowerLeg", f"{side}Foot", ankle, knee, foot)

    def arm(self, side, wrist, elbow, hand, weight=1.0):
        self.reach(f"{side}UpperArm", f"{side}LowerArm", f"{side}Hand", wrist, elbow, hand, weight)


def palm(side, fingers, facing):
    """Rotation of a hand whose fingers point along `fingers` and palm looks at `facing`."""
    return turn(*HAND[side], Vector(fingers), Vector(facing))


def wave(a, amount):
    """Onda lenta nos dedos: do indicador ao mínimo e, em cada um, da base para a ponta; o polegar quase parado."""
    curl = amount * np.sin(a - 0.45 * np.arange(5)[:, None] - 0.35 * np.arange(3)) * (1, 0.8, 0.5)
    curl[0] *= 0.4
    return np.hstack((np.zeros((5, 1)), curl))


def stir(a, amount):
    """Os dedos nunca param juntos: cada um dobra e estica no seu ritmo. `a` dá uma volta por loop."""
    each = np.array([(5, 0.3), (7, 1.1), (6, 2.9), (8, 4.2), (9, 5.6)])
    bend = np.sin(each[:, 0] * a + each[:, 1])
    return amount * bend[:, None] * np.array((0, 1, 0.8, 0.5)) * np.array((0.4, 1, 1, 1, 1))[:, None]


def fidget(a, amount=3.0):
    """Small, staggered finger motion that returns to the same pose each loop."""
    late = 0.45 * np.arange(5)
    return amount * (np.sin(a - late) + np.sin(late))[:, None] * np.array((0, 1, 0.8, 0.4))


# --- standing -------------------------------------------------------------------

# His weight is on the right leg; the left foot rests a little ahead, turned out.
STAND = {"Left": (ANKLE["Left"] + Vector((0.048, 0, 0.055)), 16.0), "Right": (ANKLE["Right"], -4.0)}


def plant_feet(p):
    for n, (ankle, yaw) in STAND.items():
        p.leg(n, ankle, yaw=yaw, knee=Vector((0.12 if n == "Left" else -0.04, 0, 1)))


def stand(hips=-1.0, trunk=None, head=None):
    """POSE-003: upright and relaxed, arms hanging, hands half closed. The arguments say
    which leg carries him, -1 = right to 1 = left, so the trunk and the head can be late."""
    trunk = hips if trunk is None else trunk
    head = trunk if head is None else head
    p = Pose()
    p.hips = Vector((0.015 * hips, -0.007 - 0.002 * (1 - hips * hips), 0.0))
    p.turn(Hips=(0, 1.5 * hips, 2.2 * hips), Spine=(0.5, -0.5 * trunk, -1.7 * trunk), Chest=(-0.5, -0.5 * trunk, -1.7 * trunk),
           Neck=(0.5, 0, 0.4 * head), Head=(0.5, 0, 0.9 * head))
    lean = 2.2 * hips - 3.4 * trunk  # the arms hang straight down whatever the shoulders do
    # O braço direito 1,5° mais aberto que o esquerdo: mais junto, as pontas dos dedos entravam na calça (#198).
    p.turn(LeftUpperArm=(2.0, 0, 3.5 - 0.8 * lean), RightUpperArm=(1.0, 0, -5.0 - 0.8 * lean),
           LeftLowerArm=(-11, -16, 0), RightLowerArm=(-8, 20, 0), LeftHand=(4, 0, -4), RightHand=(3, 0, 5))
    p.close("Left", RELAXED)
    p.close("Right", RELAXED + shape((0, 0, 2, 0), (0, 4, 4, 0), (0, 3, 5, 2), (0, 2, 4, 2), (0, 0, 2, 0)))
    return p


def breathe(p, b, late=None):
    """Chest opens and shoulders rise; the neck takes it back so the head stays still. `late`: os ombros, que vêm
    um pouco depois do peito."""
    p.breast = 0.0032 * b
    late = b if late is None else late
    p.turn(Spine=(-0.4 * b, 0, 0), Chest=(-1.1 * b, 0, 0), Neck=(1.1 * b, 0, 0),
           LeftShoulder=(0, 0, 1.5 * late), RightShoulder=(0, 0, -1.5 * late),
           LeftUpperArm=(1.2 * b, 0, -1.2 * late), RightUpperArm=(1.2 * b, 0, 1.2 * late))


IDLE = DURATION["Idle"]
SMOOTH = 20  # harmônicos de `loop`: nada mais curto que 1,2 s


def _glance(t, late, left, right):
    """Os olhares do Idle: às flores à esquerda dele, depois ao lago à direita."""
    return track(t, (0, 0), (1.0 + late, 0), (1.8 + 2 * late, left), (4.6 + late, left), (5.6 + 2 * late, 0),
                 (10.8 + late, 0), (11.8 + 2 * late, right), (13.6 + late, right), (14.6 + 2 * late, 0), (IDLE, 0))


# Which leg carries him, from -1 (right) to 1 (left); the trunk is a little late.
# Estas curvas e as outras que movem os braços passam por `loop`: as mãos não dão tranco numa chave nem
# param na emenda do loop (#198).
_hips = loop(lambda t: track(t, (0, -0.95), (3.0, -1.0), (8.8, -0.85), (10.8, 0.85), (15.0, 0.95), (18.6, 0.80),
                             (20.8, -0.85), (IDLE, -0.95)), IDLE, SMOOTH)
_trunk = loop(lambda t: track(t, (0, -0.95), (3.2, -1.0), (9.2, -0.85), (11.3, 0.85), (15.2, 0.95), (19.0, 0.80),
                              (21.3, -0.85), (IDLE, -0.95)), IDLE, SMOOTH)
# A step of the weight dips in the middle: the knees give and take it back.
_dip = loop(lambda t: ease(t, 8.8, 9.8) * (1 - ease(t, 9.8, 10.9)) + ease(t, 18.6, 19.7) * (1 - ease(t, 19.7, 20.9)),
            IDLE, SMOOTH)
# The arms settle after the weight.
_settle = loop(lambda t: track(t, (0, 0), (9.6, 0), (11.4, 1), (19.2, 1), (21.6, 0), (IDLE, 0)), IDLE, SMOOTH)
# O peito segue o olhar e leva os ombros, e as mãos, junto.
_chest = loop(lambda t: _glance(t, 0.45, 15, -17), IDLE, SMOOTH)

# As pegas dos dois gestos: punho e rotação da mão direita em relação ao chapéu e à mão esquerda, e os dedos.
OPEN = shape((20, 4, 4, 4), (-2, 14, 20, 10), (0, 16, 22, 11), (1, 14, 20, 10), (3, 10, 14, 8))
# Resolvidas por busca numérica: as pontas a 1,5 mm da aba ou do punho, e nada da mão dentro deles.
# A da aba está no espaço da malha do chapéu, e WORN a leva ao do osso.
WORN = quat((rig.HAT_TILT, 0, 0))
BRIM_GRIP = (WORN @ Vector((-0.1484, -0.0700, 0.1775)), WORN @ Quaternion((0.1478, -0.8517, 0.2548, 0.4334)),
             shape((22, 7, 0, 6), (-3, 46, 44, 23), (-1, 43, 46, 25), (2, 36, 45, 26), (6, 52, 51, 27)))
CUFF_GRIP = (Vector((0.0484, -0.0986, 0.0904)), Quaternion((0.2118, 0.0733, 0.4864, 0.8445)),
             shape((26, 21, 8, 9), (-3, 37, 29, 10), (-1, 36, 28, 10), (2, 39, 29, 10), (6, 39, 33, 10)))

# Os dois gestos do Idle (s): a mão direita sobe à aba do chapéu; depois ajeita o punho esquerdo.
BRIM_UP, BRIM_DOWN = (5.9, 7.4), (8.4, 10.2)
CUFF_UP, CUFF_DOWN = (14.5, 16.0), (18.0, 19.9)


def _lean(t):
    """O que os braços compensam em stand(): move as mãos quando o peso troca de perna."""
    return 2.2 * _hips(t) - 3.4 * 0.8 * _trunk(t)


def _during(t, up, down, late=0.0):
    """0 fora de um gesto, 1 enquanto dura."""
    return ease(t, up[0] + late, up[1] + late) * (1 - ease(t, down[0] + late, down[1] + late))


def carry(p, side, u, via, to):
    """Leva a mão a `to` passando por `via`: `u` vai de 0 (braço solto) a 1. Cada ponto é (punho, para onde o
    cotovelo dobra, rotação da mão). Sem a passagem, o braço abriria para o lado no caminho."""
    if u <= 0:
        return
    k = ease(u, 0.30, 1.0)
    p.arm(side, via[0].lerp(to[0], k), via[1].lerp(to[1], k), via[2].slerp(to[2], k), ease(u, 0.0, 0.70))


def _travel(t, up, down):
    """Tempo linear de um gesto, para `carry`: 0 a 1 na ida, 1 a 0 na volta."""
    return min(max(min((t - up[0]) / (up[1] - up[0]), (down[1] - t) / (down[1] - down[0])), 0.0), 1.0)


def _before_chest(P, G, side="Right"):
    """A passagem da mão: à frente do peito, com o cotovelo baixo."""
    chest, s = G["Chest"], 1 if side == "Left" else -1
    return (P["Chest"] + chest @ Vector((0.215 * s, -0.045, 0.265)), Vector((0.5 * s, -1, -0.25)),
            chest @ palm(side, (-0.35 * s, 0.55, 0.75), (-0.85 * s, -0.45, -0.10)))


def mirrored(grip):
    """Uma pega da mão direita, para a esquerda."""
    (x, y, z), q, fingers = grip
    return Vector((-x, y, z)), Quaternion((q.w, q.x, -q.y, -q.z)), fingers


def touch_brim(p, t):
    """A mão direita pega a aba pela frente, como num cumprimento: o chapéu desce com ela e volta."""
    u = _travel(t, BRIM_UP, BRIM_DOWN)
    if u <= 0:
        return
    p.turn(Hat=(4.0 * _during(t, (7.4, 7.9), (8.1, 8.8)), 0, 0))
    P, G = p.forward()
    wrist, spin, grip = BRIM_GRIP
    carry(p, "Right", u, _before_chest(P, G),
          (P["Hat"] + G["Hat"] @ wrist, Vector((-0.75, -1, 0.10)), G["Hat"] @ spin))
    # A mão chega aberta e só fecha quando a aba já está entre os dedos; na volta, abre antes de sair.
    p.close("Right", OPEN, _during(t, (6.3, 7.0), (8.9, 9.6)))
    p.close("Right", grip, _during(t, (7.2, 7.6), (8.25, 8.55)))


def fix_cuff(p, t):
    """O antebraço esquerdo vem à frente do corpo e a mão direita puxa o punho da camisa, duas vezes."""
    w = _during(t, CUFF_UP, (CUFF_DOWN[0] + 0.5, CUFF_DOWN[1] + 0.3))
    if w <= 0:
        return
    P, G = p.forward()
    turned = G["Chest"]
    via = _before_chest(P, G)
    wrist = P["Chest"] + turned @ Vector((0.045, -0.090, 0.265))
    p.arm("Left", wrist, Vector((1, -0.7, -0.2)), turned @ palm("Left", (-0.80, 0.10, 0.45), (-0.25, -0.75, -0.45)), w)
    pull = 0.007 * (_during(t, (16.3, 16.6), (16.65, 17.0)) + 0.8 * _during(t, (17.1, 17.4), (17.45, 17.8)))
    P, G = p.forward()
    left = G["LeftHand"]
    wrist, spin, grip = CUFF_GRIP
    # Chega e sai pela frente e por cima, sem atravessar a mão esquerda.
    away = 0.07 * (1 - _during(t, (15.7, 16.35), (18.0, 18.6)))
    carry(p, "Right", _travel(t, (14.6, 15.9), (18.3, 19.9)), via,
          (P["LeftHand"] + left @ (wrist + HAND["Left"][0] * pull) + turned @ Vector((-0.3, 0.7, 0.65)) * away,
           Vector((-1, -0.6, -0.1)), left @ spin))
    p.close("Right", OPEN, _during(t, (15.2, 15.8), (18.5, 19.2)))
    p.close("Right", grip, _during(t, (16.0, 16.4), (17.95, 18.25)))
    # A mão esquerda se estica um pouco com o puxão e depois se solta.
    p.close("Left", FLAT, 0.22 * w + 34 * pull)


def idle(t):
    """POSE-003, livelier (spike #109): he breathes deeper, moves his weight to the left leg and back,
    looks around, touches the brim of his hat and straightens a cuff: the head goes first, the trunk
    follows. As mãos (#198) vêm atrás dos braços, e respiram."""
    a = 2 * math.pi * t / IDLE
    hips, trunk = _hips(t), _trunk(t)
    p = stand(hips, 0.8 * trunk, 0.4 * trunk)
    p.hips += Vector((0.016 * hips, -0.010 - 0.007 * _dip(t), 0.004 * math.sin(2 * a)))
    # Ninguém fica de pé parado: o corpo oscila sobre os tornozelos, e a cabeça corrige um pouco depois.
    p.hips += Vector((0.0024 * math.sin(3 * a + 0.6) + 0.0012 * math.sin(7 * a), 0, 0.0026 * math.sin(5 * a + 1.1)))
    p.turn(Spine=(0.30 * math.sin(5 * a + 1.8), 0, 0.35 * math.sin(3 * a + 1.0)),
           Head=(0.55 * math.sin(4 * a + 0.4), 0.9 * math.sin(3 * a + 1.9), 0.5 * math.sin(5 * a)))
    # Contraposto: a bacia cai para a perna solta, os ombros para a outra, e a cabeça volta ao prumo.
    p.turn(Hips=(0, 2.0 * hips, 1.8 * hips), Spine=(0, -1.0 * trunk, -1.8 * trunk), Chest=(0, -1.6 * trunk, -1.4 * trunk),
           Neck=(0, 0.6 * trunk, 1.0 * trunk), Head=(0, 0, 0.6 * trunk))

    brim, cuff = _during(t, (6.2, 7.2), (8.0, 9.4)), _during(t, (14.3, 15.6), (17.9, 19.3))
    yaw = _glance(t, 0.12, 15, -17) + 6 * cuff
    pitch = _glance(t, 0.12, -7, 2) + 7 * brim + 15 * cuff
    p.turn(Neck=(0.35 * pitch, 0.35 * yaw, 0), Head=(0.65 * pitch, 0.65 * yaw, 0.16 * yaw), Chest=(0, 0.22 * _chest(t), 0))

    b = breath(t, IDLE / 6)
    breathe(p, 1.7 * b, 1.9 * breath(t - 0.28, IDLE / 6))
    p.hips.y -= 0.0015 * b
    # Braços um pouco mais abertos que em stand(): com o quadril de lado, os dedos chegavam à calça (#198).
    p.turn(LeftUpperArm=(0, 0, 0.6), RightUpperArm=(0, 0, -1.0))
    settle = _settle(t)
    p.turn(LeftUpperArm=(-2.5 * settle, 0, 1.5 * settle), LeftLowerArm=(-7 * settle, -5 * settle, 0),
           RightUpperArm=(2.0 * settle, 0, 0), RightLowerArm=(-5 * (1 - settle), 0, 0))
    # Os braços ficam para trás quando o peso troca, como um pêndulo; os antebraços um pouco depois.
    upper, lower = _lean(t - 0.35) - _lean(t), _lean(t - 0.55) - _lean(t)
    p.turn(LeftUpperArm=(0, 0, -0.5 * upper), RightUpperArm=(0, 0, -0.5 * upper),
           LeftLowerArm=(0, 0, -0.4 * lower), RightLowerArm=(0, 0, -0.4 * lower))
    # O punho vem atrás do antebraço: a mão está onde o braço estava 0,6 s antes, a 70%.
    late = _settle(t - 0.6) - settle
    side = -0.72 * (_lean(t - 0.6) - _lean(t))
    p.turn(LeftHand=(-4.9 * late, 0, side), RightHand=(3.5 * late, 0, side))
    # As mãos respiram 0,25 s depois do peito: abrem um pouco, e os punhos giram.
    bh = breath(t - 0.25, IDLE / 6)
    p.turn(LeftHand=(0, 2.5 * (bh - 0.5), 0), RightHand=(0, -2.5 * (bh - 0.5), 0))
    # Os dedos vêm atrás do punho, fechando quando ele dobra para trás (como numa mão solta), e uma onda
    # lenta passa por eles.
    trail = _settle(t - 0.8) - _settle(t - 0.2)
    joints = np.array((0, 1, 0.8, 0.5))
    opening = np.array((0, 1, 0.7, 0.4)) * -4.0 * bh
    p.close("Left", RELAXED + wave(5 * a, 3.0) + stir(a, 1.8) + 2.94 * trail * joints + opening)
    p.close("Right", RELAXED + wave(5 * a - 0.9, 2.5) + stir(-a, 1.8) - 2.1 * trail * joints + 0.9 * opening)
    touch_brim(p, t)
    fix_cuff(p, t)
    plant_feet(p)
    # Os olhos saltam primeiro e a cabeça vem atrás; enquanto ela gira, eles ficam no alvo. Entre um olhar e outro,
    # encaram quem está diante dele (a câmera do horizonte: um pouco à direita e abaixo dos olhos).
    aim = saccade(t, (0, (-3.5, 6)), (1.00, (24, -5)), (2.70, (17, -2)), (4.62, (-3.5, 6)), (6.05, (-3.5, 13)), (7.30, (-3.5, 6)),
                  (10.75, (-27, 3)), (12.30, (-20, 6)), (13.60, (-3.5, 6)), (14.40, (12, 34)), (17.95, (-3.5, 6)))
    p.look(aim[0] - yaw, aim[1] - pitch)
    p.express(smile=0.75 * _during(t, (6.9, 7.8), (9.4, 11.0)) + 0.35 * _during(t, (18.3, 19.4), (21.0, 23.0)),
              brow=0.7 * _during(t, (7.3, 7.7), (8.2, 8.9)) + 0.5 * _during(t, (0.95, 1.5), (3.6, 4.8)) + 0.4 * _during(t, (10.8, 11.3), (12.6, 13.6)))
    p.lids(max(LIDS_REST, 0.20 * brim, 0.40 * cuff, blink(t, 1.02, 4.64, 4.98, 8.9, 10.77, 13.62, 18.0, 21.6)))
    return p


def walk_foot(side, u):
    """Ankle and pitch of a foot at phase `u` of the cycle (0 = the heel lands)."""
    stance = 0.62
    stride = WALK_SPEED * WALK_PERIOD
    land = stride * stance * 0.46  # the contact is a little longer behind the hips than ahead
    lift = 0.0
    if u < stance:  # the ground runs backward under the body
        z, pitch = land - stride * u, track(u, (0, -13), (0.10, 0), (0.36, 0), (stance, 34))
    else:  # leaves and lands at the speed of the ground
        s = (u - stance) / (1 - stance)
        span = (1 - stance) * stride
        z = ((land - stride * stance) * (1 + 2 * s) * (1 - s) ** 2 - span * s * (1 - s) ** 2
             + land * s * s * (3 - 2 * s) - span * s * s * (s - 1))
        pitch = track(s, (0, 34), (0.16, 38), (0.75, -12), (1, -13))
        lift = 0.024 * math.sin(math.pi * s) ** 2 + 0.020 * math.sin(math.pi * s)
    inward = -0.030 if side == "Left" else 0.030  # walks on a narrower line than it stands on
    pivot = BALL[side] if pitch > 0 else HEEL[side]
    ankle = pivot + Quaternion(X, math.radians(pitch)) @ (ANKLE[side] - pivot)
    return ankle + Vector((inward, lift, z)), pitch


def walk(t):
    """Interpretation (G-06): an unhurried walk in place."""
    u = (t / WALK_PERIOD) % 1.0  # 0 = the left heel lands
    p = stand(0.18 * math.sin(2 * math.pi * u), 0, 0)
    p.close("Left", RELAXED + fidget(2 * math.pi * u, 1.4))
    p.close("Right", RELAXED + fidget(2 * math.pi * u - 0.5, 1.4))
    a = 2 * math.pi * u
    swing = math.cos(a)  # +1: left leg and right arm ahead
    over = math.sin(a - 0.25)  # +1: weight on the left leg
    p.hips = Vector((0.016 * over, -0.017 - 0.011 * math.cos(2 * a - 0.4), 0.0))
    p.turn(Hips=(1.0, -5.0 * swing, 2.2 * over), Spine=(1.0, 4.0 * swing, -1.4 * over),
           Chest=(0, 6.0 * swing, -0.6 * over), Neck=(-0.5, -3.0 * swing, 0), Head=(-0.5, -2.0 * swing, -0.2 * over))
    for n, s in rig.SIDES:
        ahead, late = -s * math.cos(a - 0.2), -s * math.cos(a - 0.6)  # the forearm trails the arm
        p.turn(**{f"{n}UpperArm": (3 - 15 * ahead, 0, 2.6 * s), f"{n}LowerArm": (-8 - 8 * late, 0, 0),
                  # O ombro puxa o braço e a mão vem por último, solta no punho.
                  f"{n}Shoulder": (0, 3.0 * s * math.cos(a), 0.8 * s * math.cos(2 * a - 0.9)),
                  f"{n}Hand": (3.0 * s * math.cos(a - 1.1), 0, 0)})
        phase = u if n == "Left" else (u + 0.5) % 1.0
        ankle, pitch = walk_foot(n, phase)
        p.leg(n, ankle, pitch)
        # While the heel is up, the toes stay flat on the ground.
        p.turn(**{f"{n}Toes": (-max(pitch, 0.0) * (1 - ease(phase, 0.62, 0.80)), 0, 0)})
    p.lids(LIDS_REST)
    return p


# A flor que ele toca (#198), no espaço dele: 1,1 cm abaixo do miolo da flor com haste na ponta do galho
# baixo (BLOSSOM_FACE em build_grove.py) e 0,8 cm para o lado a que ela está voltada, com ele em
# CHARACTER_POSITION e virado por CHARACTER_FACING_Y (scene/layout.ts). Mudou o lugar, muda o ponto.
FLOWER_TOUCH = Vector((0.0296, 1.6077, 0.2984))
# A ponta do indicador esquerdo no espaço de LeftIndex3, medida na malha (build_character.py).
INDEX_TIP = Vector((0.0056, -0.0147, 0.0055))


def look_at_sakura(t):
    """POSE-001 above the waist: the gaze settles first, then the left hand comes up. A ponta do
    indicador pousa na flor (#198), e de tempos em tempos a solta e volta a tocá-la."""
    p = raise_hand(t)
    # O punho vai por IK até onde a ponta do dedo toca a flor, com a mão virada como no gesto; a correção
    # entra junto com o braço e depois mantém o dedo na flor enquanto ele respira.
    reach = ease(t, 1.3, 2.5)
    if reach > 0:
        P, G = p.forward()
        tip = P["LeftIndex3"] + G["LeftIndex3"] @ INDEX_TIP
        elbow = (P["LeftLowerArm"] - (P["LeftUpperArm"] + P["LeftHand"]) / 2).normalized()
        touch = FLOWER_TOUCH + Vector((0.004, -0.014, -0.016)) * _away_from_flower(t)
        p.arm("Left", P["LeftHand"] + (touch - tip) * reach, elbow, G["LeftHand"].copy())
    return p


def _away_from_flower(t):
    h = t - LOOK_HOLD
    return _during(h, (3.2, 4.1), (4.7, 5.9))


def raise_hand(t):
    """O gesto de `look_at_sakura` antes de levar a ponta do dedo à flor."""
    # Tudo o que vive na pose é periódico em `span` e já corre antes de `h` = 0: nada para na emenda do loop.
    h = t - LOOK_HOLD
    span = DURATION["LookAtSakura"] - LOOK_HOLD
    alive = ease(t, 0.2, 2.2)
    turn_ = 2 * math.pi * h / span
    weight = lambda late: alive * (0.22 * math.sin(turn_ - 0.6 - late) + 0.06 * math.sin(3 * (turn_ - late)))
    admire = _during(h, (0.8, 2.6), (6.8, 9.2))
    gaze, body, finger = ease(t, 0.1, 1.2), ease(t, 0.3, 1.9), ease(t, 1.5, 2.6)
    b = 1.5 * alive * breath(h, span / 2)
    b_late = 1.7 * alive * breath(h - 0.28, span / 2)

    def torso(arm, elbow, wrist):
        p = stand(-1.0 + 0.35 * admire + weight(0), -1.0 + 0.35 * admire + weight(0.35), -1.0 + 0.35 * admire + weight(0.6))
        p.hips += Vector((0.006 * weight(0), 0, 0.0025 * alive * math.sin(2 * turn_ + 0.8)))
        p.hips += Vector((-0.008 * body, 0, 0.008 * body))
        p.turn(Spine=(1.0 * body, 0, 0), Chest=(0.5 * body, -3 * body, 0), Neck=(1.5 * gaze + 0.8 * admire, 2 * gaze, 0),
               Head=(2.5 * gaze + 1.2 * admire, 2 * gaze + 1.5 * admire, -3.5 * admire),
               LeftShoulder=(0, 0, 4 * body), LeftUpperArm=(-43 * arm, 0, 1.2 + 0.8 * arm), LeftLowerArm=(-96 * elbow, -2 * elbow, 0),
               LeftHand=(-10 * wrist + 1.5 * b, 0, 4 * wrist))
        # O braço solto vem atrás do tronco, e a cabeça acompanha a flor quase sem perceber.
        p.turn(RightUpperArm=(1.1 * alive * math.sin(2 * turn_ - 0.6), 0, -1.6 * weight(0.8)),
               RightLowerArm=(1.6 * alive * math.sin(2 * turn_ - 1.1), 0, 0), RightHand=(1.8 * alive * math.sin(2 * turn_ - 1.7), 0, 0),
               Head=(0.5 * alive * math.sin(3 * turn_ + 0.4), 0.8 * alive * math.sin(2 * turn_ + 2.0), 0.4 * alive * math.sin(turn_)))
        breathe(p, b, b_late)
        return p

    # A mão sobe rente ao corpo, com o punho solto e os dedos atrás dele; só no fim ela se vira para a flor.
    p = torso(0, 0, 0)
    end_p, end_g = torso(1, 1, 1).forward()
    elbow = (end_p["LeftLowerArm"] - (end_p["LeftUpperArm"] + end_p["LeftHand"]) / 2).normalized()
    P, G = p.forward()
    chest = G["Chest"]
    via = (P["Chest"] + chest @ Vector((0.165, -0.075, 0.235)), Vector((0.45, -1, -0.35)),
           chest @ palm("Left", (-0.30, -0.10, 0.95), (-0.60, -0.75, -0.20)))
    carry(p, "Left", min(max((t - 0.45) / 1.95, 0.0), 1.0), via, (end_p["LeftHand"], elbow, end_g["LeftHand"]))
    hand = RELAXED + (REACHING - RELAXED) * finger
    # Na flor os outros dedos respiram; ao soltá-la, o indicador se recolhe um pouco.
    a = 2 * math.pi * h / (span / 2)
    rest = wave(a, 3.0 * alive) + stir(turn_, 1.8 * alive)
    rest[1] *= 0.4  # a ponta do indicador fica na flor (look_at_sakura); as juntas cedem um pouco
    p.close("Left", hand + rest + _away_from_flower(t) * shape((0, 0, 0, 0), (0, 5, 9, 5), (0, 3, 4, 2), (0, 2, 3, 2), (0, 2, 2, 1)))
    p.close("Right", p.hands["Right"] + wave(a - 0.9, 2.5 * alive) + stir(-turn_, 1.8 * alive))
    plant_feet(p)
    # Os olhos na flor; quando o dedo a solta, sobem pelo galho e voltam a ela antes do toque.
    if t < LOOK_HOLD:
        k = ease(t, 0.5, 1.9)
        aim = np.array(saccade(t, (0, (-3.5, 6)), (0.18, (9, -1)))) * (1 - k) + np.array(ON_FLOWER) * k
    else:
        aim = saccade(h, (0, ON_FLOWER), (3.35, (3, -9)), (4.10, (7, -11)), (4.95, ON_FLOWER), (6.90, (6, 1)), (9.20, ON_FLOWER))
    p.look(*aim)
    p.express(smile=0.30 * ease(t, 1.6, 2.6) + 0.45 * admire, brow=0.25 * ease(t, 0.2, 0.9) + 0.45 * _during(h, (3.2, 3.8), (4.8, 5.8)))
    p.lids(max(LIDS_REST + 0.04 * ease(t, 0.5, 1.5), blink(t, 0.17, LOOK_HOLD + 3.33, LOOK_HOLD + 6.88)))
    return p


# Where the hat ends up: crown up, flat on the ground, on the subject's left, so the tilt
# it is worn with (rig.HAT_TILT) is undone.
HAT_DOWN = (Vector((0.56, 0.012, -0.66)), Quaternion(Y, math.radians(24)) @ WORN.inverted())
# O chapéu ao sair da cabeça, em relação a ela: (s, (x, y, z em m, giro em graus)).
DOFF = ((1.55, (0, 0, 0, 0)), (1.95, (0.0, 0.132, 0.015, 4)), (2.25, (0.05, 0.136, 0.225, 40)), (2.90, (0.18, -0.24, 0.30, 75)))
HAT_GRAB, HAT_DROP = 1.55, 5.35  # s: between the two, the hat is in the left hand


def lie_back(t):
    """The body of `lying_down`, without the hat."""
    p = stand()
    down = ease(t, 2.5, 4.7)
    # Deitado (o trecho que se repete): respira, vira o rosto para o lado do chapéu e volta, balança o joelho.
    held = max(0.0, t - LIE_HOLD)
    span = DURATION["LyingDown"] - LIE_HOLD
    chest = breath(held, span / 2)
    aside = _during(held, (1.2, 3.4), (5.6, 8.2))
    sway = math.sin(2 * math.pi * held / span) * math.sin(math.pi * held / span) ** 2
    # Down and back over planted feet, seated at 4.7 s, then the back rolls down.
    y, z, lean = track(t, (2.5, (0.930, 0.0, 0)), (3.2, (0.760, -0.12, 20)), (3.9, (0.43, -0.32, 34)),
                       (4.7, (0.100, -0.50, 4)), (5.4, (0.100, -0.50, -6)), (6.1, (0.108, -0.50, -38)),
                       (7.1, (0.125, -0.50, -90)))
    p.hips = Vector((0, y - JOINT["Hips"].y, z))
    curl = track(t, (2.5, 0), (3.7, 18), (4.7, 24), (5.5, 30), (6.3, 34), (7.4, 0))
    nod = track(t, (0, 0), (1.1, 11), (2.0, 4), (3.2, 8), (4.6, 4), (5.0, 0), (6.2, 8), (7.7, 5))
    to_hat = track(t, (2.1, 0), (2.6, 8), (3.4, 4), (4.6, 14), (5.4, 14), (6.2, 0))
    p.turn(Hips=(lean, 0, 0), Spine=(curl * 0.45, 0, 0), Chest=(curl * 0.55, 0, 0),
           Neck=(nod * 0.4 - 7.5 * ease(t, 6.4, 7.8), to_hat * 0.4 + 4 * aside, 0),
           Head=(nod * 0.6, to_hat * 0.6 + 9 * aside, -3 * ease(t, 0.4, 1.3) * (1 - ease(t, 1.6, 2.4))),
           LeftShoulder=(0, 0, track(t, (0.3, 0), (1.3, 9), (2.4, 0))))
    p.breast = 0.0060 * chest  # a lying chest rises, and the shoulders open with it
    p.turn(Spine=(1.0 * chest, 0, 0), Neck=(-1.0 * chest, 0, 0), LeftShoulder=(0, 0, 1.2 * chest), RightShoulder=(0, 0, -1.2 * chest))

    # Legs: the feet stay planted until the back is down; then the right leg slides out.
    out = ease(t, 7.0, 8.4)
    # Antes de descer, o pé esquerdo dá um passo curto para junto do corpo.
    step = ease(t, 0.5, 1.2)
    ahead, yaw = STAND["Left"]
    p.leg("Left", ahead.lerp(ANKLE["Left"], step) + Vector((0, 0.10 * step * (1 - step), 0)), yaw=yaw * (1 - step),
          knee=Vector((0.10 * down + 0.12 * (1 - step) + 0.07 * sway, down, 1)))
    p.leg("Right", ANKLE["Right"].lerp(Vector((-0.125, 0.106, 0.285)), out) + Vector((0, 0.05 * out * (1 - out), 0)), -58 * ease(t, 7.2, 8.4) + 3 * sway, -14 * out - 5 * sway,
          Vector((-0.08 * down - 0.15 * out, down, 1)))

    # Braço direito: apoiado atrás na descida; sai da grama enquanto as costas descem,
    # pousa ao lado do quadril e sobe por cima do flanco até a barriga, sem atravessar o
    # corpo (#116). Um alvo ao longo desse caminho, uma solução de IK. As orientações da
    # mão mantêm punho e antebraço nas faixas humanas medidas em docs/review/m05-5.
    back = ease(t, 2.6, 3.4)
    lift, over, onto = ease(t, 5.4, 6.6), ease(t, 7.0, 7.9), ease(t, 7.7, 8.9)
    p.turn(RightUpperArm=(8 * back, 0, -8 * back))
    P, G = p.forward()
    spine = G["Spine"]
    at = [Vector((-0.25, 0.150, -0.62)),
          P["Spine"] + spine @ Vector((-0.30, -0.03, 0.0)),
          P["Spine"] + spine @ Vector((-0.25, 0.06, 0.25)),
          P["Spine"] + spine @ Vector((-0.085, 0.075, 0.139 + 0.006 * chest))]
    elbow = [Vector((-0.5, 0.5, -1)), Vector((-0.4, -1, 0)), Vector((-1, -0.3, 0.1)), Vector((-1, -0.2, 0.1))]
    hand = [palm("Right", (-0.49, -0.68, -0.54), (0.61, -0.71, 0.34)),
            spine @ palm("Right", (0, -1, 0.2), (0.7, 0, -0.7)),
            spine @ palm("Right", (0.75, -0.2, 0.55), (0.6, 0, -0.8)),
            spine @ palm("Right", (0.92, 0.05, 0.10), (0.05, 0, -1))]
    wrist, pole, facing = at[0], elbow[0], hand[0]
    for w, a, e, h in zip((lift, over, onto), at[1:], elbow[1:], hand[1:]):
        wrist, pole, facing = wrist.lerp(a, w), pole.lerp(e, w), facing.slerp(h, w)
    p.arm("Right", wrist, pole, facing, ease(t, 3.3, 4.2))
    # Os dedos sobre a barriga levantam em sequência, duas vezes, e pousam: nunca apertam o pano.
    tap = np.array([0] + [_during(held, (3.6 + 0.16 * i, 3.9 + 0.16 * i), (3.9 + 0.16 * i, 4.3 + 0.16 * i))
                          + _during(held, (4.7 + 0.16 * i, 5.0 + 0.16 * i), (5.0 + 0.16 * i, 5.4 + 0.16 * i)) for i in range(4)])
    p.close("Right", RELAXED + (DRAPED - RELAXED) * onto - 11 * tap[:, None] * np.array((0, 1, 0.3, 0))
            - (stir(2 * math.pi * held / span, 1.1) + 1.1 * np.array((0, 1, 0.8, 0.5))) * onto)

    # Left arm: up to the brim, down beside the thigh (POSE-003), out to the grass, at rest.
    side = ease(t, 5.5, 6.45)
    beside = ease(t, 1.7, 3.2) * (1 - side)
    p.turn(LeftUpperArm=(0, 0, 16 * beside), LeftLowerArm=(-8 * beside, 0, 0))
    P, G = p.forward()
    # A mesma pega do Idle, na outra mão: sobe rente ao corpo, levanta o chapéu da cabeça e só então o baixa.
    wrist, spin, pinch = mirrored(BRIM_GRIP)
    elbow_out = Vector((0.75, -1, 0.10))
    if t < HAT_GRAB:
        carry(p, "Left", _travel(t, (0.25, HAT_GRAB - 0.1), (9.0, 9.1)), _before_chest(P, G, "Left"),
              (P["Hat"] + G["Hat"] @ wrist, elbow_out, G["Hat"] @ spin))
    else:
        # O caminho é do chapéu, e a mão o segue: sobe até a copa livrar a cabeça, vai à frente girando
        # para a esquerda e só então desce.
        x, y, z, yaw = track(t, *DOFF)
        swing = Quaternion(Y, math.radians(yaw)) @ G["Hat"]
        p.arm("Left", P["Hat"] + Vector((x, y, z)) + swing @ wrist, elbow_out, swing @ spin, 1 - ease(t, 2.5, 3.5))
    above = 0.08 * (1 - ease(t, 4.6, HAT_DROP - 0.1)) + 0.05 * ease(t, HAT_DROP, HAT_DROP + 0.4)
    # Mão inclinada 25° para o lado do mínimo, girando em torno da pinça na copa: o chapéu
    # cai no mesmo lugar, sem o desvio radial de 50° de antes (#116).
    p.arm("Left", HAT_DOWN[0] + Vector((-0.102, 0.193 + above, 0.009)),
          Vector((0.6, 0.5, -0.8)), palm("Left", (0.685, -0.725, -0.072), (-0.241, -0.132, -0.961)),
          ease(t, 3.6, 4.7))
    p.arm("Left", Vector((0.315, 0.075, -0.50)), Vector((1, 0.25, -0.3)), palm("Left", (0.22, 0.02, 1), (0.1, -1, 0)), side)
    p.close("Left", OPEN, _during(t, (0.6, 1.2), (HAT_GRAB, 1.9)))
    grip = ease(t, 1.25, HAT_GRAB) * (1 - ease(t, HAT_DROP, HAT_DROP + 0.5))
    hold = pinch + (CROWN - pinch) * ease(t, 2.5, 3.2)
    p.close("Left", hold, grip)
    # Na grama, os dedos da mão esquerda também se mexem, um de cada vez, só para cima.
    lift_ = np.array([0.3] + [1.0] * 4) * np.array([_during(held, (1.0 + 0.5 * i, 1.7 + 0.5 * i), (2.0 + 0.5 * i, 2.9 + 0.5 * i))
                                                    + _during(held, (6.1 + 0.4 * i, 6.7 + 0.4 * i), (7.0 + 0.4 * i, 7.8 + 0.4 * i)) for i in range(5)])
    p.close("Left", FLAT + 7 * (lift_[:, None] + 0.12 + stir(-2 * math.pi * held / span, 0.12)[:, 1:2]) * np.array((0, -0.4, 1, 0.8)), side)

    squint = track(t, (0, 0), (0.9, 0.25), (1.8, 0.1), (3.0, 0.3), (5.2, 0.35), (6.6, 0.0))
    # Os olhos seguem o chapéu até a grama, depois o céu; no trecho que se repete, vão antes da cabeça.
    aim = saccade(t, (0, (-3.5, 6)), (0.35, (6, -8)), (2.15, (10, 12)), (3.60, (13, 13)), (5.50, (0, 4)), (6.45, (0, -4)),
                  (LIE_HOLD + 1.15, (13, 0)), (LIE_HOLD + 3.30, (6, -2)), (LIE_HOLD + 5.45, (-7, -4)), (LIE_HOLD + 7.60, (0, -4)))
    p.look(*aim)
    p.express(smile=0.30 * ease(t, 7.0, 8.8) + 0.25 * _during(held, (2.0, 3.6), (6.0, 8.0)), brow=0.4 * _during(held, (1.2, 1.8), (3.2, 4.6)))
    p.lids(max(LIDS_REST, squint, blink(t, 2.13, 6.43, LIE_HOLD + 1.13, LIE_HOLD + 5.43)))
    return p


@functools.cache
def hat_in_hand(at_drop):
    """The hat relative to the left hand when it is grabbed (on the head) or put down."""
    P, G = lie_back(HAT_DROP if at_drop else HAT_GRAB).forward()
    place, spin = HAT_DOWN if at_drop else (P["Hat"], G["Hat"])
    back = G["LeftHand"].inverted()
    return back @ (place - P["LeftHand"]), back @ spin


def lying_down(t):
    """Interpretation (G-03): hat off, sit, hat on the grass, lie back, look at the sky."""
    p = lie_back(t)
    if t >= HAT_DROP:
        p.hat = HAT_DOWN
    elif t >= HAT_GRAB:
        # In between it hangs beside the thigh, held by the crown, crown outward (POSE-003).
        tilt = turn(Y, Z, Vector((0.93, 0.30, 0.2)), Vector((-0.2, 0.3, 1)))
        beside = Vector((0.0, -0.158, 0.02)) - tilt @ Vector((0, 0.10, 0))
        tilt = tilt @ quat((-6, 0, 0)) @ WORN.inverted()  # a mão foi ajustada com a malha 6 graus para trás do osso
        (p0, q0), (p1, q1) = hat_in_hand(False), hat_in_hand(True)
        a, b = ease(t, 2.35, 3.35), ease(t, 3.6, 4.6)
        P, G = p.forward()
        hand = G["LeftHand"]
        p.hat = P["LeftHand"] + hand @ p0.lerp(beside, a).lerp(p1, b), hand @ q0.slerp(tilt, a).slerp(q1, b)
    return p


CLIPS = {"Idle": idle, "Walk": walk, "LookAtSakura": look_at_sakura, "LyingDown": lying_down}


# --- baking ---------------------------------------------------------------------


def apply(arm_ob, p):
    _, G = p.forward()
    for n in rig.BONES:
        pb = arm_ob.pose.bones[n]
        pb.rotation_mode = "QUATERNION"
        q, loc = p.q[n], Vector()
        if n == "Hips":
            loc = p.hips
        elif n == "Breast":
            loc = Vector((0, 0.35 * p.breast, p.breast))
        elif n == "Hat" and p.hat:
            P, _ = p.forward()
            back = G["Head"].inverted()
            loc = back @ (p.hat[0] - P["Head"]) - (JOINT["Hat"] - JOINT["Head"])
            q = back @ p.hat[1]
        pb.location = loc
        pb.rotation_quaternion = q if q.dot(pb.rotation_quaternion) >= 0 else -q


def bake(arm_ob):
    """One action per clip, each on an NLA track of its own so the exporter finds it."""
    bpy.context.scene.render.fps = FPS
    ad = arm_ob.animation_data_create()
    for name, clip in CLIPS.items():
        action = ad.action = bpy.data.actions.new(name)
        for i in range(round(DURATION[name] * FPS) + 1):
            apply(arm_ob, clip(i / FPS))
            for pb in arm_ob.pose.bones:
                pb.keyframe_insert("rotation_quaternion", frame=i)
                if pb.name in ("Hips", "Hat", "Breast"):
                    pb.keyframe_insert("location", frame=i)
        ad.action = None
        nla = ad.nla_tracks.new()
        nla.name = name
        nla.strips.new(name, 0, action)
        nla.mute = True
    apply(arm_ob, Pose())
