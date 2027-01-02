/**
 * Ролик «Вже їду» для сторіс: store/video/vzhe-yidu.mp4, 1080 на 1920.
 *   node scripts/build-video.cjs            увесь ролик
 *   node scripts/build-video.cjs 2.4 9.1    лише ці миті картинками, щоб роздивитись
 * Кадри описує store/video/story.cjs. Потрібні Playwright із Chromium і ffmpeg, у залежностях їх немає.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { load, root } = require('./load.cjs');
const { frame, LENGTH, SIZE, SOUNDS } = require('../store/video/story.cjs');

const { svgOf } = load('art/svg.ts');
const FPS = 30;
/** Скільки сторінок малюють одночасно. */
const HANDS = 3;
const out = path.join(root, 'store/video');
const moments = process.argv.slice(2).map(Number);

const font = (name) =>
  `@font-face{font-family:"${name}";src:url(data:font/ttf;base64,${fs.readFileSync(path.join(root, `assets/fonts/${name}.ttf`)).toString('base64')})}`;
const shell = `<style>${['DelaGothicOne-Regular', 'DINish-Bold', 'DINish-Medium'].map(font).join('')}html,body{margin:0;overflow:hidden;background:#000}svg{display:block}</style><body></body>`;

(async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'yidu-video-'));
  const jobs = moments.length ? moments : Array.from({ length: LENGTH * FPS }, (_, i) => i / FPS);
  const browser = await chromium.launch();
  const hand = async (first) => {
    const page = await browser.newPage({ viewport: { width: SIZE.width, height: SIZE.height } });
    await page.setContent(shell);
    await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
    for (let i = first; i < jobs.length; i += HANDS) {
      await page.evaluate((svg) => void (document.body.innerHTML = svg), svgOf(frame(jobs[i]), SIZE));
      const file = moments.length ? path.join(folder, `${jobs[i]}.jpg`) : path.join(folder, `${String(i).padStart(4, '0')}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 95 });
    }
  };
  await Promise.all(Array.from({ length: HANDS }, (_, i) => hand(i)));
  await browser.close();
  if (moments.length) return console.log(folder);

  const inputs = SOUNDS.flatMap(([name]) => ['-i', path.join(root, `assets/sounds/${name}.m4a`)]);
  const placed = SOUNDS.map(([, start, gain], i) => `[${i + 1}:a]volume=${gain},adelay=${Math.round(start * 1000)}:all=1[s${i}]`);
  const mix = `${SOUNDS.map((_, i) => `[s${i}]`).join('')}amix=inputs=${SOUNDS.length}:normalize=0,alimiter=limit=0.9,apad,atrim=0:${LENGTH}[a]`;
  const file = path.join(out, 'vzhe-yidu.mp4');
  // prettier-ignore
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(folder, '%04d.jpg'), ...inputs,
    '-filter_complex', `[0:v]scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p[v];${placed.join(';')};${mix}`,
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', file,
  ]);
  fs.rmSync(folder, { recursive: true });
  console.log(path.relative(root, file), `${(fs.statSync(file).size / 1e6).toFixed(1)} МБ, ${LENGTH} с`);
})();
