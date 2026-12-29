#!/bin/bash
# 绿幕 MP4 -> 带 alpha 的 WebM（VP9）
# 用法: ./绿幕转透明动画.sh 输入.mp4 输出.webm [键色hex(默认0x00F700)]
FF="C:/Users/Tian/.workbuddy-ai/binaries/python/versions/3.13.12/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"
IN="$1"; OUT="$2"; KEY="${3:-0x00F700}"
# 注意：v2 以后素材绿幕色可能漂移，先用 ffmpeg 抽帧采样四角实测色再传 KEY
"$FF" -y -i "$IN" -vf "colorkey=$KEY:0.15:0.10,despill=type=green" \
  -pix_fmt yuva420p -c:v libvpx-vp9 -b:v 0 -crf 30 -cpu-used 4 -row-mt 1 "$OUT"
echo "转换完成，再运行 ./去黑边批量处理.sh 对输出目录处理一遍"
