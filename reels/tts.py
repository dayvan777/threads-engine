"""Generate per-line voiceover with Kokoro and write timing.json.
usage: python tts.py stories/<name>"""
import json, sys, os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

story = sys.argv[1]
cfg = json.load(open(os.path.join(story, "script.json")))
here = os.path.dirname(os.path.abspath(__file__))
k = Kokoro(os.path.join(here, "models/kokoro-v1.0.onnx"), os.path.join(here, "models/voices-v1.0.bin"))
SR = 24000
LEAD, GAP = 0.35, 0.28          # silence before first line / between lines
os.makedirs(os.path.join(story, "audio"), exist_ok=True)
chunks, timing, t = [np.zeros(int(LEAD * SR), np.float32)], [], LEAD
for i, item in enumerate(cfg["lines"]):
    line = item["text"] if isinstance(item, dict) else item
    gap = item.get("pause", GAP) if isinstance(item, dict) else GAP
    a, sr = k.create(line, voice=cfg.get("voice", "af_heart"), speed=cfg.get("speed", 1.0), lang="en-us")
    assert sr == SR
    # trim leading/trailing near-silence so gaps are controlled by us
    nz = np.where(np.abs(a) > 0.01)[0]
    a = a[max(0, nz[0] - 600): nz[-1] + 1800]
    dur = len(a) / SR
    timing.append({"i": i, "text": line, "cap": item.get("cap", line) if isinstance(item, dict) else line, "start": round(t, 3), "end": round(t + dur, 3)})
    chunks += [a.astype(np.float32), np.zeros(int(gap * SR), np.float32)]
    t += dur + gap
voice = np.concatenate(chunks + [np.zeros(int(0.8 * SR), np.float32)])
sf.write(os.path.join(story, "audio/voice.wav"), voice, SR)
json.dump({"duration": round(len(voice) / SR, 3), "lines": timing}, open(os.path.join(story, "timing.json"), "w"), indent=1)
print(json.dumps(timing, indent=0)); print("total", len(voice) / SR)
