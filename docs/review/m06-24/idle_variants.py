"""Amostra #198: variantes do Idle com mãos mais fluidas. Hoje = animation.idle.

V1 "curvas": o mesmo gesto de hoje, com as curvas do corpo e dos braços contínuas até a aceleração (C2) e
   periódicas (sem a parada na emenda do loop); os dedos como hoje.
V2 "sobreposição": V1 + o punho atrasa o antebraço (a mão segue o braço um instante depois), os dedos
   atrasam o punho e se abrem/fecham com ele (tenodese), e uma onda lenta e pequena do indicador ao mínimo,
   com as falanges distais por último.
V3 "respiração": V2 + as mãos respiram: os dedos abrem um pouco a cada inspiração (3 por loop) e o punho
   gira de leve com ela; e os braços pendem com um pouco mais de atraso nas trocas de peso.
"""
import math
import numpy as np
import animation as A
from animation import Vector, breath, ease, track, stand, breathe, plant_feet, blink, RELAXED, fidget

D = A.DURATION["Idle"]


def loop_smooth(f, harmonics=8, n=480):
    """`f` periódica em [0, D) passada a uma soma de harmônicos: C-infinito e sem emenda."""
    ts = np.arange(n) / n * D
    vals = np.array([np.atleast_1d(f(t)) for t in ts], float)
    F = np.fft.rfft(vals, axis=0)[: harmonics + 1] / n
    k = np.arange(harmonics + 1)
    sigma = np.sinc(k / (harmonics + 1))  # Lanczos: sem ondulação (Gibbs)
    F = F * sigma[:, None]
    F[1:] *= 2

    def g(t):
        e = np.exp(2j * math.pi * k * (t % D) / D)
        v = np.real(e @ F)
        return float(v[0]) if len(v) == 1 else v
    return g


HIPS = lambda t: track(t, (0, -0.85), (1.6, -0.95), (3.3, 0.80), (6.0, 0.95), (7.9, -0.75), (D, -0.85))
TRUNK = lambda t: track(t, (0, -0.85), (1.9, -0.95), (3.7, 0.80), (6.2, 0.95), (8.3, -0.75), (D, -0.85))
SETTLE = lambda t: track(t, (0, 0), (2.2, 0), (3.8, 1), (6.6, 1), (8.4, 0), (D, 0))
SHIFTING = lambda t: ease(t, 1.6, 2.4) * (1 - ease(t, 2.4, 3.3)) + ease(t, 6.0, 6.9) * (1 - ease(t, 6.9, 7.9))
def glance(t, late, left, right):
    return track(t, (0, 0), (0.7 + late, 0), (1.25 + 2 * late, left), (3.1 + late, left), (4.0 + 2 * late, 0.15 * right),
                 (4.6 + late, 0.15 * right), (5.3 + 2 * late, right), (7.3 + late, right), (8.6 + late, 0), (D, 0))


hips_s, trunk_s, settle_s, shifting_s = (loop_smooth(f) for f in (HIPS, TRUNK, SETTLE, SHIFTING))
# O peito acompanha o olhar e leva os ombros, e com eles as mãos: a curva dele também fica contínua.
chest_s = loop_smooth(lambda t: glance(t, 0.45, 15, -17))


def lean_of(t):
    """A inclinação que os braços compensam em stand(): o que move as mãos nas trocas de peso."""
    return 2.2 * hips_s(t) - 3.4 * 0.8 * trunk_s(t)


def wave(a, amount, late_finger=0.45, late_joint=0.35):
    """Onda nos dedos: do indicador ao mínimo, e em cada dedo da base para a ponta."""
    fingers = late_finger * np.arange(5)[:, None]
    joints = late_joint * np.arange(3)[None, :]
    w = np.array((1, 0.8, 0.5))
    curl = amount * np.sin(a - fingers - joints) * w
    out = np.zeros((5, 4))
    out[:, 1:] = curl
    out[0, 1:] *= 0.4  # o polegar quase parado
    return out


def make(level):
    def idle(t):
        a = 2 * math.pi * t / D
        hips, trunk = hips_s(t), trunk_s(t)
        p = stand(hips, 0.8 * trunk, 0.4 * trunk)
        p.hips += Vector((0.013 * hips, -0.007 * shifting_s(t), 0.004 * math.sin(a)))
        yaw, pitch = glance(t, 0.12, 15, -17), glance(t, 0.12, -7, 2)
        p.turn(Neck=(0.35 * pitch, 0.35 * yaw, 0), Head=(0.65 * pitch, 0.65 * yaw, 0.16 * yaw),
               Chest=(0, 0.22 * chest_s(t), 0))
        b = breath(t, D / 3)
        breathe(p, 1.7 * b)
        p.hips.y -= 0.0015 * b
        settle = settle_s(t)
        p.turn(LeftUpperArm=(-2.5 * settle, 0, 1.5 * settle), LeftLowerArm=(-7 * settle, -5 * settle, 0),
               RightUpperArm=(2.0 * settle, 0, 0), RightLowerArm=(-5 * (1 - settle), 0, 0))
        left, right = RELAXED + fidget(a, 6.0), RELAXED + fidget(a - 0.8, 5.0)
        if level >= 2:
            # O punho atrasa o antebraço: a mão fica onde o braço estava há `lag` s (com ganho < 1).
            lag = 0.45 if level == 2 else 0.6
            ds = settle_s(t - lag) - settle  # > 0: o braço está descendo... a mão ainda em cima
            dl = lean_of(t - lag) - lean_of(t)
            flexL, flexR = -7 * 0.7 * ds, 5 * 0.7 * ds  # graus em X (flexão do punho)
            sideL, sideR = -0.8 * 0.9 * dl, -0.8 * 0.9 * dl  # graus em Z (desvio lateral)
            if level >= 3:
                # Os braços pendem: o braço inteiro atrasa a troca de peso um pouco (pêndulo).
                swing = lean_of(t - 0.35) - lean_of(t)
                p.turn(LeftUpperArm=(0, 0, -0.5 * swing), RightUpperArm=(0, 0, -0.5 * swing),
                       LeftLowerArm=(0, 0, -0.4 * (lean_of(t - 0.55) - lean_of(t))),
                       RightLowerArm=(0, 0, -0.4 * (lean_of(t - 0.55) - lean_of(t))))
            p.turn(LeftHand=(flexL, 0, sideL), RightHand=(flexR, 0, sideR))
            # Tenodese: punho para trás (X < 0), dedos fecham; para a frente, abrem. Atrasados mais um pouco.
            tenL = -0.6 * (-7 * 0.7 * (settle_s(t - lag - 0.2) - settle_s(t - 0.2)))
            tenR = -0.6 * (5 * 0.7 * (settle_s(t - lag - 0.2) - settle_s(t - 0.2)))
            j = np.array((0, 1, 0.8, 0.5))
            left = RELAXED + wave(a * 2, 3.0) + tenL * j
            right = RELAXED + wave(a * 2 - 0.9, 2.5) + tenR * j
        if level >= 3:
            # As mãos respiram: abrem um pouco na inspiração, a onda vai junto; o punho gira de leve.
            bl = breath(t - 0.25, D / 3)  # um quarto de segundo depois do peito
            open_ = np.array((0, 1, 0.7, 0.4)) * (-4.0 * bl)
            left = left + open_
            right = right + open_ * 0.9
            p.turn(LeftHand=(0, 2.5 * (bl - 0.5), 0), RightHand=(0, -2.5 * (bl - 0.5), 0))
        p.close("Left", left)
        p.close("Right", right)
        plant_feet(p)
        p.lids(blink(t, 0.85, 3.75, 4.05, 5.0, 8.1))
        return p
    return idle


VARIANTS = {"today": A.idle, "v1": make(1), "v2": make(2), "v3": make(3)}
