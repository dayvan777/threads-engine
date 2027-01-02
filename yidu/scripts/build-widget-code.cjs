// Віджет iOS бачить лише текст своєї функції, без імпортів. Цей скрипт робить із src/widgets/place.ts такий текст:
// прибирає типи, стискає і кладе рядком у src/widgets/place.json. Звідти його вшиває src/widgets/layout.ts.
// Запуск після кожної зміни place.ts: node scripts/build-widget-code.cjs
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { minify } = require('terser');
const ts = require('typescript');

const root = join(__dirname, '..');
const from = join(root, 'src/widgets/place.ts');
const to = join(root, 'src/widgets/place.json');

async function build() {
  const { outputText } = ts.transpileModule(readFileSync(from, 'utf8'), { compilerOptions: { target: 'ES2022', module: 'ESNext' } });
  if (/^import /m.test(outputText)) throw new Error('place.ts має брати ззовні лише типи');
  const { code } = await minify(outputText.replace('export function painter', 'function painter').replace(/^export \{\};?$/m, ''), {
    ecma: 2020,
    compress: { passes: 3, top_retain: ['painter'] },
    mangle: { toplevel: true, reserved: ['painter'] },
    format: { comments: false },
  });
  // Імена всередині функції коротші, сама функція стає значенням виразу.
  return { painter: code.replace(/;$/, '') };
}

module.exports = { build };
if (require.main === module)
  build().then((result) => {
    writeFileSync(to, `${JSON.stringify(result)}\n`);
    console.log(`place.json: ${(result.painter.length / 1024).toFixed(1)} КБ`);
  });
