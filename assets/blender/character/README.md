# Character: source and rig

`build_character.py` models, colors and exports the character; `rig.py` holds the armature, the skin weights and the review poses. There is no `.blend`. Written with Blender 5.3.

```bash
blender --background --factory-startup --python-exit-code 1 \
  --python assets/blender/character/build_character.py -- \
  --glb public/models/character/vitor-character.glb --renders <dir> --only head,pose
```

`--renders` writes review images; `--only` limits them by name prefix (`body`, `head`, `pose`). Without `--renders`, the script only exports.

## What is in the GLB

| Node | What it is |
| --- | --- |
| `Character` | Root. 1 unit = 1 m, origin between the feet, facing +Z |
| `Body` | One skinned mesh, four materials: `character-skin`, `-hair`, `-cloth`, `-leather` |
| `Root` ... | 27 bones |
| `Hat` > `HatMesh` | The hat: a bone under `Head` carrying an ordinary mesh, two materials |

Colors are albedo times ambient occlusion in vertex colors: no textures. Export settings are in `export()`: Y up, skins with four influences, no animations, no texture coordinates. #22 has to turn `export_animations` on.

## Bones

```
Root
└ Hips
  ├ Spine
  │ └ Chest
  │   ├ Neck
  │   │ └ Head
  │   │   └ Hat
  │   ├ LeftShoulder  └ LeftUpperArm  └ LeftLowerArm  └ LeftHand  ├ LeftIndex, LeftFingers
  │   └ RightShoulder └ RightUpperArm └ RightLowerArm └ RightHand ├ RightIndex, RightFingers
  ├ LeftUpperLeg  └ LeftLowerLeg  └ LeftFoot  └ LeftToes
  └ RightUpperLeg └ RightLowerLeg └ RightFoot └ RightToes
```

Left and right are the character's. There are no eye or eyelid bones.

**Axes.** Every bone has an identity rest rotation, so its local axes are the character's: X = its left, Y = up, Z = forward. The same angles work in Blender (`pose_bone.rotation_euler`) and in three.js (`bone.rotation`).

| Rotation | Effect |
| --- | --- |
| `+x` | Lean or nod forward; hanging limb swings back; knee bends |
| `-x` | Limb rises forward; elbow bends |
| `+y` | Turns left |
| `+z` | Tilts right; hanging left arm moves outward (right arm: `-z`) |

Bones all point up instead of along the limb, so Blender's built-in IK does not work on them. Use FK or compute the angles.

## Releasing the hat

It follows the head by default. Two ways to release it:

- **At runtime:** `character.attach(hat)`, where `hat = character.getObjectByName("Hat")`. It keeps its place in the world; then set its position and rotation. Put it back with `head.attach(hat)` and the local transform saved before. `leftHand.attach(hat)` makes a hand carry it.
- **Inside a clip:** key the `Hat` bone. Its parent is `Head`, so set `pose_bone.matrix` (armature space) on every frame while the hat is off; `apply_pose("supine")` in `rig.py` is an example.

The bone sits at the center of the head opening. The mesh leans back 6 degrees, as worn: to lay it flat, rotate the bone `+6` degrees in X. On flat ground the bone is about 0.012 m up.

## Changing it

- **Color:** the palette at the top of `build_character.py`.
- **Weights:** functions of rest position in `rig.py`. Garments that overlap share them (`torso` and `leg` blend over the same heights); change both or the trousers will poke through the blazer.
- **Photographs** are private: never commit them, derivatives, file names or local paths. Cite logical IDs from the [reference matrix](../../../docs/references/reference-matrix.md).
