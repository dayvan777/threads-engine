#!/usr/bin/env bash
# Mux rendered frames + mixed audio into an Instagram Reels-ready MP4.
set -euo pipefail
S=${1:-louisiana}; cd "$(dirname "$0")"
FPS=$(python3 -c "import json;print(json.load(open('out/$S/meta.json')).get('fps',30))" 2>/dev/null || echo 30)
ffmpeg -hide_banner -loglevel error -y -framerate "$FPS" -i "out/$S/frames/%05d.jpg" -i "out/$S/mix_raw.wav" \
  -c:v libx264 -preset slow -crf 21 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -profile:v high -level 4.2 -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.79:level=false" -c:a aac -b:a 192k -ar 48000 -shortest "out/$S/$S.mp4"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate -of compact "out/$S/$S.mp4"
