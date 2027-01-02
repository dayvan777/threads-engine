/** Адреси читаються під час збірки, тому модуль щоразу беремо наново. */
const load = (env: Record<string, string> = {}) => {
  const names = ['EXPO_PUBLIC_YIDU_INSURANCE', 'EXPO_PUBLIC_YIDU_GREEN_CARD', 'EXPO_PUBLIC_YIDU_BUS'];
  for (const name of names) delete process.env[name];
  Object.assign(process.env, env);
  let shops!: typeof import('./shops');
  jest.isolateModules(() => {
    shops = require('./shops');
  });
  for (const name of names) delete process.env[name];
  return shops;
};

it('поки договору немає, посилання звичайне і партнерським не називається', () => {
  const { shop } = load();
  expect(shop('insurance')).toEqual({
    label: 'Порівняти страховки на hotline.finance',
    url: 'https://hotline.finance/ua/insurance-travel',
    paid: false,
  });
  expect(shop('bus').url).toBe('https://infobus.eu/');
});

it('з партнерською адресою рядок сам каже, що на ньому заробляють', () => {
  const { shop } = load({ EXPO_PUBLIC_YIDU_BUS: 'https://infobus.eu/?ref=yidu' });
  expect(shop('bus')).toMatchObject({ url: 'https://infobus.eu/?ref=yidu', paid: true });
  expect(shop('insurance').paid).toBe(false);
});

it('адресу з помилкою чи без шифрування не бере', () => {
  for (const url of ['http://infobus.eu/?ref=yidu', 'infobus', '']) {
    expect(load({ EXPO_PUBLIC_YIDU_BUS: url }).shop('bus')).toMatchObject({ url: 'https://infobus.eu/', paid: false });
  }
});
