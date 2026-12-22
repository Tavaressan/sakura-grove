#!/usr/bin/env bash
# Spike #156: applies the prototype to a clean tree, makes the ume's GLBs and builds the static
# site. Run it from the repository root, with `npm ci` done and Blender 5.3 on the PATH. Without
# ?dawn or ?ume in the address the build shows today's scene (dawn-spike.md lists the others).
set -euo pipefail
dir=docs/investigations/dawn-spike
tmp=$(mktemp -d)
git apply "$dir/prototype.patch"
for variant in full lite; do
  blender --background --factory-startup --python-exit-code 1 \
    --python "$dir/build_ume.py" -- "$tmp/ume-$variant.glb" "$variant"
done
node "$dir/optimize_ume.mjs" "$tmp/ume-full.glb" public/models/environment/ume.glb
node "$dir/optimize_ume.mjs" "$tmp/ume-lite.glb" public/models/environment/ume-lite.glb
rm -rf "$tmp"
npm run build
