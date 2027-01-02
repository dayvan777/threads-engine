const fs = require('fs');
const path = require('path');
const plist = require('@expo/plist').default;
const { withDangerousMod } = require('expo/config-plugins');

/** Так ціль розширення «Поділитись» називає expo-sharing. */
const TARGET = 'expo-sharing-extension';

/**
 * У списку «Поділитись» iOS показує назву розширення, а expo-sharing лишає там технічну назву цілі.
 * Ставимо назву застосунку: людина шукає очима саме «Їду».
 *
 * У app.json плагін має стояти перед expo-sharing: останнім виконується той, що записаний першим.
 */
module.exports = function withShareName(config) {
  return withDangerousMod(config, [
    'ios',
    (config) => {
      const file = path.join(config.modRequest.platformProjectRoot, TARGET, 'Info.plist');
      if (!fs.existsSync(file)) throw new Error(`with-share-name: немає ${file}. Плагін має стояти в app.json перед expo-sharing.`);
      const info = plist.parse(fs.readFileSync(file, 'utf8'));
      fs.writeFileSync(file, plist.build({ ...info, CFBundleDisplayName: config.name }));
      return config;
    },
  ]);
};
