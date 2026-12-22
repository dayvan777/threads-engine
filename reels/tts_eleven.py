"""Re-voice a story with ElevenLabs at the voice's natural pace. Each line is generated separately (with
neighbouring lines as context) and trimmed; the original pauses between lines are kept. The original
timing is saved once as timing_authored.json, and the engine and score.py map scene times from it to the
new voice timing, so cards, camera and music stay in sync.

usage: python tts_eleven.py stories/<name> <voice_id> [model_id]
The API key is not read here: the network proxy adds it to requests to api.elevenlabs.io.
Generated lines are cached in stories/<name>/audio/el/ so re-running costs no characters."""
import json, os, subprocess, sys, urllib.request
import numpy as np, soundfile as sf

story, voice_id = sys.argv[1], sys.argv[2]
model = sys.argv[3] if len(sys.argv) > 3 else "eleven_multilingual_v2"
SR, TEMPO = 24000, float(os.environ.get("TEMPO", "1.06"))  # gentle pace-up for Reels
cfg = json.load(open(f"{story}/script.json"))
FRESH = not os.path.exists(f"{story}/timing.json")  # new story: timing comes straight from this voice
if FRESH:  # pseudo-authored timing: zero-length lines at the script's pauses, so no warp file is written
    items = [l if isinstance(l, dict) else {"text": l} for l in cfg["lines"]]
    timing = {"duration": 0.35 + sum(l.get("pause", .35) for l in items) + .55,
              "lines": [{"i": i, "text": l["text"], "cap": l.get("cap", l["text"]), "start": 0.35, "end": 0.35} for i, l in enumerate(items)]}
    t0 = 0.35
    for i, l in enumerate(items): timing["lines"][i]["start"] = timing["lines"][i]["end"] = round(t0, 3); t0 += l.get("pause", .35)
else:
    timing = json.load(open(f"{story}/timing.json"))
texts = [l["text"] if isinstance(l, dict) else l for l in cfg["lines"]]
cache = f"{story}/audio/el"; os.makedirs(cache, exist_ok=True)

def fetch(i):
    path = f"{cache}/{voice_id}_{i:02d}.mp3"
    if not os.path.exists(path):
        body = {"text": texts[i], "model_id": model,
                "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.15, "use_speaker_boost": True}}
        if i > 0: body["previous_text"] = texts[i - 1]
        if i + 1 < len(texts): body["next_text"] = texts[i + 1]
        req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128",
                                     data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "xi-api-key": "proxy-injected"})
        open(path, "wb").write(urllib.request.urlopen(req, timeout=120).read())
    return path

def decode(path, tempo=1.0):
    af = ["-af", f"atempo={tempo:.4f}"] if tempo > 1.001 else []
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, *af, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32)
    nz = np.where(np.abs(a) > 0.01 * np.abs(a).max())[0]
    a = a[max(0, nz[0] - 480): nz[-1] + 1440]
    gap = float(os.environ.get("MAXGAP", "0"))   # seconds: longer silences inside a line are shortened to this
    if gap > 0:
        h = SR // 100; env = np.array([np.abs(a[k:k + 3 * h]).max() for k in range(0, len(a), h)]); quiet = env < .012 * np.abs(a).max(); keep = np.ones(len(a), bool); k = 0
        while k < len(quiet):
            j = k
            while j < len(quiet) and quiet[j]: j += 1
            if j - k > gap * 100 and j < len(quiet) and k > 0: m = int(gap * 50); keep[(k + m) * h:(j - m) * h] = False
            k = max(j, k + 1)
        a = a[keep]
    return a

if not FRESH and not os.path.exists(f"{story}/timing_authored.json"):
    json.dump(timing, open(f"{story}/timing_authored.json", "w"), indent=1)
auth = timing if FRESH else json.load(open(f"{story}/timing_authored.json")); A = auth["lines"]
clips, t, lines = [], A[0]["start"], []
for i, ln in enumerate(A):
    a = decode(fetch(i), TEMPO); d = len(a) / SR
    lines.append({**ln, "start": round(t, 3), "end": round(t + d, 3)}); clips.append(a)
    print(f"{i:2d} authored {ln['end'] - ln['start']:5.2f}s  voice {d:5.2f}s")
    if i + 1 < len(A): t += d + (A[i + 1]["start"] - ln["end"])
total = round(lines[-1]["end"] + (auth["duration"] - A[-1]["end"]), 3)
voice = np.zeros(int(total * SR) + SR, np.float32)
for ln, a in zip(lines, clips): s0 = int(ln["start"] * SR); voice[s0:s0 + len(a)] += a
timing = {"duration": total, "lines": lines}
voice = voice[:int(total * SR)] * (0.9 / np.abs(voice).max())
sf.write(f"{story}/audio/voice.wav", voice, SR)
json.dump(timing, open(f"{story}/timing.json", "w"), indent=1)
cfg["voice"], cfg["engine"] = voice_id, f"elevenlabs:{model}"; cfg.pop("speed", None)
json.dump(cfg, open(f"{story}/script.json", "w"), indent=1, ensure_ascii=False)
print("ok", story, "authored", auth["duration"], "-> new", total)
