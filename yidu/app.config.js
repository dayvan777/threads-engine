/**
 * Те, що залежить від сайту й акаунта Apple. Решта налаштувань лежить в app.json.
 * EXPO_PUBLIC_YIDU_SITE: посилання рідних відкривають одразу застосунок, якщо він є на телефоні.
 * EXPO_PUBLIC_YIDU_URL: зі своїм сервером застосунок збирає хвилини в черзі, і про це каже Apple (див. store/README.md).
 * YIDU_TEAM_ID: команда Apple Developer. Xcode підписує застосунок, віджети й «Поділитись» без ручного вибору.
 * YIDU_WEB_BASE: тека вебверсії на сайті, її задає scripts/build-site.cjs.
 */
const collected = (type) => ({
  NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`,
  NSPrivacyCollectedDataTypeLinked: false,
  NSPrivacyCollectedDataTypeTracking: false,
  NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
});

module.exports = ({ config }) => {
  const { EXPO_PUBLIC_YIDU_SITE: site, EXPO_PUBLIC_YIDU_URL: server, YIDU_TEAM_ID: appleTeamId, YIDU_WEB_BASE: baseUrl } = process.env;
  return {
    ...config,
    ios: {
      ...config.ios,
      ...(appleTeamId && { appleTeamId }),
      ...(site && { associatedDomains: [`applinks:${new URL(site).host}`] }),
      ...(server && {
        privacyManifests: {
          ...config.ios.privacyManifests,
          NSPrivacyCollectedDataTypes: [collected('OtherUserContent'), collected('DeviceID')],
        },
      }),
    },
    ...(baseUrl && { experiments: { ...config.experiments, baseUrl } }),
  };
};
