/**
 * Те, що залежить від адреси сайту. Решта налаштувань лежить в app.json.
 * EXPO_PUBLIC_YIDU_SITE: посилання рідних відкривають одразу застосунок, якщо він є на телефоні.
 * YIDU_WEB_BASE: тека вебверсії на сайті, її задає scripts/build-site.cjs.
 */
module.exports = ({ config }) => {
  const { EXPO_PUBLIC_YIDU_SITE: site, YIDU_WEB_BASE: baseUrl } = process.env;
  return {
    ...config,
    ...(site && { ios: { ...config.ios, associatedDomains: [`applinks:${new URL(site).host}`] } }),
    ...(baseUrl && { experiments: { ...config.experiments, baseUrl } }),
  };
};
