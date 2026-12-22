#!/usr/bin/env bash
# Spike #157: applies the prototype to a clean tree and builds the static site. Run it from
# the repository root, with `npm ci` done. Without ?wind in the address the build shows
# today's scene; ?wind=all, or a list such as ?wind=papers,petals, turns parts of it on.
# ?probe also records how far the papers move from their links (window.__paperProbe).
set -euo pipefail
git apply docs/investigations/wind-spike/prototype.patch
npm run build
