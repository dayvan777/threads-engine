import { readKinCode, snapshotCode } from './code';

jest.mock('expo-crypto', () => ({ getRandomBytes: (n: number) => crypto.getRandomValues(new Uint8Array(n)) }));

const shared = {
  at: Date.UTC(2026, 11, 25, 12),
  people: [{ name: 'Олена', child: false, status: { kind: 'visaFree' as const }, passport: { expires: '2032-11-13' }, trips: [{ country: 'PL' as const, start: '2026-12-22', end: null }] }],
};

describe('код', () => {
  const live = `${'A'.repeat(22)}.${'B'.repeat(42)}A`;

  it('знімок читається з самого коду, без сервера', () => {
    expect(readKinCode(snapshotCode(shared))).toEqual({ kind: 'still', shared });
  });

  it('живий код дає лише адресу й ключ', () => {
    expect(readKinCode(live)).toMatchObject({ kind: 'live', id: 'A'.repeat(22) });
  });

  it.each([
    ['посилання застосунку', (code: string) => `yidu://kin?f=${code}`],
    ['посилання сайту', (code: string) => `https://example.com/kin#${code}`],
    ['ціле повідомлення', (code: string) => `Дивись мої дні в «Їду».\nВідкрий «Рідні» і встав:\n${code}\nЦілую!`],
    ['пробіли довкола', (code: string) => `  ${code}\n`],
  ])('%s', (_, wrap) => {
    expect(readKinCode(wrap(snapshotCode(shared)))).toMatchObject({ kind: 'still' });
    expect(readKinCode(wrap(live))).toMatchObject({ kind: 'live' });
  });

  it.each(['', 'привіт', 's.', 's.AAAA', 'https://example.com', live.slice(0, -4)])('чуже: %j', (text) => expect(readKinCode(text)).toBeNull());
});
