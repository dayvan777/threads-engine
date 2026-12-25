// usage: node render.js <story> frames|sheet|cam [--workers 4] [--safe] [--from <sec>] [--to <sec>]
// frames: renders every frame to out/<story>/frames/*.jpg ; sheet: renders keyframes into a contact sheet
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const [story = 'louisiana', mode = 'sheet'] = process.argv.slice(2);
const args = process.argv.slice(2);
const workers = +(args[args.indexOf('--workers') + 1] || 4) || 4;
const safe = args.includes('--safe');
const ROOT = __dirname, OUT = path.join(ROOT, 'out', story);
// stories drawn by the 3D relief engine name their own player page
const PLAYER = fs.readFileSync(path.join(__dirname, 'stories', story, 'scene.js'), 'utf8').includes("engine: 'relief'") ? 'relief.html' : 'player.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff' };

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
  page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text().slice(0, 1500)); });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto(`http://localhost:${port}/engine/${PLAYER}?story=${story}${safe ? '&safe' : ''}`);
  await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
  return page;
}
(async () => {
  const server = await serve(); const port = server.address().port;
  const launch = () => chromium.launch(PLAYER === 'relief.html' ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const browser = await launch(), extra = [];
  const first = await openPage(browser, port);
  const meta = await first.evaluate(() => window.SCENE_META);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta));
  if (mode === 'cam') {   // camera path of a 3D story without drawing it; judge it with cam_check.py
    fs.writeFileSync(path.join(OUT, 'cam.json'), JSON.stringify(await first.evaluate(({ duration, fps }) => Array.from({ length: Math.ceil(duration * fps) }, (_, i) => { const c = window.CAMAT(i / fps); return [c.lon, c.lat, c.w, c.pitch, c.head, c.rel]; }), meta)));
  } else if (mode === 'sheet') {
    const times = args.includes('--times') ? args[args.indexOf('--times') + 1].split(',').map(Number)
      : Array.from({ length: 24 }, (_, i) => +(0.5 + i * (meta.duration - 1) / 23).toFixed(2));
    const dir = path.join(OUT, 'sheet'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const pages = [first, ...await Promise.all(Array.from({ length: PLAYER === 'relief.html' ? Math.min(workers - 1, times.length - 1) : 0 }, async () => { const b = await launch(); extra.push(b); return openPage(b, port); }))];
    let next = 0;
    await Promise.all(pages.map(async page => {
      while (next < times.length) {
        const i = next++, t = times[i];
        await page.evaluate(t => window.renderFrame(t), t);
        await page.locator('#frame').screenshot({ path: path.join(dir, `${String(i).padStart(3, '0')}_${t.toFixed(2)}.png`) });
      }
    }));
    execFileSync('python3', [path.join(ROOT, 'contact_sheet.py'), dir, path.join(OUT, safe ? 'contact_sheet_safe.jpg' : 'contact_sheet.jpg')], { stdio: 'inherit' });
  } else {
    // --from <sec> keeps the frames already rendered before that time and redraws the rest
    const from = args.includes('--from') ? +args[args.indexOf('--from') + 1] : 0;
    const dir = path.join(OUT, 'frames'); if (!from) fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    // --to <sec> stops there, so one changed scene can be redrawn without the rest
    const N = args.includes('--to') ? Math.min(Math.ceil(meta.duration * meta.fps), Math.ceil(+args[args.indexOf('--to') + 1] * meta.fps)) : Math.ceil(meta.duration * meta.fps);
    const pages = [first, ...await Promise.all(Array.from({ length: workers - 1 }, async () => {
      if (PLAYER !== 'relief.html') return openPage(browser, port);
      const b = await launch(); extra.push(b); return openPage(b, port); // pages of one browser share a single GPU process, so 3D workers get their own
    }))];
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
  await Promise.all([browser, ...extra].map(b => b.close())); server.close();
})();
