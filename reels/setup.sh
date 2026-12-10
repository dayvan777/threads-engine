#!/usr/bin/env bash
# One-time setup: npm deps, python deps, Kokoro TTS model, Natural Earth rivers/lakes, textures, geo bundle.
set -euo pipefail; cd "$(dirname "$0")"
npm install
pip install kokoro-onnx soundfile numpy scipy pillow mido pedalboard
sudo apt-get install -y fluidsynth fluid-soundfont-gm || apt-get install -y fluidsynth fluid-soundfont-gm
mkdir -p models data
R=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -f models/kokoro-v1.0.onnx ] || curl -L -o models/kokoro-v1.0.onnx $R/kokoro-v1.0.onnx
[ -f models/voices-v1.0.bin ] || curl -L -o models/voices-v1.0.bin $R/voices-v1.0.bin
B=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
for f in ne_50m_lakes ne_10m_rivers_lake_centerlines; do [ -f data/$f.geojson ] || curl -L -o data/$f.geojson $B/$f.geojson; done
python3 make_textures.py
python3 build_data.py
