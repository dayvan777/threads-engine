const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * Вбудоване прев'ю: сторінка живе в чужому вікні, де адресу міняти не можна.
 * Маршрутизатор завжди стартує з головної, а кнопка «Назад» працює без шляхів в адресі.
 */
if (process.env.EXPO_PUBLIC_EMBED) {
  const own = {
    '/qualified-entry': 'scripts/embed/app.tsx',
    '/browserHistoryAdapter': 'scripts/embed/history.js',
  };
  const { resolveRequest } = config.resolver;
  config.resolver.resolveRequest = (context, name, platform) => {
    const key = Object.keys(own).find((end) => name.endsWith(end));
    if (key) return { type: 'sourceFile', filePath: path.join(__dirname, own[key]) };
    return (resolveRequest ?? context.resolveRequest)(context, name, platform);
  };
}

module.exports = config;
