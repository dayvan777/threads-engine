// eight little pictures, one per gate, 64 x 64, drawn in the current colour
const s = (d, w = 4.5) => `<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`, f = d => `<g fill="currentColor">${d}</g>`;
export const ICON = {
  coast: f('<path d="M4 34C16 30 22 18 34 14 44 11 52 13 60 10V6H4Z" opacity=".9"/>') + s('<path d="M4 46c5-6 9-6 14 0s9 6 14 0 9-6 14 0 9 6 14 0M4 57c5-6 9-6 14 0s9 6 14 0 9-6 14 0 9 6 14 0"/>'),
  volcano: f('<path d="M4 58 23 27c2-3 5-2 6 0l3 3 3-3c1-2 4-3 6 0L60 58Z"/>') + s('<path d="M32 19V6M22 19 15 9M42 19l7-10"/>'),
  desert: f('<path d="M27 58V15a5.5 5.5 0 0 1 11 0v43Z"/>') + s('<path d="M27 42h-6c-5 0-7-3-7-8v-6M38 36h6c5 0 7-3 7-8v-5"/>', 7.5) + s('<path d="M8 60h48"/>'),
  rainforest: f('<path d="M32 30C24 16 12 16 5 25c10-2 17 0 24 7-9-2-17 3-18 13 6-8 12-11 20-11ZM32 30c8-14 20-14 27-5-10-2-17 0-24 7 9-2 17 3 18 13-6-8-12-11-20-11ZM32 31C29 20 32 9 40 5c-3 8-3 15-6 26Z"/>') + s('<path d="M32 32c2 9 2 18-1 28"/>', 5.5),
  reef: s('<path d="M32 60V34M32 46C22 46 17 40 17 30V20M32 42c10 0 15-6 15-15v-9M17 30c-6 0-9-4-9-9M47 27c6 0 9-4 9-8M32 34c0-8-5-10-5-18V8M32 32c0-6 5-8 5-14"/>', 5.5),
  glacier: s('<path d="M32 5v54M8.600 18.500l46.800 27M55.400 18.500l-46.800 27M24 9l8 7 8-7M24 55l8-7 8 7M8 29l10-3.500L16 15M56 35l-10 3.500L48 49M56 29l-10-3.500L48 15M8 35l10 3.500L16 49"/>', 4.5),
  oceans: f('<path d="M27 4h10c-3 10 4 18 1 28s2 18-1 28H27c3-10-4-18-1-28S24 14 27 4Z"/>') + s('<path d="M3 20c3-4 6-4 9 0s6 4 9 0M3 34c3-4 6-4 9 0s6 4 9 0M3 48c3-4 6-4 9 0s6 4 9 0M43 20c3-4 6-4 9 0s6 4 9 0M43 34c3-4 6-4 9 0s6 4 9 0M43 48c3-4 6-4 9 0s6 4 9 0"/>', 4),
  equator: s('<circle cx="32" cy="32" r="24"/><path d="M32 8c-9 7-13 15-13 24s4 17 13 24M32 8c9 7 13 15 13 24s-4 17-13 24"/>', 3.5) + f('<path d="M2 28h60v8H2Z"/>'),
};
export const KEYS = ['coast', 'volcano', 'desert', 'rainforest', 'reef', 'glacier', 'oceans', 'equator'], SIGN = ['A COAST', 'A VOLCANO', 'A DESERT', 'A RAINFOREST', 'A CORAL REEF', 'A GLACIER', 'TWO OCEANS', 'THE EQUATOR'];
export const svg = (k, px, col) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 64 64" color="${col}">${ICON[k]}</svg>`;
// an enamel sign for the machine: number, words, picture
export async function sign(i) {
  await Promise.all(['600 128px "EB Garamond"', '64px "Special Elite"'].map(f => document.fonts.load(f, 'A1')));
  const W = 1280, H = 262, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  rr(4, 4, W - 8, H - 8, 26); g.fillStyle = '#f3e8cf'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#2a2620'; rr(18, 18, W - 36, H - 36, 16); g.stroke();
  g.fillStyle = '#b8402c'; rr(36, 36, 190, H - 72, 8); g.fill(); g.fillStyle = '#fbf3e4'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '34px "Special Elite"'; g.fillText('GATE', 131, 84); g.font = '600 140px "EB Garamond"'; g.fillText(String(i + 1), 131, 200);
  const im = new Image(); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg(KEYS[i], 176, '#2a2620')); await im.decode(); g.drawImage(im, W - 230, 43, 176, 176);
  g.fillStyle = '#2a2620'; g.textAlign = 'left'; let p = 150; const tx = SIGN[i]; do { p -= 2; g.font = `600 ${p}px "EB Garamond"`; } while (g.measureText(tx).width > W - 250 - 260); g.fillText(tx, 254, 131 + p * .33); return c;
}
