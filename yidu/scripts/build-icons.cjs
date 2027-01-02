/**
 * Іконки, заставка й значок вкладки з того самого коду, який малює застосунок.
 *   node scripts/build-icons.cjs
 * Потрібен Playwright із Chromium (npm i --no-save playwright), у залежностях його немає.
 * Список іконок на вибір у app.json має збігатися з тим, що тут: це перевіряє src/data/app-icons.test.ts.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { load, root } = require('./load.cjs');

const { ICON, iconArt, letterDark, letterTinted, letterTiny } = load('art/app-icon.ts');
const { LOGO, logoArt } = load('art/logo.ts');
const { at } = load('art/shape.ts');
const { svgOf } = load('art/svg.ts');
const { THREAD: C } = load('art/thread.ts');
const { STYLES } = load('data/embroidery.ts');

const images = path.join(root, 'assets/images');
/** Слово «Їду» посередині квадрата: iOS показує заставку квадратом. */
const word = (colors) => {
  const k = 960 / LOGO.width;
  return [at(32 - LOGO.x * k, 512 - (LOGO.y + LOGO.height / 2) * k, logoArt(colors), { scale: k })];
};
const onLight = { face: '#2567DE', edge: '#1948A3', seam: '#B9D1FF', button: C.yellow, buttonEdge: C.yellowEdge, thread: C.white };
const onDark = { face: C.yellow, edge: '#A9780B', seam: '#9A6A05', button: C.white, buttonEdge: C.whiteEdge, thread: C.blue };

const jobs = [
  { file: 'icon.png', art: iconArt('letter') },
  { file: 'icon-dark.png', art: letterDark(), clear: true },
  { file: 'icon-tinted.png', art: letterTinted() },
  { file: 'favicon.png', art: letterTiny(), size: 96, clear: true },
  { file: 'splash-light.png', art: word(onLight), clear: true },
  { file: 'splash-dark.png', art: word(onDark), clear: true },
  ...['klek', 'sunflower', 'bag', 'road', 'bus', 'tea'].map((kind) => ({ file: `icons/${kind}.png`, art: iconArt(kind) })),
  ...STYLES.map(({ id }) => ({ file: `icons/cloth_${id}.png`, art: iconArt('cloth', id) })),
];

(async () => {
  fs.mkdirSync(path.join(images, 'icons'), { recursive: true });
  fs.writeFileSync(path.join(images, 'icon.svg'), `${svgOf(iconArt('letter'), ICON)}\n`);
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const { file, art, size = 1024, clear = false } of jobs) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svgOf(art, ICON, { width: size, height: size })}`,
    );
    const png = await page.screenshot({ type: 'png', omitBackground: clear });
    // Байт 25 заголовка PNG: 2 без прозорості, 6 з прозорістю. App Store прозорої іконки не приймає.
    if ((png[25] === 6) !== clear) throw new Error(`${file}: прозорість не та, що треба`);
    fs.writeFileSync(path.join(images, file), png);
    console.log(file, `${Math.round(png.length / 1024)} КБ`);
  }
  await browser.close();
})();
