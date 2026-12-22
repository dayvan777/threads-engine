#!/usr/bin/env bash
# Mux rendered frames + mixed audio into an Instagram Reels-ready MP4.
set -euo pipefail
S=${1:-louisiana}; cd "$(dirname "$0")"
FPS=$(python3 -c "import json;print(json.load(open('out/$S/meta.json')).get('fps',30))" 2>/dev/null || echo 30)
ffmpeg -hide_banner -loglevel error -y -framerate "$FPS" -i "out/$S/frames/%05d.jpg" -i "out/$S/mix_raw.wav" \
  -vf "scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=limited:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p" \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:v libx264 -preset medium -crf 18 -maxrate 25M -bufsize 50M -pix_fmt yuv420p -profile:v high -level 4.2 -movflags +faststart \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.79:level=false" -c:a aac -b:a 256k -ar 48000 -shortest "out/$S/$S.mp4"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate -of compact "out/$S/$S.mp4"
# the AAC encoder can add a click of its own (seen at 192k): the encoded peak must stay near the peak of the mix
python3 - "$S" <<'PY'
import subprocess, sys, numpy as np
s = sys.argv[1]; af = 'loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.79:level=false'
def r(p, *f): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vn', *f, '-f', 'f32le', '-ar', '48000', '-ac', '2', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2)
a, b = np.abs(r(f'out/{s}/{s}.mp4')).max(1), np.abs(r(f'out/{s}/mix_raw.wav', '-af', af)).max(1)
print(f'audio peak: file {a.max():.3f} at {a.argmax() / 48000:.2f} s, mix {b.max():.3f}')
if a.max() > b.max() * 1.15 + .02: sys.exit('AAC click: try another audio bitrate')
PY
