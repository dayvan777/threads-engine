// usage: node render.js <story> frames|sheet [--workers 4] [--safe] [--from <sec>] [--to <sec>]
// frames: renders every frame to out/<story>/frames/*.jpg ; sheet: renders keyframes into a contact sheet
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const [story = 'louisiana', mode = 'sheet'] = process.argv.slice(2);
const args = process.argv.slice(2);
const workers = +(args[args.indexOf('--workers') + 1] || 4) || 4;
const safe = args.includes('--safe');
const ROOT = __dirname, OUT = path.join(ROOT, 'out', story);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff' };

function serve() {
  return new Promise(res => {
    const s = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, () => res(s));
  });
}
async function openPage(browser, port) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto(`http://localhost:${port}/engine/player.html?story=${story}${safe ? '&safe' : ''}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 60000 });
  return page;
}
(async () => {
  const server = await serve(); const port = server.address().port;
  const browser = await chromium.launch();
  const first = await openPage(browser, port);
  const meta = await first.evaluate(() => window.SCENE_META);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta));
  const frame = first.locator('#frame');
  if (mode === 'sheet') {
    const times = args.includes('--times') ? args[args.indexOf('--times') + 1].split(',').map(Number)
      : Array.from({ length: 24 }, (_, i) => +(0.5 + i * (meta.duration - 1) / 23).toFixed(2));
    const dir = path.join(OUT, 'sheet'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (const [i, t] of times.entries()) {
      await first.evaluate(t => window.renderFrame(t), t);
      await frame.screenshot({ path: path.join(dir, `${String(i).padStart(3, '0')}_${t.toFixed(2)}.png`) });
    }
    execFileSync('python3', [path.join(ROOT, 'contact_sheet.py'), dir, path.join(OUT, safe ? 'contact_sheet_safe.jpg' : 'contact_sheet.jpg')], { stdio: 'inherit' });
  } else {
    // --from <sec> keeps the frames already rendered before that time and redraws the rest
    const from = args.includes('--from') ? +args[args.indexOf('--from') + 1] : 0;
    const dir = path.join(OUT, 'frames'); if (!from) fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    // --to <sec> stops there, so one changed scene can be redrawn without the rest
    const N = args.includes('--to') ? Math.min(Math.ceil(meta.duration * meta.fps), Math.ceil(+args[args.indexOf('--to') + 1] * meta.fps)) : Math.ceil(meta.duration * meta.fps);
    const pages = [first, ...await Promise.all(Array.from({ length: workers - 1 }, () => openPage(browser, port)))];
    let next = Math.floor(from * meta.fps), done = 0; const t0 = Date.now();
    await Promise.all(pages.map(async page => {
      const loc = page.locator('#frame');
      while (next < N) {
        const i = next++;
        await page.evaluate(t => window.renderFrame(t), i / meta.fps);
        await loc.screenshot({ path: path.join(dir, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
        if (++done % 100 === 0) console.log(`${done}/${N} frames, ${((Date.now() - t0) / done).toFixed(0)} ms/frame`);
      }
    }));
    console.log('frames done', N);
  }
  await browser.close(); server.close();
})();
