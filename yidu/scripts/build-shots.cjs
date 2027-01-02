/**
 * Знімки для App Store: store/shots/iphone (1320 на 2868) і store/shots/ipad (2064 на 2752).
 *
 *   npm run web                          застосунок у браузері
 *   node scripts/build-shots.cjs raw     самі екрани, у store/raw/<пристрій>/<кадр>.png
 *   node scripts/build-shots.cjs         готові кадри з заголовками й дорогою
 *
 * Екрани з браузера це чернетка: перед поданням у App Store їх треба замінити справжніми.
 *   node scripts/build-shots.cjs data    store/raw/data.json, вигадана родина для iPhone
 * На телефоні відкрий цей файл у «Налаштування, Відновити з файла», зніми екрани, поклади їх
 * у store/raw під тими самими іменами і запусти скрипт із --real: рядок стану на них уже є.
 *
 * Потрібен Playwright із Chromium, у залежностях його немає.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { load, root } = require('./load.cjs');
const FRAMES = require('../store/shots/frames.cjs');
const family = require('../store/shots/data.cjs');

const { hills, sewButton, cloudArt } = load('art/scene.ts');
const { at, felt } = load('art/shape.ts');
const { svgOf } = load('art/svg.ts');
const { STORK, storkArt } = load('art/stork.ts');
const { BUS, busArt, carArt, GATE, gateArm, gatePost, HINGE } = load('art/icons.ts');
const { inBeak } = load('art/props.ts');
const { dark, light } = load('theme/tokens.ts');
const { today } = load('lib/dates.ts');
const { toBackup } = load('domain/backup.ts');
const { exampleFile } = load('features/timeline/example.ts');
const { exampleText } = load('features/ticket/example.ts');

const args = process.argv.slice(2);
const real = args.includes('--real');
const only = args.filter((a) => !a.startsWith('--') && a !== 'raw' && a !== 'data');

const DEVICES = {
  iphone: { width: 1320, height: 2868, view: [440, 956], scale: 3, insets: { top: 62, bottom: 34 }, radius: 62 },
  ipad: { width: 2064, height: 2752, view: [1032, 1376], scale: 2, insets: { top: 32, bottom: 20 }, radius: 30 },
};

const SKY = {
  go: { bg: light.field.go.bg, ink: '#FFFFFF', scene: light.scene.go },
  warn: { bg: light.field.warn.bg, ink: light.field.warn.ink, scene: light.scene.warn },
  stop: { bg: light.field.stop.bg, ink: '#FFFFFF', scene: light.scene.stop },
  night: { bg: dark.field.go.bg, ink: '#FFFFFF', scene: dark.scene.go },
};

const font = (name) =>
  `@font-face{font-family:"${name}";src:url(data:font/ttf;base64,${fs.readFileSync(path.join(root, `assets/fonts/${name}.ttf`)).toString('base64')})}`;
const FONTS = font('DelaGothicOne-Regular') + font('DINish-Bold');
const put = (svg, style) => `<div style="position:absolute;${style}">${svg}</div>`;

/* ---------- самі екрани ---------- */

/** На всіх знімках той самий час. 1 березня 2027 року понеділок, тож місяць лягає рівною сіткою. */
const NOW = new Date('2027-03-01T09:41:00+02:00');

/** Ці фрази браузер каже інакше, ніж iPhone. На знімку має стояти те, що побачить людина з телефоном. */
const ON_PHONE = [
  [
    'Віджети працюють на iPhone. Тут це малюнок, зшитий із тих самих клаптиків.',
    'Відповідь видно, навіть коли застосунок закрито. Опівночі число міняється саме.',
  ],
  ['Сторінку можна закрити', 'Застосунок можна закрити'],
];

async function raw() {
  const base = process.env.BASE || 'http://localhost:8081';
  const browser = await chromium.launch();
  for (const [device, { view, scale, insets }] of Object.entries(DEVICES)) {
    const dir = path.join(root, 'store/raw', device);
    fs.mkdirSync(dir, { recursive: true });
    await Promise.all(
      FRAMES.filter((f) => !only.length || only.includes(f.id)).map(async (frame) => {
        const context = await browser.newContext({
          viewport: { width: view[0], height: view[1] },
          deviceScaleFactor: scale,
          locale: 'uk-UA',
          timezoneId: 'Europe/Kyiv',
          colorScheme: frame.sky === 'night' ? 'dark' : 'light',
          hasTouch: true,
          isMobile: true,
        });
        const page = await context.newPage();
        page.setDefaultTimeout(10_000);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { ...insets, left: 0, right: 0 } });
        await page.clock.setFixedTime(NOW);
        const data = family(today(NOW));
        const all = data.trips;
        // Поїздок у застосунку ще немає, вони лежать у файлі Хронології.
        if (frame.past) data.trips = all.filter((t) => t.id === 'd9');
        if (frame.queue)
          data.queue = {
            crossingId: 'krakivets-korczowa',
            mode: 'bus',
            direction: 'out',
            startedAt: NOW.getTime() - frame.queue * 60_000,
            expected: 80,
          };
        const state = JSON.stringify({ state: { onboarded: true, data, drafts: {} }, version: 1 });
        await page.addInitScript((saved) => localStorage.setItem('yidu', saved), state);
        await page.goto(base, { waitUntil: 'networkidle' });
        // Поки дані не прочитано, застосунок веде на головну, хоч би яку адресу йому дати.
        await page.getByRole('navigation').first().waitFor();
        await page.waitForTimeout(400);
        const [where, ...steps] = frame.open;
        if (where !== '/') {
          await page.evaluate((to) => {
            history.pushState(null, '', to);
            dispatchEvent(new PopStateEvent('popstate'));
          }, where);
          await page.waitForTimeout(900);
          const now = new URL(page.url());
          if (now.pathname + now.search !== where) throw new Error(`${device}/${frame.id}: відкрилось ${now.pathname}, а треба ${where}`);
        }
        for (const step of steps) {
          const [kind, name] = step.split(':');
          if (kind === 'wait') await page.waitForTimeout(Number(name));
          else if (kind === 'label') await page.locator(`[aria-label*="${name}"]`).first().click();
          else if (kind === 'timeline') {
            const file = exampleFile(all, data.travelers[0], today(NOW));
            const window = page.waitForEvent('filechooser');
            await page.getByRole('button', { name }).click();
            const buffer = Buffer.from(await file.read(0, file.size));
            await (await window).setFiles({ name: 'location-history.json', mimeType: 'application/json', buffer });
            await page.getByText('Клек знайшов').waitFor();
          } else if (kind === 'ticket') {
            await page.getByRole('button', { name }).click();
            await page.getByRole('textbox').fill(exampleText(today(NOW)));
            await page.getByRole('button', { name: 'Прочитати текст' }).click();
            await page.getByText('Туди').first().waitFor();
          } else if (kind === 'top')
            await page.evaluate((y) => {
              for (const el of document.querySelectorAll('*'))
                if (el.scrollHeight > el.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = y;
            }, Number(name));
          else await page.getByRole(kind, { name }).first().click();
          await page.waitForTimeout(500);
        }
        await page.evaluate((pairs) => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          while (walker.nextNode())
            for (const [web, phone] of pairs) {
              const text = walker.currentNode.nodeValue.replaceAll('\u00a0', ' ');
              if (text.includes(web)) walker.currentNode.nodeValue = text.replace(web, phone);
            }
        }, ON_PHONE);
        await page.waitForTimeout(1600);
        await page.screenshot({ path: path.join(dir, `${frame.id}.png`) });
        await context.close();
      }),
    );
  }
  await browser.close();
}

/* ---------- кадри ---------- */

/** Рядок стану: у браузері його немає, а на справжньому знімку він уже є. Колір бере від екрана під ним. */
const statusBar = (device, k) =>
  device === 'iphone'
    ? `<div id="bar" style="position:absolute;left:0;right:0;top:0;height:${62 * k}px;font-family:'DINish-Bold'">
  <span style="position:absolute;left:${52 * k}px;top:${20 * k}px;font-size:${18 * k}px;line-height:${24 * k}px">9:41</span>
  <svg style="position:absolute;right:${34 * k}px;top:${25 * k}px" width="${78 * k}" height="${14 * k}" viewBox="0 0 78 14" fill="currentColor">
    <path d="M0 9.5h3V13H0zM5 7h3v6H5zM10 4h3v9h-3zM15 1h3v12h-3z"/>
    <path d="M33 2.2c3 0 5.800 1.200 7.900 3.200l-1.500 1.700A9.300 9.300 0 0 0 33 4.600a9.300 9.300 0 0 0-6.400 2.500l-1.500-1.700A11.400 11.400 0 0 1 33 2.200Zm0 4.700c1.800 0 3.400.700 4.700 1.800l-1.600 1.700A4.600 4.600 0 0 0 33 9.300c-1.200 0-2.200.400-3.100 1.100l-1.600-1.700A7 7 0 0 1 33 6.900Zm0 4.400 1.400 1-1.400 1.500-1.400-1.500Z"/>
    <path d="M52.500 1h19A3.500 3.500 0 0 1 75 4.500v5a3.500 3.500 0 0 1-3.500 3.500h-19A3.500 3.500 0 0 1 49 9.500v-5A3.500 3.500 0 0 1 52.500 1Zm0 1.200A2.300 2.300 0 0 0 50.200 4.500v5a2.300 2.300 0 0 0 2.300 2.300h19a2.300 2.300 0 0 0 2.300-2.300v-5a2.300 2.300 0 0 0-2.300-2.300ZM52.600 3.400h18.800c.700 0 1.200.500 1.200 1.200v4.800c0 .700-.500 1.200-1.200 1.200H52.600c-.700 0-1.200-.500-1.200-1.200V4.600c0-.700.500-1.200 1.200-1.200ZM76 5.300c.800.300 1.300 1 1.300 1.700S76.800 8.400 76 8.700Z"/>
  </svg></div>`
    : '';

const SHADOW = 'drop-shadow(0 18px 0 rgba(8,14,28,.28))';

function frameHtml(frame, index, device) {
  const { width: W, height: H, view, radius } = DEVICES[device];
  const pad = device === 'ipad';
  const sky = SKY[frame.sky];
  const c = sky.scene;
  const u = W / 1320;
  /** Одна дорога на всі кадри: пейзаж той самий, а кадр лише своє вікно в нього. */
  const k = pad ? 3.4 : 3.5;
  const offset = index * W;
  const land = hills(c, ((FRAMES.length + 1) * W) / k);
  const layer = (l, base, top) =>
    put(
      svgOf(l.kids, { x: offset / k, y: -40, width: W / k, height: 460 }, { width: W, height: 460 * k }, `l${base}`),
      `left:0;top:${top - (base + 40) * k}px`,
    );

  const roadTop = H - (pad ? 300 : 250);
  const phoneWidth = Math.round(W * (pad ? 0.72 : 0.76));
  const rim = Math.round(phoneWidth * (pad ? 0.018 : 0.022));
  const s = phoneWidth / view[0];
  const phoneHeight = Math.round(view[1] * s);
  const phoneTop = pad ? 540 : 690;
  const fieldTop = roadTop - (pad ? 250 : 300);

  const shot = path.join(root, 'store/raw', device, `${frame.id}.png`);
  const image = fs.existsSync(shot) ? `data:image/png;base64,${fs.readFileSync(shot).toString('base64')}` : '';

  const klek = (spec) => {
    const size = spec.size * (pad ? 1.15 : 1);
    const scale = size / (STORK.ground - 36);
    const held = spec.held ? [inBeak[spec.held]] : [];
    const art = storkArt({
      mood: spec.mood,
      held,
      ...(spec.mood === 'happy' && { head: -8, wing: 24, open: 12 }),
      ...(spec.mood === 'wow' && { head: -9, wing: 16, open: 14 }),
      ...(spec.mood === 'sleep' && { head: 24, legs: [0, 0] }),
      ...(spec.mood === 'ok' && { legs: [14, -16] }),
    });
    const svg = svgOf(art, STORK, { width: STORK.width * scale, height: STORK.height * scale }, 'k');
    return put(
      svg,
      `left:${spec.x * W - (STORK.width * scale) / 2}px;top:${roadTop + 104 * u - (STORK.ground - STORK.y) * scale}px;${spec.flip ? 'transform:scaleX(-1);' : ''}filter:${SHADOW}`,
    );
  };
  const ride = (spec) => {
    const size = pad ? 6.4 : 6;
    if (spec.kind === 'gate')
      return put(
        svgOf(
          [...gatePost, at(HINGE[0], HINGE[1], [at(-HINGE[0], -HINGE[1], gateArm)], { rotate: 24 })],
          { ...GATE, y: -30, height: 100 },
          { width: GATE.width * size, height: 100 * size },
          'g',
        ),
        `left:${spec.x * W - (GATE.width * size) / 2}px;top:${roadTop + 96 * u - 96 * size}px;filter:${SHADOW}`,
      );
    return put(
      svgOf(spec.kind === 'bus' ? busArt : carArt, BUS, { width: BUS.width * size, height: BUS.height * size }, 'v'),
      `left:${spec.x * W - (BUS.width * size) / 2}px;top:${roadTop + 176 * u - BUS.height * size}px;filter:${SHADOW}`,
    );
  };

  /** Шматок того самого знімка, більший і ближчий: лежить на полі перед телефоном. */
  const pop = ([x0, y0, x1, y1]) => {
    const big = (pad ? 1560 : W - 150) / (x1 - x0);
    const [w, h] = [(x1 - x0) * big, (y1 - y0) * big];
    return `<div style="position:absolute;left:${(W - w) / 2}px;top:${fieldTop - h + 64 * u}px;width:${w}px;height:${h}px;border-radius:${24 * big}px;overflow:hidden;box-shadow:0 26px 0 rgba(8,14,28,.3)">
      <img src="${image}" style="position:absolute;left:${-x0 * big}px;top:${-y0 * big}px;width:${view[0] * big}px;height:${view[1] * big}px"></div>`;
  };

  const dash = 110;
  const marks = Math.ceil(W / dash) + 2;
  const first = -(offset % dash);
  const road = `<svg width="${W}" height="${H - roadTop}" viewBox="0 0 ${W} ${H - roadTop}">
    <rect y="0" width="${W}" height="${H - roadTop}" fill="${c.roadEdge}"/><rect y="14" width="${W}" height="${H - roadTop}" fill="${c.road}"/>
    ${Array.from({ length: marks }, (_, i) => `<rect x="${first + i * dash}" y="${(H - roadTop) * 0.56}" width="62" height="11" rx="5.500" fill="#fff" opacity=".92"/>`).join('')}
  </svg>`;

  const weave = 'rgba(255,255,255,.05)';
  const size = pad ? 138 : (frame.size ?? 134);
  return `<!doctype html><meta charset="utf-8"><style>${FONTS}
  html,body{margin:0}body{width:${W}px;height:${H}px;overflow:hidden;position:relative;background:${sky.bg}}svg{display:block;overflow:visible}</style>
  <div style="position:absolute;inset:0;background-image:radial-gradient(3.400px 1.300px at 4px 4px,${weave} 98%,transparent),radial-gradient(1.300px 3.400px at 4px 4px,${weave} 98%,transparent);background-size:20px 20px"></div>
  ${frame.cloud ? put(svgOf(cloudArt(c), { x: -2, y: -4, width: 126, height: 68 }, { width: 126 * 2.3 * u, height: 68 * 2.3 * u }, 'q'), `left:${(pad ? 0.84 : frame.cloud[0]) * W}px;top:${(pad ? 0.055 : frame.cloud[1]) * H}px;opacity:${frame.sky === 'night' ? 0.55 : 0.95}`) : ''}
  ${frame.sun ? put(svgOf(sewButton(44, { face: c.sun, edge: c.sunEdge }), { x: -46, y: -46, width: 92, height: 100 }, { width: 304, height: 330 }, 's'), `${frame.sun.side}:-152px;top:${fieldTop - 470 - frame.sun.up * 560}px`) : ''}
  ${layer(land.far, 66, fieldTop - 470)}
  ${layer(land.mid, 104, fieldTop - 230)}
  <h1 style="position:absolute;left:${84 * u}px;right:${40 * u}px;top:${pad ? 118 : 150}px;margin:0;color:${sky.ink};font:400 ${size}px/1.130 'DelaGothicOne-Regular';letter-spacing:-1px">${(pad ? frame.wide : frame.title).join('<br>')}</h1>
  <div style="position:absolute;left:${(W - phoneWidth) / 2 - rim}px;top:${phoneTop - rim}px;width:${phoneWidth + rim * 2}px;height:${phoneHeight + rim * 2}px;border-radius:${radius * s + rim}px;background:#10182A;box-shadow:0 ${18 * u}px 0 rgba(8,14,28,.34),inset 0 0 0 ${3 * u}px #3A4868"></div>
  <div style="position:absolute;left:${(W - phoneWidth) / 2}px;top:${phoneTop}px;width:${phoneWidth}px;height:${phoneHeight}px;border-radius:${radius * s}px;overflow:hidden;background:#fff">
    ${image && `<img src="${image}" style="display:block;width:100%;height:100%">`}
    ${real ? '' : statusBar(device, s)}
  </div>
  ${layer(land.near, 140, fieldTop)}
  ${frame.pop && image ? pop(frame.pop[device]) : ''}
  ${put(road, `left:0;top:${roadTop}px`)}
  ${frame.ride ? ride(frame.ride) : ''}
  ${frame.klek ? klek(frame.klek) : ''}
  <script>
  const [bar, shot] = [document.getElementById('bar'), document.querySelector('img')];
  if (bar && shot) shot.decode().then(() => {
    const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
    pen.drawImage(shot, 60, 60, 20, 20, 0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    bar.style.color = r * 0.3 + g * 0.59 + b * 0.11 > 150 ? '#161F30' : '#FFFFFF';
  });
  </script>`;
}

async function compose() {
  const browser = await chromium.launch();
  for (const device of Object.keys(DEVICES)) {
    const { width, height } = DEVICES[device];
    const dir = path.join(root, 'store/shots', device);
    // Порядок кадрів міг змінитись: файли зі старими номерами прибираємо.
    if (!only.length) fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    await Promise.all(
      FRAMES.map(async (frame, i) => {
        if (only.length && !only.includes(frame.id)) return;
        const page = await browser.newPage({ viewport: { width, height } });
        await page.setContent(frameHtml(frame, i, device), { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: path.join(dir, `${String(i + 1).padStart(2, '0')}-${frame.id}.jpg`), type: 'jpeg', quality: 88 });
        await page.close();
      }),
    );
  }
  await browser.close();
}

/** Копія даних, яку застосунок на телефоні вміє відкрити. */
async function data() {
  fs.mkdirSync(path.join(root, 'store/raw'), { recursive: true });
  const now = new Date();
  fs.writeFileSync(path.join(root, 'store/raw/data.json'), toBackup(family(today(now)), now));
}

(({ raw, data })[args[0]] ?? compose)().catch((e) => {
  console.error(e);
  process.exit(1);
});
