type Config = { ios: { bundleIdentifier: string; associatedDomains?: string[] }; experiments: { baseUrl?: string; typedRoutes: boolean } };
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

  it('вебверсія для сайту збирається в теку /app, а решта дослідів лишається', () => {
    const { experiments } = config({ YIDU_WEB_BASE: '/app' });
    expect(experiments).toMatchObject({ baseUrl: '/app', typedRoutes: true });
  });
});
