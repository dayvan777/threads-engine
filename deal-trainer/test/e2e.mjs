// UI walk-through against the local server (start it with `npm run mock` first).
// Usage: node test/e2e.mjs [baseUrl]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // pre-installed globally
import { mkdirSync } from 'node:fs';

const base = process.argv[2] || 'http://localhost:3111';
const out = new URL('./shots/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const errors = [];
const browser = await chromium.launch();

async function run(name, ctxOpts, lang) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  await page.goto(base);
  await page.click(`.langs [data-lang="${lang}"]`);
  await page.waitForSelector('.card');
  await page.locator('.card').nth(0).click();
  await page.click('#difficulty [data-v="easy"]');
  await page.screenshot({ path: `${out}${name}-1-setup.png`, fullPage: true });
  await page.click('#start');
  await page.waitForSelector('#call:not([hidden]) .msg.them');
  for (const line of ['Guten Tag Herr Brenner, ich habe einen Käufer für sechs CNC-Maschinen.', 'Wie ist Ihre Auslastung im zweiten Quartal?']) {
    await page.fill('#say-input', line);
    await page.click('#say button[type=submit]');
    await page.waitForFunction((n) => document.querySelectorAll('.msg.them:not(.typing)').length >= n, 1 + (line.length > 60 ? 1 : 2));
  }
  const trust = await page.textContent('#trust-v');
  const hint = await page.isVisible('#hint');
  await page.screenshot({ path: `${out}${name}-2-call.png`, fullPage: true });
  await page.click('#hangup');
  await page.waitForSelector('#debrief-body:not([hidden])');
  await page.waitForTimeout(1500);
  const score = await page.textContent('#score');
  const crit = await page.locator('.c-row').count();
  await page.screenshot({ path: `${out}${name}-3-debrief.png`, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  console.log(JSON.stringify({ name, trust, hint, score, crit, overflow }));
  await ctx.close();
}

await run('desktop', { viewport: { width: 1280, height: 860 } }, 'de');
await run('phone', { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true }, 'ru');
await browser.close();
if (errors.length) { console.error('Browser errors:\n' + errors.join('\n')); process.exit(1); }
