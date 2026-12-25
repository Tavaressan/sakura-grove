# Character: source, rig and animation

`build_character.py` models, colors and exports the character; `rig.py` holds the armature, the skin weights and the review poses; `animation.py` holds the clips. There is no `.blend`. Written with Blender 5.3.

```bash
blender --background --factory-startup --python-exit-code 1 \
  --python assets/blender/character/build_character.py -- \
  --glb assets/source-models/character/vitor-character.glb --renders <dir> --only head,pose
```

`--renders` writes review images; `--only` limits them by name prefix (`body`, `head`, `pose`). Without `--renders`, the script only exports.

## What is in the GLB

| Node | What it is |
| --- | --- |
| `Character` | Root. 1 unit = 1 m, origin between the feet, facing +Z |
| `Body` | One skinned mesh, seven materials: `character-skin`, `-eye`, `-satin` (tie), `-hair`, `-jacket`, `-cloth` (shirt, trousers, socks), `-leather` |
| `Root` ... | 64 bones, including three joints for each finger and thumb |
| `Hat` > `HatMesh` | The hat: a bone under `Head` carrying an ordinary mesh, two materials: `character-straw`, `-band` |
| `Idle`, `Walk`, `LookAtSakura`, `LyingDown` | Animation clips |

Colors are albedo times ambient occlusion in vertex colors: no textures. The occlusion is softer on the eyes, skin and hair. The weave of the jacket, the tie and the straw is drawn by the site, from the material's name and the rest position (`scene/fabric.ts`): rename a material there too. The brows, the lips, the clipped hair and the irises are not in the model either: the site paints them on it by rest position (`scene/face.ts`), with the curves of the mouth, the eye and the hairline at the temple (`temple()`) repeated from `build_character.py`. Change both.

The alpha of the vertex colors is a mark, not transparency: on the skin, how dense the clipped hair is (1 = an upper lid, left unpainted), a little past the temple's hairline, where the site cuts it; on the eyes, 1 = the eyeball, 0 = the lashes. Export settings are in `export()`: Y up, skins with four influences, one clip per NLA track sampled at 24 fps, no texture coordinates.

## Bones

```
Root
└ Hips
  ├ Spine
  │ └ Chest
  │   ├ Breast
  │   ├ Neck
  │   │ └ Head
  │   │   ├ Hat
  │   │   ├ LeftLid, RightLid
  │   │   ├ LeftEye, RightEye
  │   │   ├ LeftBrow, RightBrow
  │   │   ├ LeftCheek, RightCheek
  │   │   └ LeftMouth, RightMouth
  │   ├ LeftShoulder  └ LeftUpperArm  └ LeftLowerArm  └ LeftHand
  │   │                                                        ├ LeftThumb1-3
  │   │                                                        └ LeftIndex, Middle, Ring, Little1-3
  │   └ RightShoulder └ RightUpperArm └ RightLowerArm └ RightHand
  │                                                            ├ RightThumb1-3
  │                                                            └ RightIndex, Middle, Ring, Little1-3
  ├ LeftUpperLeg  └ LeftLowerLeg  └ LeftFoot  └ LeftToes
  └ RightUpperLeg └ RightLowerLeg └ RightFoot └ RightToes
```

Left and right are the character's. `LeftLid` and `RightLid` close the upper eyelids: `+x` by `LID_CLOSED` (46 degrees) is shut. `LeftEye` and `RightEye` move no vertex: the site reads the turn of `LeftEye` and slides both painted irises by it. The brow, cheek and mouth bones carry small expressions (`Pose.express`). `Breast` only shifts: it brings the front of the chest forward when he breathes.

**Axes.** Every bone has an identity rest rotation, so its local axes are the character's: X = its left, Y = up, Z = forward. The same angles work in Blender (`pose_bone.rotation_euler`) and in three.js (`bone.rotation`).

| Rotation | Effect |
| --- | --- |
| `+x` | Lean or nod forward; hanging limb swings back; knee bends |
| `-x` | Limb rises forward; elbow bends |
| `+y` | Turns left |
| `+z` | Tilts right; hanging left arm moves outward (right arm: `-z`) |

Bones all point up instead of along the limb, so Blender's built-in IK does not work on them. Use FK or compute the angles.

## Clips

| Clip | Duration | Loop |
| --- | --- | --- |
| `Idle` | 24 s | All of it: at 6 s he touches the brim of his hat, at 15 s he straightens his left cuff |
| `Walk` | 1.2 s | All of it, in place; the feet do not slide at 0.8 m/s |
| `LookAtSakura` | 12.6 s | Plays to 2.6 s, then loops 2.6-12.6 s: the fingertip leaves the flower once and touches it again |
| `LyingDown` | 19 s | Plays to 9 s, then loops 9-19 s: he looks toward the hat and back, and the raised knee sways. Moves the body backward, from the hips; `Root` stays put |

Each clip is a function of time in `animation.py` that returns a pose, baked frame by frame on export. It has its own two-bone IK for feet and hands. `Idle`, `LookAtSakura` and `LyingDown` start from the same standing pose. The times where the loops begin are repeated in `src/components/experience/scene/characterAnimator.ts`: change both.

## Releasing the hat

It follows the head by default. Every clip keys the `Hat` bone, and `LyingDown` uses it to put the hat in the hand and on the ground. Two ways to move it:

- **At runtime:** move `HatMesh`, not `Hat`: the animation writes the bone on every frame. `character.attach(hatMesh)` keeps its place in the world; then set its position and rotation. Put it back with `hat.attach(hatMesh)` and the local transform saved before.
- **Inside a clip:** set `pose.hat` in `animation.py` to a position and rotation in the character's space.

The bone sits at the center of the head opening. The mesh leans back 3 degrees, as worn (`HAT_TILT` in `rig.py`): to lay it flat, rotate the bone `+3` degrees in X. On flat ground the bone is about 0.012 m up.

The crown is lower than the top of the hair: the site does not draw the hair that is inside it (`scene/face.ts`), so a hat that is hidden instead of moved away still hides the hair.

## Changing it

- **Seams:** `seam()` lays a narrow ribbon with a dark groove on a surface (`surface()`). For one seen from afar, lower `soft`, or it breaks into dashes.
- **Color:** the palette at the top of `build_character.py`.
- **Weights:** functions of rest position in `rig.py`. Garments that overlap share them (`torso` and `trousers` blend over the same heights); change both or the trousers will poke through the blazer.
- **Photographs** are private: never commit them, derivatives, file names or local paths. Cite logical IDs from the [reference matrix](../../../docs/references/reference-matrix.md).
