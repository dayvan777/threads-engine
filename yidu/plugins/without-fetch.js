const { withInfoPlist } = require('expo/config-plugins');

/**
 * expo-task-manager сам оголошує фонове оновлення (`fetch`), хоч геозонам воно не потрібне: їх стереже iOS.
 * Їду у фоні нічого не завантажує, а за зайвий фоновий режим App Store може відхилити збірку.
 *
 * У app.json стоїть на початку: останнім виконується той, що записаний першим.
 */
module.exports = (config) =>
  withInfoPlist(config, (config) => {
    const rest = (config.modResults.UIBackgroundModes ?? []).filter((mode) => mode !== 'fetch');
    if (rest.length) config.modResults.UIBackgroundModes = rest;
    else delete config.modResults.UIBackgroundModes;
    return config;
  });
