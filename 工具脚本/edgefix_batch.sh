#!/bin/bash
FF="C:/Users/Tian/.workbuddy-ai/binaries/python/versions/3.13.12/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
SRC_DIR="/e/MUSE AI桌宠文件/02-成品/带透明通道动画"
WORK=/c/llama-test/edgefix_batch
mkdir -p "$WORK"
for src in "$SRC_DIR"/*.webm; do
  name=$(basename "$src" .webm)
  echo "=== $name ==="
  mkdir -p "$WORK/$name"
  rm -f "$WORK/$name"/frame_*.png
  "$FF" -y -v error -c:v libvpx-vp9 -i "$src" "$WORK/$name/frame_%04d.png" || { echo "EXTRACT FAIL $name"; continue; }
  python /c/llama-test/edgefix_process.py "$WORK/$name" || { echo "PROCESS FAIL $name"; continue; }
  "$FF" -y -v error -framerate 24 -i "$WORK/$name/frame_%04d.png" -pix_fmt yuva420p -c:v libvpx-vp9 -b:v 0 -crf 30 -cpu-used 4 -row-mt 1 "$WORK/$name.webm" && echo "OK $name.webm"
  rm -f "$WORK/$name"/frame_*.png
done
echo "=== BATCH DONE ==="
ls "$WORK"/*.webm | wc -l
