type Reason = { NSPrivacyAccessedAPIType: string; NSPrivacyAccessedAPITypeReasons: string[] };
type Privacy = { NSPrivacyTracking: boolean; NSPrivacyCollectedDataTypes: unknown[]; NSPrivacyAccessedAPITypes: Reason[] };
type Config = {
  ios: { bundleIdentifier: string; appleTeamId?: string; associatedDomains?: string[]; privacyManifests: Privacy };
  experiments: { baseUrl?: string; typedRoutes: boolean };
};
const config = (env: Record<string, string> = {}): Config => {
  const before = process.env;
  process.env = { ...before, ...env };
  try {
    return require('../../app.config.js')({ config: require('../../app.json').expo });
  } finally {
    process.env = before;
  }
};

describe('налаштування збірки', () => {
  it('без сайту лишаються такими, як в app.json', () => {
    expect(config()).toEqual(require('../../app.json').expo);
  });

  it('з адресою сайту посилання рідних відкривають застосунок', () => {
    const { ios } = config({ EXPO_PUBLIC_YIDU_SITE: 'https://yidu.test/' });
    expect(ios.associatedDomains).toEqual(['applinks:yidu.test']);
    expect(ios.bundleIdentifier).toBe('app.yidu.ios');
  });

  it('з номером команди Xcode підписує всі цілі сам', () => {
    expect(config({ YIDU_TEAM_ID: 'ABCDE12345' }).ios.appleTeamId).toBe('ABCDE12345');
  });

  it('вебверсія для сайту збирається в теку /app, а решта дослідів лишається', () => {
    const { experiments } = config({ YIDU_WEB_BASE: '/app' });
    expect(experiments).toMatchObject({ baseUrl: '/app', typedRoutes: true });
  });

  it('Apple знає, що Їду нікого не відстежує і навіщо ділить налаштування з віджетом', () => {
    const { privacyManifests: privacy } = config().ios;
    expect(privacy).toMatchObject({ NSPrivacyTracking: false, NSPrivacyCollectedDataTypes: [] });
    const reasons = Object.fromEntries(
      privacy.NSPrivacyAccessedAPITypes.map((one) => [one.NSPrivacyAccessedAPIType, one.NSPrivacyAccessedAPITypeReasons]),
    );
    // 1C8F.1: спільна група застосунку й віджета. Бібліотеки самі про неї не кажуть.
    expect(reasons.NSPrivacyAccessedAPICategoryUserDefaults).toEqual(expect.arrayContaining(['CA92.1', '1C8F.1']));
  });

  it('зі своїм сервером чесно каже Apple, що збирає', () => {
    const { NSPrivacyCollectedDataTypes: types } = config({ EXPO_PUBLIC_YIDU_URL: 'https://db.yidu.test' }).ios.privacyManifests;
    expect(types).toEqual([
      expect.objectContaining({
        NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeOtherUserContent',
        NSPrivacyCollectedDataTypeLinked: false,
      }),
      expect.objectContaining({
        NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeDeviceID',
        NSPrivacyCollectedDataTypeTracking: false,
      }),
    ]);
  });
});
