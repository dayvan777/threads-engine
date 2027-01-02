/**
 * Сайт «Їду»: головна з малим калькулятором, приватність, умови, підтримка і сторінка для рідних.
 * Без адреси приватності й підтримки App Store заявку не прийме, а сторінку для рідних відкриває їхнє посилання.
 *
 *   node scripts/build-site.cjs            усе в dist-site/: сторінки і сам застосунок для браузера
 *   node scripts/build-site.cjs --pages    лише сторінки, за кілька секунд
 *
 * Змінні: EXPO_PUBLIC_YIDU_SITE (адреса сайту), YIDU_SUPPORT_EMAIL (куди писати), YIDU_STORE_URL (сторінка в App Store),
 * YIDU_TEAM_ID (команда Apple: з нею посилання рідних відкриває застосунок). Без перших двох виходить чернетка.
 * Тексти приватності й умов беруться з src/data/legal.ts, кольори з src/theme/tokens.ts, краєвид малює той самий код.
 * Потрібен Playwright із Chromium, у залежностях його немає.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { load, root } = require('./load.cjs');

const { hills, LAND, sewButton } = load('art/scene.ts');
const { svgOf } = load('art/svg.ts');
const { STORK, storkArt } = load('art/stork.ts');
const { BUS, busArt, FELT, ICON } = load('art/icons.ts');
const { bagArt } = load('art/props.ts');
const { STICKERS } = load('art/stickers.ts');
const { LOGO, logoArt } = load('art/logo.ts');
const { skyGround } = load('art/cards/stage.ts');
const { light, dark } = load('theme/tokens.ts');
const { legal } = load('data/legal.ts');
const { WARN_AT } = load('domain/travel.ts');
const { toDay } = load('lib/dates.ts');
const { dayMonthYear } = load('lib/uk.ts');
const FRAMES = require('../store/shots/frames.cjs');

const out = path.join(root, 'dist-site');
const SITE = process.env.EXPO_PUBLIC_YIDU_SITE?.replace(/\/+$/, '') ?? '';
const MAIL = process.env.YIDU_SUPPORT_EMAIL ?? '';
const STORE = process.env.YIDU_STORE_URL ?? '';
const TEAM = process.env.YIDU_TEAM_ID ?? '';
const pagesOnly = process.argv.includes('--pages');

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/* ---------- кольори ---------- */

const rule = (pairs) => pairs.map(([k, v]) => `--${kebab(k)}:${v}`).join(';');
const skyVars = (theme, sky) => {
  const f = theme.field[sky];
  return rule([
    ['sky', f.bg],
    ['skyInk', f.ink],
    ['skySub', f.sub],
    ['chip', f.chip],
    ['chipEdge', f.chipEdge],
    ['solid', f.solid],
    ['solidEdge', f.solidEdge],
    ['onSolid', f.onSolid],
    ...Object.entries(theme.scene[sky]),
    ...Object.entries(skyGround(sky, theme.dark).logo).map(([k, v]) => [`logo-${k}`, v]),
  ]);
};
const themeVars = ({ paper, weave, ink, sub, card, edge, text }) =>
  rule([...Object.entries({ paper, weave, ink, sub, card, edge }), ['link', text.go]]);
const colors = (theme) =>
  `:root{${themeVars(theme)};${skyVars(theme, 'go')}}:root[data-sky=warn]{${skyVars(theme, 'warn')}}:root[data-sky=stop]{${skyVars(theme, 'stop')}}`;

/** Той самий краєвид, але замість кольорів змінні CSS: небо міняється разом із відповіддю. */
const paint = Object.fromEntries(Object.keys(light.scene.go).map((k) => [k, `var(--${kebab(k)})`]));

/* ---------- малюнки ---------- */

const WIDE = 2400;
const land = () => {
  const { far, mid, near } = hills(paint, WIDE);
  return svgOf(
    [...far.kids, ...mid.kids, ...near.kids],
    { x: 0, y: 0, width: WIDE, height: LAND },
    { width: (WIDE / LAND) * 100, height: 100 },
    'h',
  );
};
const klek = (mood, more) =>
  svgOf(storkArt({ mood, ...more }), STORK, { width: STORK.width / 2, height: STORK.height / 2 }, mood).replace(
    '<svg ',
    `<svg class="${more.name}" `,
  );
const bus = svgOf(busArt, BUS, { width: BUS.width * 1.5, height: BUS.height * 1.5 }, 'b');
const icon = (name) => svgOf([...FELT[name].still, ...(FELT[name].moving ?? [])], ICON, ICON, name);
const word = logoArt(
  Object.fromEntries(['face', 'edge', 'seam', 'button', 'buttonEdge', 'thread'].map((k) => [k, `var(--logo-${kebab(k)})`])),
);
const logo = (height) => svgOf(word, LOGO, { width: (LOGO.width / LOGO.height) * height, height }, 'l');

/* ---------- сторінки ---------- */

const nav = `<nav aria-label="Про Їду"><a href="/">Головна</a><a href="/privacy">Приватність</a><a href="/terms">Умови</a><a href="/support">Підтримка</a></nav>`;
const footer = `<footer><div class="wrap">${nav}<p class="small">«Їду» це підказка, а не юридична консультація. Застосунок не належить жодній державі й не говорить від її імені.</p></div></footer>`;

const page = ({ title, share = title, about, at, body, hidden, script = '' }) => `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta property="og:title" content="${esc(share)}">${hidden ? '\n<meta name="robots" content="noindex">' : ''}
<meta property="og:description" content="${esc(about)}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE}/img/card.jpg">
<meta name="twitter:card" content="summary_large_image">
${SITE ? `<link rel="canonical" href="${SITE}${at}"><meta property="og:url" content="${SITE}${at}">` : ''}
<link rel="icon" href="/img/icon.png">
<link rel="apple-touch-icon" href="/img/icon.png">
<meta name="theme-color" content="${light.field.go.bg}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${dark.field.go.bg}" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/fonts/DelaGothicOne-Regular.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/style.css">
</head>
<body>
${body}
${footer}${script}
</body>
</html>
`;

const head = `<header class="top wrap"><a class="logo" href="/" aria-label="Їду, на головну">${logo(44)}</a><a href="/support">Підтримка</a></header>`;

const FAQ = [
  [
    'Це безкоштовно?',
    'Так. Дні, перевірка поїздки, кордон, квитки й уся родина безкоштовні. «Їду Плюс» додає вишивки, іконки, вигляд віджетів і дрібні зручності.',
  ],
  [
    'Звідки «Їду» знає мої поїздки?',
    'Їх можна вписати за хвилину, поділитись квитком або знайти за фото чи історією Google Карт. Усе це читає сам телефон.',
  ],
  ['Хтось бачить, куди я їжджу?', 'Ні. Поїздки лежать у телефоні, реєстрації немає. Дні побачить лише той, кому ти даси свій код.'],
  [
    'Чи точно пустять, якщо «Їду» каже «можна»?',
    'Рахунок іде за тим самим правилом, що й у калькуляторі Єврокомісії. Але рішення завжди за прикордонником, тому перед дорогою звір дати зі штампами.',
  ],
  ['А на Android?', 'Застосунок поки лише для iPhone та iPad. У браузері «Їду» працює на будь-якому телефоні.'],
];
const faq = FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

const FIRST = 30;
const home = () =>
  page({
    title: 'Їду: калькулятор днів безвізу 90/180 для українців',
    share: 'Їду: скільки ще можна бути в Європі',
    about: 'Дні безвізу 90/180 для всієї родини, перевірка поїздки й кордон. Українською, без реєстрації.',
    at: '/',
    body: `<main><div class="sky">${head}
<div class="hero wrap"><div>
<h1>Скільки ще можна бути в Європі?</h1>
<p class="lead">«Їду» рахує дні безвізу для всієї родини, каже, чи вистачить їх на поїздку, і пам’ятає кожен кордон.</p>
<div class="go">${STORE ? `<a class="patch" href="${esc(STORE)}">Завантажити для iPhone</a><a class="patch quiet" href="/app">Відкрити в браузері</a>` : `<a class="patch" href="/app">Відкрити в браузері</a><span class="small">Скоро в App Store</span>`}</div>
</div>
<div class="count">
<label for="used">Днів у Європі за останні 180: <span id="was">${FIRST} днів</span></label>
<input id="used" type="range" min="0" max="90" value="${FIRST}" data-warn="${WARN_AT}" aria-describedby="exact">
<output for="used" class="answer"><span class="stitch" aria-hidden="true"><span>${90 - FIRST}</span><span>${90 - FIRST}</span><span>${90 - FIRST}</span></span><div class="sun" aria-hidden="true">${svgOf(sewButton(44, { face: paint.sun, edge: paint.sunEdge }), { x: -46, y: -46, width: 92, height: 98 }, { width: 92, height: 98 }, 's')}</div><p id="words">днів поспіль точно є</p></output>
<p class="small" id="exact">Застосунок скаже точніше: він знає дати поїздок і бачить, коли старі дні повертаються.</p>
</div></div>
<div class="land" aria-hidden="true">${land()}<div class="klek">${klek('ok', { name: 'go-mood', legs: [10, -10] })}${klek('worry', { name: 'warn-mood' })}${klek('wow', { name: 'stop-mood', head: -9, wing: 16, open: 14 })}</div></div>
<div class="road" aria-hidden="true">${bus}</div></div><div class="zigzag" aria-hidden="true"></div>
<section aria-labelledby="road"><div class="wrap"><h2 id="road">Погортай дорогу</h2><p class="sub">Від питання вдома до штампа, рушника й картки для своїх.</p></div>
<div class="ribbon" role="region" aria-labelledby="road" tabindex="0">${FRAMES.map((f, i) => `<img src="/img/${f.id}.webp" alt="${esc(f.wide.join(' '))}" width="660" height="1434"${i < 3 ? '' : ' loading="lazy"'}>`).join('')}</div></section>
<section aria-labelledby="own" style="padding-top:0"><div class="wrap"><h2 id="own">Своє, а не чужий калькулятор</h2><div class="cards">
<div class="card">${icon('days')}<h3>Одне велике число</h3><p class="sub">Не таблиця з формулами, а відповідь: скільки днів поспіль і до якого числа. Кожне число можна розгорнути й перевірити.</p></div>
<div class="card">${icon('border')}<h3>Кордон по-людськи</h3><p class="sub">Хто з пунктів працює, що можуть спитати, чого не везти. Таймер черги, коли стоїш, і штамп, коли вже все.</p></div>
<div class="card">${icon('passport')}<h3>Поїздки стають рушником</h3><p class="sub">Кожна дорога додає рядок вишивки за мотивами твого краю. Є що показати своїм і є що згадати.</p></div>
</div></div></section>
<section aria-labelledby="stickers" style="padding-top:0"><div class="wrap"><h2 id="stickers">Наліпки для чату автобуса</h2><p class="sub">Клек каже те, що ти й так пишеш мамі. Торкнись, щоб зберегти.</p>
<ul class="stickers">${STICKERS.map((s) => `<li><a href="/stickers/${s.id}.png" download><img src="/stickers/${s.id}.webp" alt="${esc(s.text)}" width="512" height="512" loading="lazy"></a></li>`).join('')}</ul></div></section>
<section aria-labelledby="faq" style="padding-top:0"><div class="narrow"><h2 id="faq">Що питають найчастіше</h2><div style="margin-top:24px">${faq}</div></div></section></main>`,
    script: '<script src="/main.js" defer></script>',
  });

const block = (b) => {
  if (b.kind === 'head') return `<h2>${esc(b.text)}</h2>`;
  if (b.kind === 'text') return `<p>${esc(b.text)}</p>`;
  if (b.kind === 'list') return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
  if (b.kind === 'link') return `<p><a href="${esc(b.url)}">${esc(b.title)}</a></p>`;
  throw new Error(`Невідомий блок ${b.kind}`);
};
const plain = ({ title, lead, since, body, at, hidden }) =>
  page({
    title: `${title}. Їду`,
    about: lead,
    at,
    hidden,
    body: `<div class="sky">${head}</div><div class="zigzag" aria-hidden="true" style="--road:var(--sky)"></div><main class="text narrow"><h1>${title}</h1><p class="lead">${esc(lead)}</p>${since ? `<p class="small sub" style="margin-top:8px">Діє з ${dayMonthYear(toDay(since))} року</p>` : ''}${body}</main>`,
  });
const paper = (id) => plain({ ...legal(id), at: `/${id}`, body: legal(id).blocks.map(block).join('') });

const write = MAIL
  ? `<p><a href="mailto:${esc(MAIL)}">${esc(MAIL)}</a></p><p class="sub" style="margin-top:8px">Напиши, що сталося і на якому екрані. Номер паспорта чи фото документів не надсилай: вони нам не потрібні.</p>`
  : '<p><strong>Тут буде пошта.</strong> Чернетка: задай YIDU_SUPPORT_EMAIL перед публікацією.</p>';
const support = () =>
  plain({
    title: 'Підтримка',
    lead: 'Щось рахується не так, не відкривається чи бракує пункту пропуску? Напиши, розберемось.',
    at: '/support',
    body: `<h2>Написати нам</h2>${write}<h2>Перш ніж писати</h2><ul><li>Число здається неправильним? Торкнись його: «Їду» покаже, з яких поїздок воно склалося. Найчастіше бракує дати виїзду.</li><li>Новий телефон? Перенеси дані: «Налаштування», «Зберегти копію».</li><li>Підписку скасовують у Параметрах iPhone: твоє ім’я, «Підписки». Кошти повертає Apple на reportaproblem.apple.com.</li></ul><h2>Що питають найчастіше</h2>${faq}`,
  });

/** Посилання від рідних: месенджер бере звідси картинку й підпис, а браузер одразу йде до застосунку. Код після «#» серверу не видно. */
const kin = () =>
  plain({
    title: 'Дні рідних',
    lead: 'Скільки днів лишилось у Європі й коли додому.',
    at: '/r',
    hidden: true,
    body: '<p class="go"><a class="patch" id="open" href="/app/r">Показати дні</a></p><script>const to = "/app/r" + location.hash; document.getElementById("open").href = to; location.replace(to);</script>',
  });

/** Картка, яку показують месенджери під посиланням. */
const card = (fonts) => `<!doctype html><meta charset="utf-8"><style>${fonts}${colors(light)}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;background:var(--sky);color:var(--sky-ink)}
h1{position:absolute;left:64px;top:150px;margin:0;font:400 84px/1.12 Dela}svg{display:block}div{position:absolute}</style>
<div style="left:64px;top:48px">${logo(72)}</div>
<h1>Скільки ще можна<br>бути в Європі?</h1>
<div style="right:-60px;top:36px">${svgOf(sewButton(44, { face: paint.sun, edge: paint.sunEdge }), { x: -46, y: -46, width: 92, height: 98 }, { width: 230, height: 245 }, 's')}</div>
<div style="left:-300px;bottom:70px">${land().replace(/width="[\d.]+" height="100"/, `width="${(WIDE / LAND) * 260}" height="260"`)}</div>
<div style="left:0;right:0;bottom:0;height:74px;background:var(--road);border-top:5px solid var(--road-edge)"></div>
<div style="left:140px;bottom:16px">${svgOf(busArt, BUS, { width: BUS.width * 2.5, height: BUS.height * 2.5 }, 'b')}</div>
<div style="right:90px;bottom:26px;transform:scaleX(-1)">${svgOf(storkArt({ mood: 'happy', head: -8, wing: 24, open: 12 }), STORK, { width: STORK.width * 0.72, height: STORK.height * 0.72 }, 'k')}</div>`;

/* ---------- збірка ---------- */

const font = (name, file) =>
  `@font-face{font-family:${name};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(root, 'assets/fonts', file)).toString('base64')})}`;

async function pictures() {
  const browser = await chromium.launch();
  const pen = await browser.newPage();
  for (const [i, f] of FRAMES.entries()) {
    const shot = fs.readFileSync(path.join(root, `store/shots/iphone/${String(i + 1).padStart(2, '0')}-${f.id}.jpg`)).toString('base64');
    const webp = await pen.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/jpeg;base64,${data}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: 660, height: 1434 });
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, 0, 0, 660, 1434);
      return canvas.toDataURL('image/webp', 0.84).split(',')[1];
    }, shot);
    fs.writeFileSync(path.join(out, 'img', `${f.id}.webp`), Buffer.from(webp, 'base64'));
  }
  const view = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await view.setContent(card(font('Dela', 'DelaGothicOne-Regular.ttf')));
  await view.evaluate(() => document.fonts.ready);
  await view.screenshot({ path: path.join(out, 'img/card.jpg'), type: 'jpeg', quality: 86 });
  await browser.close();
}

const copy = (from, to) => fs.cpSync(path.join(root, from), path.join(out, to), { recursive: true });

async function build() {
  fs.rmSync(out, { recursive: true, force: true });
  if (!pagesOnly) {
    execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', path.join(out, 'app')], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, YIDU_WEB_BASE: '/app' },
    });
  }
  for (const dir of ['img', 'fonts', 'stickers']) fs.mkdirSync(path.join(out, dir), { recursive: true });
  for (const name of ['DelaGothicOne-Regular', 'DINish-Medium', 'DINish-Bold', 'YiduStitch-Cloth', 'YiduStitch-Back', 'YiduStitch-Front'])
    copy(`assets/fonts/${name}.ttf`, `fonts/${name}.ttf`);
  for (const { id } of STICKERS) for (const ext of ['png', 'webp']) copy(`store/stickers/${id}.${ext}`, `stickers/${id}.${ext}`);
  copy('assets/images/icon.png', 'img/icon.png');
  copy('store/site/main.js', 'main.js');
  const css = `${colors(light)}@media (prefers-color-scheme:dark){${colors(dark)}}.count{--bus:url("data:image/svg+xml,${encodeURIComponent(bus)}")}\n`;
  fs.writeFileSync(path.join(out, 'style.css'), css + fs.readFileSync(path.join(root, 'store/site/style.css'), 'utf8'));
  fs.writeFileSync(path.join(out, 'index.html'), home());
  for (const id of ['privacy', 'terms']) fs.writeFileSync(path.join(out, `${id}.html`), paper(id));
  fs.writeFileSync(path.join(out, 'support.html'), support());
  fs.writeFileSync(path.join(out, 'r.html'), kin());
  fs.writeFileSync(
    path.join(out, 'vercel.json'),
    JSON.stringify(
      {
        cleanUrls: true,
        trailingSlash: false,
        // Vercel спершу шукає файл, тож сюди доходять лише адреси екранів.
        rewrites: [{ source: '/app/:path*', destination: '/app' }],
        headers: [
          { source: '/app/_expo/static/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
          { source: '/.well-known/apple-app-site-association', headers: [{ key: 'Content-Type', value: 'application/json' }] },
        ],
      },
      null,
      2,
    ),
  );
  if (TEAM) {
    fs.mkdirSync(path.join(out, '.well-known'), { recursive: true });
    const links = { applinks: { details: [{ appIDs: [`${TEAM}.app.yidu.ios`], components: [{ '/': '/r', comment: 'Дні рідних' }] }] } };
    fs.writeFileSync(path.join(out, '.well-known/apple-app-site-association'), JSON.stringify(links));
  }
  await pictures();
  for (const [name, value] of Object.entries({ EXPO_PUBLIC_YIDU_SITE: SITE, YIDU_SUPPORT_EMAIL: MAIL }))
    if (!value) console.warn(`Чернетка: немає ${name}`);
}

if (require.main === module)
  build().catch((e) => {
    console.error(e);
    process.exit(1);
  });
