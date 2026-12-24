#!/bin/bash
# GIFs do loop do Idle: hoje e V1-V3 lado a lado (mãos em 2x2, corpo inteiro em linha), 24 qps, 10 s.
# $W: a pasta de trabalho onde render_idle.py gravou blender/frames/
W=${W:?defina W}
F=/usr/share/fonts/noto/NotoSans-Bold.ttf
OUT=$1; mkdir -p $OUT
lab() { echo "drawtext=fontfile=$F:text='$1':x=8:y=8:fontsize=$2:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=4"; }
for view in hands full; do
  in=(); i=0; f=""
  for v in today v1 v2 v3; do
    case $v in today) L="hoje";; v1) L="V1 curvas";; v2) L="V2 sobreposição";; v3) L="V3 respiração";; esac
    in+=(-framerate 24 -i $W/blender/frames/$v/$view/%04d.png)
    f="$f[$i]$(lab "$L" 16)[v$i];"; i=$((i+1))
  done
  if [ $view = hands ]; then st="[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0[g]"; else st="[v0][v1][v2][v3]hstack=inputs=4[g]"; fi
  ffmpeg -loglevel error -y "${in[@]}" -filter_complex "$f$st;[g]split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" -loop 0 $OUT/idle-$view.gif
  ls -la $OUT/idle-$view.gif
done
