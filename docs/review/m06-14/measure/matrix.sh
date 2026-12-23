#!/bin/bash
# Uso: matrix.sh <before|after>: roda todos os casos contra o build servido em 3173.
W=<scratch>/w173
cd $W
v=$1
run(){ tag=$1; shift; echo "== $tag $*"; timeout 300 node repro.mjs $tag "$@" 2>&1 | python3 summarize.py; }
for m in resize scroll both; do run $v-390-$m 390 844 336 $m; run $v-360-$m 360 640 280 $m; done
DESKTOP=1 run $v-desktop 1440 900 0 none
DESKTOP=1 FROM_FIELD=1 run $v-desktop-field 1440 900 0 none
REDUCED=1 run $v-390-resize-reduced 390 844 336 resize
REDUCED=1 run $v-390-both-reduced 390 844 336 both
