#!/usr/bin/env bash
# Mux rendered frames + mixed audio into an Instagram Reels-ready MP4.
set -euo pipefail
S=${1:-louisiana}; cd "$(dirname "$0")"
FPS=$(python3 -c "import json;print(json.load(open('out/$S/meta.json')).get('fps',30))" 2>/dev/null || echo 30)
# --audio: replace only the sound of an existing file
O="out/$S/$S.mp4"; V="out/$S/video.mp4"; AF="${AF:-loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.79:level=false:latency=1}"   # a piece of music keeps its quiet parts with AF="volume=3dB,alimiter=limit=0.79:level=false:latency=1"
command -v fdkaac >/dev/null || { echo "need fdkaac: apt-get install -y fdkaac (ffmpeg's own AAC encoder adds clicks to these mixes)"; exit 1; }
if [ "${2:-}" = --audio ]; then ffmpeg -hide_banner -loglevel error -y -i "$O" -map 0:v -c copy "$V"
else ffmpeg -hide_banner -loglevel error -y -framerate "$FPS" -i "out/$S/frames/%05d.jpg" \
  -vf "scale=in_color_matrix=bt601:in_range=full:out_color_matrix=bt709:out_range=limited:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p" \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:v libx264 -preset medium -crf 18 -maxrate 20M -bufsize 40M -pix_fmt yuv420p -profile:v high -level 4.2 -bf 0 "$V"; fi
ffmpeg -hide_banner -loglevel error -y -i "out/$S/mix_raw.wav" -af "$AF" -ar 48000 -c:a pcm_s16le "out/$S/master.wav"
# An AAC file starts with 2048 samples of run-in. Players that skip the note about it (the edit list) play all sound 48 ms late, so the
# run-in is cut from the sound itself and the file needs no edit list; no B-frames for the same reason.
ffmpeg -hide_banner -loglevel error -y -i "out/$S/master.wav" -af "atrim=start_sample=2048,asetpts=N/SR/TB" -c:a pcm_s16le "out/$S/lead.wav"
# -w: left alone the encoder drops everything above 16 kHz, the sparkle of cymbals and tambourines
fdkaac -S -p 2 -f 2 -b 320000 -w 20000 -o "out/$S/audio.aac" "out/$S/lead.wav"; rm -f "out/$S/lead.wav"
ffmpeg -hide_banner -loglevel error -y -i "$V" -i "out/$S/audio.aac" -map 0:v -map 1:a -c copy -shortest -use_editlist 0 -movflags +faststart "$O"; rm -f "$V"
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate -of compact "$O"
# the sound in the file must follow the mix everywhere: an encoder click shows up as a large difference
python3 - "$S" <<'PY'
import subprocess, sys, numpy as np
s = sys.argv[1]
def r(p): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', p, '-vn', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2)
a, b = r(f'out/{s}/{s}.mp4'), r(f'out/{s}/master.wav'); n = min(len(a), len(b)); e = np.abs(a[2048:n] - b[2048:n]).max(1)
print(f'sound: {n / 48000:.2f} s, peak {np.abs(a).max():.3f}, largest difference from the mix {e.max():.3f} at {(e.argmax() + 2048) / 48000:.2f} s')
if e.max() > .12: sys.exit('click or shift in the encoded sound')
PY
