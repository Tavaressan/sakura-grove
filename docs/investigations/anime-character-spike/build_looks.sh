#!/usr/bin/env bash
# Spike #109: builds the three variants of the character and optimizes them like the
# published model. Run it from the repository root, after applying prototype.patch.
set -euo pipefail
export PYTHONDONTWRITEBYTECODE=1
for look in "face:--anime" "idle:--lively" "face-idle:--anime --lively"; do
  # shellcheck disable=SC2086
  blender --background --factory-startup --python-exit-code 1 \
    --python assets/blender/character/build_character.py -- ${look#*:} \
    --glb "assets/source-models/character/vitor-character-${look%%:*}.glb" | grep CHARACTER
done
npm run models:optimize
