#!/usr/bin/env bash
# Spike #124: applies the prototype to a clean tree and builds the static site. Run it from
# the repository root, with `npm ci` done. Without ?sunset in the address the build shows
# today's scene; ?sunset=a and ?sunset=b show the two framings of the sunset.
set -euo pipefail
git apply docs/investigations/sunset-spike/prototype.patch
npm run build
