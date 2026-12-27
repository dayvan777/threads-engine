// Дає звичайним скриптам Node читати наш TypeScript із `src`: іконка, шрифти й картинки
// магазину малюються тим самим кодом, що й застосунок.
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const babel = require('@babel/core');

const root = path.join(__dirname, '..');
const presets = [require.resolve('babel-preset-expo')];
const find = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return find.call(this, request.startsWith('@/') ? path.join(root, 'src', request.slice(2)) : request, ...rest);
};
for (const ext of ['.ts', '.tsx'])
  Module._extensions[ext] = (module, filename) => {
    const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
      filename,
      babelrc: false,
      configFile: false,
      presets: [[presets[0], { disableImportExportTransform: false }]],
      caller: { name: 'metro', platform: 'web', bundler: 'metro', isServer: true, supportsStaticESM: false },
    });
    module._compile(code, filename);
  };
exports.root = root;
exports.load = (file) => require(path.join(root, 'src', file));
