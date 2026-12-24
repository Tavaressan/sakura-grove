#!/bin/bash
# GIFs finais do #198, a partir dos quadros de capture.mjs (10 qps), só o resultado: o Idle em #grove,
# recortado em volta dele, e a chegada ao perfil. $W: a pasta com cap/idle e cap/motion.
# O hqdn3d tira o ruído do JPEG e o tremor da grama, que sozinhos dobravam o tamanho.
W=${W:?defina W}
OUT=$1; mkdir -p $OUT
pal="split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle"
gif() { # $1 pasta dos quadros, $2 filtros, $3 saída
  ffmpeg -loglevel error -y -framerate 10 -i $1/%04d.jpg -vf "$2,hqdn3d=4:4:6:6,$pal" -loop 0 $OUT/$3.gif
}
gif $W/cap/idle/idle-after-d crop=240:330:460:450 final-idle-1440
gif $W/cap/idle/idle-after-p crop=240:400:90:850 final-idle-390
gif $W/cap/motion/arr-after-d scale=480:300:flags=lanczos final-arrival-1440
gif $W/cap/motion/arr-after-p scale=195:422:flags=lanczos final-arrival-390
ls -l $OUT/*.gif
