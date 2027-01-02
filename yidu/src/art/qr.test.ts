import jsQR from 'jsqr';
import { qrArt } from './qr';
import { type Art, isPaint } from './shape';

/** Яскравість 0–255, як її бачить камера. */
const light = (hex: string) => [1, 3, 5].reduce((sum, at, i) => sum + parseInt(hex.slice(at, at + 2), 16) * [0.299, 0.587, 0.114][i], 0);

/** Малює лише суцільні квадратики: якщо камері досить їх, то хрестики згори вже не завадять. */
function photo({ art, size }: { art: readonly Art[]; size: number }, scale: number): Uint8ClampedArray {
  const side = Math.round(size * scale);
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  for (const p of art) {
    if (!isPaint(p) || !p.fill) continue;
    const tone = light(p.fill);
    for (const [, x, y, w, h] of p.d.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)h-[\d.]+z/g)) {
      const [x0, y0, x1, y1] = [+x, +y, +x + +w, +y + +h].map((n) => Math.round(n * scale));
      for (let row = y0; row < y1; row++)
        for (let col = x0; col < x1; col++) pixels.fill(tone, (row * side + col) * 4, (row * side + col) * 4 + 3);
    }
  }
  return pixels;
}
const read = (text: string, scale = 0.4) => {
  const qr = qrArt(text);
  const side = Math.round(qr.size * scale);
  return jsQR(photo(qr, scale), side, side)?.data;
};

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const noise = (length: number, seed: number) =>
  Array.from({ length }, (_, i) => ABC[(i * 7919 + seed * 104729 + i * i * 31) % ABC.length]).join('');

describe('вишитий QR', () => {
  it.each(Array.from({ length: 12 }, (_, i) => i))('живий код читається попри серце посередині, спроба %i', (seed) => {
    const text = `yidu://kin?f=${noise(22, seed)}.${noise(43, seed + 50)}`;
    expect(read(text)).toBe(text);
  });

  it.each([180, 320, 520])('знімок на %i знаків теж', (length) => {
    const text = `yidu://kin?f=s.${noise(length, length)}`;
    expect(read(text)).toBe(text);
  });

  it('довкола лишається чисте полотно: без нього камера не знаходить кутів', () => {
    const { art, size } = qrArt('yidu://kin');
    const xs = art.flatMap((p) => (isPaint(p) && p.fill ? [...p.d.matchAll(/M([\d.]+) /g)].map((m) => +m[1]) : [])).filter((x) => x > 0);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(30);
    expect(Math.max(...xs) + 10).toBeLessThanOrEqual(size - 30);
  });

  it("короткий текст теж читається: серце не з'їдає маленький код", () => {
    expect(read('yidu://kin')).toBe('yidu://kin');
  });
});
