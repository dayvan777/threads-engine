import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Збирає прев'ю, яке можна покласти в будь-яку теку чи вбудувати в чужу сторінку:
 * один скрипт, шрифти поруч, усі шляхи відносні.  node scripts/build-embed.mjs [куди]
 */
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const out = resolve(process.argv[2] ?? join(root, 'dist-embed'));
const raw = mkdtempSync(join(tmpdir(), 'yidu-'));
process.on('exit', () => rmSync(raw, { recursive: true, force: true }));

const TITLE = 'Їду: дні 90/180 і кордон';
const ABOUT =
  "Прев'ю застосунку для iPhone українською. Рахує, скільки днів ще можна бути в Шенгені за правилом 90/180, перевіряє дати поїздки для всієї родини і показує черги на кордоні. Люди, поїздки й черги тут вигадані, для прикладу. Інші назви: калькулятор 90/180, шенгенський калькулятор, гід для поїздок у Європу.";

execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', raw], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, EXPO_PUBLIC_EMBED: '1', CI: '1' },
});

const files = readdirSync(raw, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => join(f.parentPath, f.name));
const built = (ext) => files.filter((f) => f.includes('_expo') && extname(f) === ext);
const [js, ...extra] = built('.js');
if (!js || extra.length) throw new Error(`Очікували один скрипт, а їх ${extra.length + (js ? 1 : 0)}`);
// Стилі окремим файлом з'являються, лише коли їх має якась бібліотека.
const styles = built('.css');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/** /assets/a/b/Name.<хеш>.ttf → assets/Name.ttf. Звук m4a це і є mp4, а сторінки-прев'ю приймають лише друге ім'я. */
const flat = (path) =>
  `assets/${basename(path)
    .replace(/\.[0-9a-f]{32}/, '')
    .replace(/\.m4a$/, '.mp4')}`;
let code = readFileSync(js, 'utf8');
for (const file of files.filter((f) => f.startsWith(join(raw, 'assets')))) {
  const url = file.slice(raw.length);
  if (!code.includes(`"${url}"`)) continue;
  code = code.replaceAll(`"${url}"`, `"${flat(url)}"`);
  mkdirSync(join(out, 'assets'), { recursive: true });
  cpSync(file, join(out, flat(url)));
}
if (!code.includes('yidu-embed-history')) throw new Error('Підміна історії браузера не спрацювала: перевір metro.config.js');
if (code.includes('uri:"/assets/')) throw new Error('У скрипті лишився абсолютний шлях до файлу');
writeFileSync(join(out, 'app.js'), code);
for (const css of styles) cpSync(css, join(out, basename(css)));
cpSync(join(root, 'assets/images/favicon.png'), join(out, 'favicon.png'));

const url = (file) => file.slice(raw.length);
const html = styles
  .reduce((page, css) => page.replaceAll(url(css), basename(css)), readFileSync(join(raw, 'index.html'), 'utf8'))
  .replace(/<link rel="preload"[^>]*>\s*/g, '')
  .replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="favicon.png"/>')
  .replace(url(js), 'app.js')
  .replace(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>\n    <meta name="claude:search" content="${ABOUT}" />`);
if (/(src|href)="\//.test(html)) throw new Error('У сторінці лишився абсолютний шлях');
writeFileSync(join(out, 'index.html'), html);
console.log(`Готово: ${out}`);
