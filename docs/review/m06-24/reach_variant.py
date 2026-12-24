"""Amostra #198: o LookAtSakura com a ponta do indicador encostando na flor do galho baixo.

Hoje a ponta para 6 cm abaixo e atrás do centro da flor (medido na malha): de longe parece tocar, de perto não.
Aqui a pose é a de hoje e, por cima, o punho vai por IK até onde a ponta encosta na flor, com a mesma
orientação da mão; o ajuste entra com a subida do braço. Depois disso a ponta fica parada na flor enquanto
ele respira."""
import math
import numpy as np
import animation as A
from animation import Vector, ease

C, TH = np.array((1.45, 0.02, -0.45)), 2.4
FLOWER = np.array((1.630, 1.639, -0.698))  # a instância em Sakura_Hero_Blossoms_Stalked mais perto de BLOSSOM_FACE
EYES = C + np.array((0, 1.6, 0))
PROFILE_CAMERA = np.array((4.013, 1.47, 3.118))
unit = lambda v: v / np.linalg.norm(v)
TOWARD = unit(unit(EYES - FLOWER) + unit(PROFILE_CAMERA - FLOWER))  # para onde a flor olha (build_grove.py)


def to_char(w):
    d = np.asarray(w) - C
    return Vector((d[0] * math.cos(TH) - d[2] * math.sin(TH), d[1], d[0] * math.sin(TH) + d[2] * math.cos(TH)))


TIP_LOCAL = None  # a ponta do indicador no espaço do osso LeftIndex3, medida na malha antes do bake


def make(below=0.012, front=0.008):
    target = to_char(FLOWER + np.array((0, -below, 0)) + TOWARD * front)

    def look(t):
        p = A.look_at_sakura(t)
        w = ease(t, 0.7, 2.3)
        if w <= 0 or TIP_LOCAL is None:
            return p
        P, G = p.forward()
        tip = P["LeftIndex3"] + G["LeftIndex3"] @ TIP_LOCAL
        wrist = P["LeftHand"] + (target - tip) * w
        elbow = (P["LeftLowerArm"] - (P["LeftUpperArm"] + P["LeftHand"]) / 2).normalized()
        p.arm("Left", wrist, elbow, G["LeftHand"].copy())
        return p
    return look
