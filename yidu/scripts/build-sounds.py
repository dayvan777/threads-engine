"""Звуки Їду: власний синтез, жодного чужого запису.

    python3 scripts/build-sounds.py

Потрібні numpy і ffmpeg. Кожен звук короткий, теплий і тихий: його чути, але він не перебиває музику в навушниках.
Після запису скрипт сам перевіряє гучність, тривалість і чи звук починається одразу.
"""

import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "assets/sounds"
# Щоразу той самий шум, тож і файли однакові.
RNG = np.random.default_rng(90180)


def line(seconds: float) -> np.ndarray:
    return np.arange(int(seconds * RATE)) / RATE


def ring(freq: float, decay: float, level: float = 1.0) -> np.ndarray:
    """Тон, який згасає: дерево, скло, струна."""
    x = line(decay * 7)
    return level * np.sin(2 * np.pi * freq * x) * np.exp(-x / decay)


def rustle(low: float, high: float, decay: float, level: float = 1.0) -> np.ndarray:
    """Шум у смузі частот: папір, тканина, удар."""
    size = max(256, int(decay * 7 * RATE))
    wide = np.fft.rfft(RNG.standard_normal(size))
    freq = np.fft.rfftfreq(size, 1 / RATE)
    band = np.exp(-((np.log2(np.maximum(freq, 1) / np.sqrt(low * high)) / (np.log2(high / low) / 2)) ** 4))
    out = np.fft.irfft(wide * band, size)
    return level * out / np.abs(out).max() * np.exp(-np.arange(size) / RATE / decay)


def mix(*parts: tuple[float, np.ndarray]) -> np.ndarray:
    """Складає шари, кожен зі своєї секунди."""
    out = np.zeros(max(int(at * RATE) + len(x) for at, x in parts))
    for at, x in parts:
        start = int(at * RATE)
        out[start : start + len(x)] += x
    return out


def stamp() -> np.ndarray:
    """Штамп: важкий удар у папір на дерев'яному столі. Нижче 200 герц телефон не грає, тож вага удару вища."""
    x = line(0.4)
    pitch = 118 + 150 * np.exp(-x / 0.02)
    body = np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-x / 0.06)
    return mix((0, body), (0, ring(286, 0.034, 0.6)), (0, ring(540, 0.016, 0.35)), (0, rustle(400, 2600, 0.011, 0.5)), (0.2, rustle(1100, 3600, 0.018, 0.05)))


def clack() -> np.ndarray:
    """Лелека клекоче: сухий дерев'яний дріб, який стихає."""
    beak = lambda lift: mix((0, ring(960 * lift, 0.013)), (0, ring(1540 * lift, 0.009, 0.6)), (0, ring(2430 * lift, 0.006, 0.3)), (0, rustle(1500, 4800, 0.003, 0.3)))
    beats = [(0.0, 0.7, 1.0), (0.074, 1.0, 1.03), (0.143, 0.85, 0.99), (0.207, 0.6, 1.02), (0.266, 0.38, 0.98)]
    return mix(*[(at, level * beak(lift)) for at, level, lift in beats])


def stitch() -> np.ndarray:
    """Блискавка: зубчики біжать дедалі швидше, і замок клацає."""
    parts, at = [], 0.0
    for i in range(22):
        level = 0.35 + 0.65 * np.sin(np.pi * (i + 1) / 24)
        parts.append((at, level * mix((0, rustle(1500, 5200, 0.0035)), (0, ring(1500 + 32 * i, 0.004, 0.35)))))
        at += 0.024 - 0.0006 * i
    return mix(*parts, (at + 0.01, mix((0, ring(310, 0.018, 0.5)), (0, ring(620, 0.009, 0.4)), (0, rustle(900, 3000, 0.004, 0.4)))))


def success() -> np.ndarray:
    """Цимбали: чотири струни вгору."""

    def string(freq: float) -> np.ndarray:
        layers = [(0, rustle(700, 3200, 0.003, 0.25))]
        for k, level in enumerate([1, 0.42, 0.18, 0.08], start=1):
            for tune in (1, 1.0018):  # струни в цимбалів подвійні
                layers.append((0, ring(freq * k * tune * np.sqrt(1 + 0.0004 * k * k), 0.2 / k**0.8, level / 2)))
        return mix(*layers)

    return mix((0, 0.75 * string(587.33)), (0.08, 0.7 * string(739.99)), (0.16, 0.8 * string(880.0)), (0.25, string(1174.66)))


def tea() -> np.ndarray:
    """Склянка чаю: ложечка торкає скло двічі."""
    glass = lambda f: mix((0, ring(f, 0.15)), (0, ring(f * 1.004, 0.15, 0.6)), (0, ring(f * 2.32, 0.06, 0.28)), (0, ring(f * 4.25, 0.02, 0.08)), (0, rustle(2500, 6000, 0.002, 0.12)))
    return mix((0, glass(1568)), (0.17, 0.62 * glass(1586)))


def tick() -> np.ndarray:
    """Перемикач: ґудзик докотився і став."""
    return mix((0, ring(330, 0.012)), (0, ring(820, 0.006, 0.4)), (0, rustle(700, 2600, 0.003, 0.3)), (0.034, 0.45 * mix((0, ring(470, 0.01)), (0, ring(1100, 0.005, 0.35)))))


# Найвища точка кожного звуку, у децибелах до межі. Удар може бути гучніший, часті звуки тихіші.
SOUNDS = {stamp: -7, clack: -16, stitch: -18, success: -18, tea: -22, tick: -18}
# Тиша в кінці: дуже короткий файл деякі плеєри обривають.
TAIL = 0.12


def finish(x: np.ndarray, peak: float) -> np.ndarray:
    # Дві мілісекунди розгону і м'який кінець: без клацання на краях.
    rise, fall = int(0.0015 * RATE), int(0.03 * RATE)
    x = x.copy()
    x[:rise] *= np.linspace(0, 1, rise)
    x[-fall:] *= np.linspace(1, 0, fall)
    x *= 10 ** (peak / 20) / np.abs(x).max()
    return np.concatenate([x, np.zeros(int(TAIL * RATE))])


def write(path: Path, x: np.ndarray) -> None:
    with tempfile.NamedTemporaryFile(suffix=".wav") as raw:
        with wave.open(raw.name, "wb") as f:
            f.setparams((1, 2, RATE, 0, "NONE", ""))
            f.writeframes((x * 32767).astype("<i2").tobytes())
        # Типовий кодер ffmpeg спотворює різкі удари на чотири децибели, "fast" лишає їх такими, як є.
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw.name, "-c:a", "aac", "-aac_coder", "fast", "-b:a", "96k", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact", "-movflags", "+faststart", path], check=True)


def read(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, "<f4")


OUT.mkdir(parents=True, exist_ok=True)
for make, peak in SOUNDS.items():
    path = OUT / f"{make.__name__}.m4a"
    write(path, finish(make(), peak))
    x = read(path)
    top = 20 * np.log10(np.abs(x).max())
    loud = np.abs(x) > np.abs(x).max() / 100
    start, end = np.argmax(loud) / RATE * 1000, (len(x) - np.argmax(loud[::-1])) / RATE
    assert abs(top - peak) < 1, f"{path.name}: гучність {top:.1f} замість {peak}"
    assert start < 6, f"{path.name}: починається аж через {start:.0f} мс"
    assert len(x) / RATE - end > 0.05, f"{path.name}: кінець обрізано"
    print(f"{path.name:12} {len(x) / RATE:.2f} с, чути {end:.2f} с, найгучніше {top:.1f} дБ, {path.stat().st_size / 1024:.1f} КБ")
