"""camj de uma pose do celular: python3 camj.py x y z yaw pitch floor [left] -> JSON (night-a no desktop, a pose no celular)."""
import json, math, sys
x, y, z, yaw, pitch, floor = map(float, sys.argv[1:7])
a, b = math.radians(yaw), math.radians(pitch)
t = [round(x + math.sin(a) * math.cos(b) * 12.8, 2), round(y + math.sin(b) * 12.8, 2), round(z - math.cos(a) * math.cos(b) * 12.8, 2)]
cam = {"constellations": {"position": [12.6, 3.5, -4], "target": [9.52, 2.24, -16.36],
                          "narrow": {"position": [x, y, z], "target": t, "minHfov": 52}},
       "horizon": {"via": [14, 3.8, -12], "targetVia": [2, 2.4, -10]}, "sky": {"floorNarrow": floor}}
if len(sys.argv) > 7:
    cam["sky"]["leftNarrow"] = float(sys.argv[7])
print(json.dumps(cam, separators=(",", ":")))
