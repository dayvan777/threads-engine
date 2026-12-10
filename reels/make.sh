#!/usr/bin/env bash
# Full pipeline for one story: voice -> contact sheet -> frames -> audio -> mp4
set -euo pipefail
S=${1:?story name}; cd "$(dirname "$0")"
python3 tts.py "stories/$S"
node render.js "$S" sheet --safe      # review out/$S/contact_sheet_safe.jpg before the long render
node render.js "$S" frames --workers 4
python3 score.py "stories/$S"
python3 audio.py "stories/$S"
./encode.sh "$S"
