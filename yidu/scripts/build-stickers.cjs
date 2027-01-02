/**
 * Наліпки з Клеком: store/stickers/*.png і *.webp, 512 на 512, із прозорим тлом.
 *   node scripts/build-stickers.cjs
 * Малюнки й слова лежать у src/art/stickers.ts. Тут навколо них виростає білий обідок зі швом,
 * ніби нашивку вирізали ножицями. Потрібен Playwright із Chromium, у залежностях його немає.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { load, root } = require('./load.cjs');

const { STICKERS } = load('art/stickers.ts');
const { at } = load('art/shape.ts');
const { svgOf } = load('art/svg.ts');

const SIZE = 512;
/** WhatsApp просить лишити 16 точок порожніми з кожного боку. */
const MARGIN = 16;
/** Ширина обідка, його товщина знизу і відстань від краю до шва. */
const RIM = 15;
const THICK = 5;
const SEAM = 6.5;
/** Щілини, вужчі за два таких проміжки, обідок затягує: край виходить плавний. */
const GAP = 26;
const AIR = 40;
/** WhatsApp не приймає наліпок, важчих за сто кілобайтів. */
const HEAVY = 100 * 1024;
/** Дрібніші за це літери в 128 точок уже не прочитати. */
const SMALL = 40;

const out = path.join(root, 'store/stickers');
const letters = (art) => art.flatMap((a) => (a.kids ? letters(a.kids) : a.text ? [a.size] : []));
const font = (name) =>
  `@font-face{font-family:"${name}";src:url(data:font/ttf;base64,${fs.readFileSync(path.join(root, `assets/fonts/${name}.ttf`)).toString('base64')})}`;
const html = (svg) => `<style>${font('DelaGothicOne-Regular')}html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`;

/** Живе в браузері: обводить непрозорі точки картинки. Повертає контур обідка, контур шва й межі малюнка. `from`: де картинка починається. */
async function trace({ url, scale, rim, gap, seam, from = 0 }) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const { width: w, height: h } = image;
  const pen = new OffscreenCanvas(w, h).getContext('2d');
  pen.drawImage(image, 0, 0);
  const alpha = pen.getImageData(0, 0, w, h).data;

  // Відстань від кожної точки до найближчої точки множини (алгоритм Фельценшвальба).
  const far = (inside) => {
    const f = new Float64Array(w * h);
    for (let i = 0; i < f.length; i++) f[i] = inside(i) ? 0 : 1e12;
    const pass = (count, length, start, step) => {
      const row = new Float64Array(length);
      const v = new Int32Array(length);
      const z = new Float64Array(length + 1);
      for (let line = 0; line < count; line++) {
        const base = start(line);
        for (let q = 0; q < length; q++) row[q] = f[base + q * step];
        let k = 0;
        v[0] = 0;
        z[0] = -Infinity;
        z[1] = Infinity;
        for (let q = 1; q < length; q++) {
          let s;
          do {
            const p = v[k];
            s = (row[q] + q * q - row[p] - p * p) / (2 * (q - p));
          } while (s <= z[k] && --k >= 0);
          v[++k] = q;
          z[k] = s;
          z[k + 1] = Infinity;
        }
        k = 0;
        for (let q = 0; q < length; q++) {
          while (z[k + 1] < q) k++;
          f[base + q * step] = (q - v[k]) ** 2 + row[v[k]];
        }
      }
    };
    pass(w, h, (x) => x, w);
    pass(h, w, (y) => y * w, 1);
    return f.map(Math.sqrt);
  };

  let [left, top, right, bottom] = [w, h, 0, 0];
  const art = (i) => alpha[i * 4 + 3] > 90;
  for (let i = 0; i < w * h; i++)
    if (art(i)) {
      left = Math.min(left, i % w);
      right = Math.max(right, i % w);
      top = Math.min(top, Math.floor(i / w));
      bottom = Math.max(bottom, Math.floor(i / w));
    }
  const box = { x: left / scale, y: top / scale, width: (right - left + 1) / scale, height: (bottom - top + 1) / scale };
  if (!rim) return { box };

  // Розширюємо на обідок із запасом і повертаємо запас назад: вузькі щілини між літерами затягуються.
  const wide = far(art);
  const close = far((i) => wide[i] > (rim + gap) * scale);
  // Усе, до чого не дійти від краю картинки, лежить усередині: дірок в обідку немає.
  const outside = new Uint8Array(w * h);
  const queue = [0];
  outside[0] = 1;
  while (queue.length) {
    const i = queue.pop();
    const x = i % w;
    for (const j of [x && i - 1, x < w - 1 && i + 1, i - w, i + w])
      if (j !== false && j >= 0 && j < w * h && !outside[j] && close[j] < gap * scale) {
        outside[j] = 1;
        queue.push(j);
      }
  }
  const deep = far((i) => outside[i]);
  const shallow = far((i) => !outside[i]);
  const field = deep.map((v, i) => v - shallow[i]);

  /** Лінія рівня: іде по клітинках і повертає найдовший замкнений контур. */
  const contour = (level) => {
    const next = new Map();
    const value = (x, y) => field[y * w + x] - level;
    for (let y = 0; y < h - 1; y++)
      for (let x = 0; x < w - 1; x++) {
        const [a, b, c, d] = [value(x, y), value(x + 1, y), value(x + 1, y + 1), value(x, y + 1)];
        const kind = (a > 0) * 8 + (b > 0) * 4 + (c > 0) * 2 + (d > 0);
        if (!kind || kind === 15) continue;
        const n = () => [`h${x},${y}`, x + a / (a - b), y];
        const e = () => [`v${x + 1},${y}`, x + 1, y + b / (b - c)];
        const s = () => [`h${x},${y + 1}`, x + d / (d - c), y + 1];
        const o = () => [`v${x},${y}`, x, y + a / (a - d)];
        const go = (from, to) => next.set(from[0], { to: to[0], x: from[1], y: from[2] });
        const steps = {
          1: [[s, o]],
          2: [[e, s]],
          3: [[e, o]],
          4: [[n, e]],
          5: [
            [n, o],
            [s, e],
          ],
          6: [[n, s]],
          7: [[n, o]],
          8: [[o, n]],
          9: [[s, n]],
          10: [
            [o, s],
            [e, n],
          ],
          11: [[e, n]],
          12: [[o, e]],
          13: [[s, e]],
          14: [[o, s]],
        };
        for (const [from, to] of steps[kind]) go(from(), to());
      }
    let best = [];
    let loops = 0;
    while (next.size) {
      const loop = [];
      let key = next.keys().next().value;
      while (next.has(key)) {
        const point = next.get(key);
        next.delete(key);
        loop.push([point.x, point.y]);
        key = point.to;
      }
      if (loop.length > 200) loops++;
      if (loop.length > best.length) best = loop;
    }
    if (loops > 1) throw new Error(`обідок розпався на ${loops} шматки`);
    return best;
  };

  /** Рідші точки, згладжені сусідами, і плавна крива крізь них. */
  const smooth = (points) => {
    const reach = Math.round(5 * scale);
    const total = points.length;
    const soft = points.map((_, i) => {
      let [x, y, sum] = [0, 0, 0];
      for (let k = -reach; k <= reach; k++) {
        const p = points[(i + k + total) % total];
        const weight = 1 + Math.cos((Math.PI * k) / (reach + 1));
        x += p[0] * weight;
        y += p[1] * weight;
        sum += weight;
      }
      return [x / sum / scale + from, y / sum / scale + from];
    });
    const count = Math.round(total / (7 * scale));
    const p = Array.from({ length: count }, (_, i) => soft[Math.floor((i * total) / count)]);
    const at = (i) => p[(i + count) % count];
    const f = (v) => v.toFixed(1);
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < count; i++) {
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    }
    return `${d}Z`;
  };
  return { box, rim: smooth(contour(0)), seam: smooth(contour(seam * scale)) };
}

async function toWebp({ source, quality }) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
  canvas.getContext('2d').drawImage(image, 0, 0);
  return canvas.toDataURL('image/webp', quality).split(',')[1];
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const draft = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1 });
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
  // Обводимо з полями навколо: обідок спершу росте ширшим, ніж треба, і не має впертися в край.
  const wide = { x: -AIR, y: -AIR, width: SIZE + AIR * 2, height: SIZE + AIR * 2 };
  const sharp = await browser.newPage({ viewport: { width: wide.width, height: wide.height }, deviceScaleFactor: 2 });

  const shoot = async (tab, svg) => {
    await tab.setContent(html(svg));
    await tab.evaluate(() => document.fonts.ready);
    return tab.screenshot({ type: 'png', omitBackground: true });
  };
  const url = (png) => `data:image/png;base64,${png.toString('base64')}`;
  const field = { x: 0, y: 0, width: SIZE, height: SIZE };

  const done = [];
  for (const { id, text, art } of STICKERS) {
    // Спершу міряємо малюнок, потім вписуємо його в квадрат разом з обідком.
    const loose = { x: -280, y: -280, width: 1000, height: 1000 };
    const { box } = await page.evaluate(trace, { url: url(await shoot(draft, svgOf(art, loose))), scale: 1, rim: 0 });
    const room = SIZE - (MARGIN + RIM) * 2;
    const k = Math.min(room / box.width, (room - THICK) / box.height);
    const least = Math.min(...letters(art)) * k;
    if (least < SMALL) throw new Error(`${id}: літери дрібні, ${least.toFixed(0)} точок`);
    const placed = at(SIZE / 2 - (loose.x + box.x + box.width / 2) * k, (SIZE - THICK) / 2 - (loose.y + box.y + box.height / 2) * k, art, {
      scale: k,
    });
    const { rim, seam } = await page.evaluate(trace, {
      url: url(await shoot(sharp, svgOf([placed], wide))),
      scale: 2,
      rim: RIM,
      gap: GAP,
      seam: SEAM,
      from: -AIR,
    });
    const whole = [
      at(0, THICK, [{ d: rim, fill: '#B7C5DC' }]),
      { d: rim, fill: '#FFFFFF' },
      { d: seam, stroke: '#A9B9D3', width: 2.2, dash: [8, 6], cap: 'butt' },
      placed,
    ];
    const png = await shoot(page, svgOf(whole, field, field, id));
    const pack = async (quality) => Buffer.from(await page.evaluate(toWebp, { source: url(png), quality }), 'base64');
    // Одиниця означає без втрат. Лише найдетальніші малюнки стискаємо трохи сильніше.
    let webp = await pack(1);
    for (const quality of [0.96, 0.92, 0.88]) if (webp.length > HEAVY) webp = await pack(quality);
    if (webp.length > HEAVY) throw new Error(`${id}: ${webp.length} байтів, а можна ${HEAVY}`);
    fs.writeFileSync(path.join(out, `${id}.png`), png);
    fs.writeFileSync(path.join(out, `${id}.webp`), webp);
    done.push({ id, text, png });
    console.log(
      id.padEnd(9),
      `літери від ${least.toFixed(0)}, png ${Math.round(png.length / 1024)} КБ, webp ${Math.round(webp.length / 1024)} КБ`,
      text,
    );
  }

  // Аркуш-огляд: увесь набір разом.
  const cell = 300;
  await page.setViewportSize({ width: cell * 4 + 80, height: cell * Math.ceil(done.length / 4) + 80 });
  await page.setContent(
    `<style>body{margin:0;padding:40px;background:#E9EEF5;display:grid;grid-template-columns:repeat(4,${cell}px)}img{width:${cell - 24}px;height:${cell - 24}px;margin:12px}</style>${done.map((s) => `<img src="${url(s.png)}">`).join('')}`,
  );
  fs.writeFileSync(path.join(out, 'sheet.png'), await page.screenshot({ type: 'png' }));
  await browser.close();
})();
