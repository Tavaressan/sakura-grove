#!/usr/bin/env bash
# Serve pages/ na 3177 e mede cada embed num perfil novo do Brave headless (CDP 9377), sem clicar em nada.
# Uso: ./run.sh <pasta de saída>
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=${1:?pasta de saída}
mkdir -p "$OUT"
(cd "$HERE/pages" && exec python3 -m http.server 3177 --bind 127.0.0.1 >/dev/null 2>&1) &
SRV=$!
sleep 1
for c in blank yt-nocookie yt spotify; do
  PROF=$(mktemp -d)
  /opt/brave-bin/brave --headless=new --remote-debugging-port=9377 --user-data-dir="$PROF" --use-angle=vulkan --enable-features=Vulkan --ignore-gpu-blocklist --enable-gpu --no-first-run --autoplay-policy=user-gesture-required about:blank >/dev/null 2>&1 &
  BR=$!
  for _ in $(seq 1 30); do curl -s http://127.0.0.1:9377/json/version >/dev/null && break; sleep 0.5; done
  echo -n "$c: "; node "$HERE/measure.mjs" 9377 "http://127.0.0.1:3177/$c.html" "$OUT/embed-$c" 15000
  kill $BR; wait $BR 2>/dev/null
  rm -rf "$PROF"
done
kill $SRV; wait $SRV 2>/dev/null
