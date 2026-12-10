"""Procedural paper textures (no external assets)."""
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
rng = np.random.default_rng(7)
W, H = 1080, 1920

def noise(scale, w=W, h=H):
    n = rng.standard_normal((h, w))
    return gaussian_filter(n, scale) / (gaussian_filter(n, scale).std() + 1e-9)

# multiply overlay: white = no change, darker = stains/grain
lum = np.ones((H, W))
lum -= 0.010 * noise(80) + 0.008 * noise(20) + 0.012 * noise(3) + 0.035 * np.abs(noise(0.8)) * 0.6
# fibers
for _ in range(900):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    a, L = rng.uniform(0, np.pi), rng.uniform(6, 30)
    t = np.linspace(0, 1, 40)
    xs = (x + np.cos(a) * L * t).astype(int).clip(0, W - 1)
    ys = (y + np.sin(a) * L * t + 2 * np.sin(t * 6)).astype(int).clip(0, H - 1)
    lum[ys, xs] -= rng.uniform(0.02, 0.06)
# a couple of soft stains / foxing
yy, xx = np.mgrid[0:H, 0:W]
for _ in range(3):
    cx, cy, r = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(40, 220)
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    ring = np.exp(-((d - 1) ** 2) / 0.01) * 0.02 + np.exp(-d ** 2) * 0.008
    lum -= ring
# vignette
vx, vy = (xx / W - 0.5) * 2, (yy / H - 0.5) * 2
lum -= 0.16 * np.clip(np.sqrt(vx ** 2 * 0.9 + vy ** 2 * 0.6) - 0.55, 0, None) ** 1.5
lum = gaussian_filter(lum, 0.6).clip(0.6, 1)
rgb = np.stack([lum, lum * 0.985, lum * 0.95], -1)  # warm tint in shadows
Image.fromarray((rgb * 255).astype(np.uint8)).save("assets/paper_overlay.png")

# small card paper (lighter, used for title cards)
cw, ch = 760, 420
c = np.ones((ch, cw)) * 0.955 - 0.02 * noise(20, cw, ch) - 0.012 * noise(2, cw, ch)
cr = np.stack([c * 0.99, c * 0.985, c * 0.965], -1).clip(0, 1)
Image.fromarray((cr * 255).astype(np.uint8)).save("assets/card_paper.png")
print("ok")
