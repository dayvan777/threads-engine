const { chromium } = require('playwright');
(async () => {
  const [,, w, h, out] = process.argv;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  p.on('console', m => console.log('console:', m.text()));
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto(`http://127.0.0.1:8765/scene.html?w=${w}&h=${h}`);
  await p.waitForFunction(() => window.__done, null, { timeout: 300000 });
  await p.waitForTimeout(500);
  await p.screenshot({ path: out });
  console.log(JSON.stringify(await p.evaluate(() => window.__rects)));
  await b.close();
})();
