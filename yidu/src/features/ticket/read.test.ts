import { readTicket } from '@/domain/ticket';
import type { Box } from '@/lib/layout';
import { toDay } from '@/lib/dates';
import * as papers from '@/lib/papers';
import { UZ_DAY } from '@/testing/tickets';
import { readPapers } from './read';

const { readFileSync } = require('node:fs');

jest.mock('@/lib/papers', () => ({
  __esModule: true,
  SIGHT: true,
  openPdf: jest.fn(),
  look: jest.fn(),
  isLocked: (e: { code?: string }) => e.code === 'ERR_LOCKED',
}));
const phone = jest.mocked(papers);

const TODAY = toDay('2026-12-25');
const drop = jest.fn();
const file = (data: Uint8Array | string) => ({
  uri: 'file:///cache/one',
  bytes: async () => (typeof data === 'string' ? new TextEncoder().encode(data) : data),
  drop,
});
const pdf = (name: string) => file(new Uint8Array(readFileSync(`src/testing/pdf/${name}.pdf`)));
const PNG = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13);
/** Рядки, які «розпізнав телефон». */
const seen = (text: string): Box[][] => [
  text.split('\n').map((line, i) => ({ text: line, x: 0, y: i * 20, width: line.length * 6, height: 12 })),
];
const country = (documents: string[][]) => readTicket(documents, TODAY)?.legs.at(-1)?.to?.land;

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(phone, 'SIGHT', true);
  phone.openPdf.mockResolvedValue([]);
  phone.look.mockResolvedValue([]);
});

test('звичайний PDF читаємо самі, рідного читача не кличемо, копію стираємо', async () => {
  const { documents, failed } = await readPapers([pdf('pdflib-flix')], TODAY);
  expect(country(documents)).toBe('PL');
  expect(failed).toBeNull();
  expect(phone.openPdf).not.toHaveBeenCalled();
  expect(phone.look).not.toHaveBeenCalled();
  expect(drop).toHaveBeenCalledTimes(1);
});

test('захищений PDF відкриває телефон', async () => {
  phone.openPdf.mockResolvedValue(seen(UZ_DAY));
  expect(country((await readPapers([pdf('locked-user')], TODAY)).documents)).toBe('PL');
  expect(phone.look).not.toHaveBeenCalled();
});

test('PDF під паролем: кажемо, що він захищений, і стираємо копію', async () => {
  phone.openPdf.mockRejectedValue(Object.assign(new Error('locked'), { code: 'ERR_LOCKED' }));
  phone.look.mockRejectedValue(Object.assign(new Error('locked'), { code: 'ERR_LOCKED' }));
  expect(await readPapers([pdf('locked-user')], TODAY)).toEqual({ documents: [], failed: 'locked' });
  expect(drop).toHaveBeenCalledTimes(1);
});

test('сторінка-картинка і знімок екрана: літери розпізнає телефон', async () => {
  phone.look.mockResolvedValue(seen(UZ_DAY));
  expect(country((await readPapers([pdf('picture')], TODAY)).documents)).toBe('PL');
  expect(country((await readPapers([file(PNG)], TODAY)).documents)).toBe('PL');
  expect(phone.look).toHaveBeenCalledTimes(2);
});

test('телефон не вгадав мови: пробуємо ще раз, назвавши її', async () => {
  phone.look.mockResolvedValueOnce(seen('KNIB nACA*HPCbKNN')).mockResolvedValueOnce(seen(UZ_DAY));
  expect(country((await readPapers([file(PNG)], TODAY)).documents)).toBe('PL');
  expect(phone.look.mock.calls.map(([, languages]) => languages[0])).toEqual([undefined, 'uk-UA']);
});

test('текст: вставлений і файлом', async () => {
  expect(country((await readPapers([{ text: UZ_DAY }], TODAY)).documents)).toBe('PL');
  expect(country((await readPapers([file(UZ_DAY)], TODAY)).documents)).toBe('PL');
});

test('кілька файлів: кожен окремо, невдалий не заважає решті', async () => {
  const { documents, failed } = await readPapers([pdf('pdflib-flix'), file('Рецепт борщу: буряк, капуста, картопля')], TODAY);
  expect(documents).toHaveLength(1);
  expect(failed).toBe('none');
});

describe('коли не вийшло, кажемо чому', () => {
  const why = async (paper: ReturnType<typeof file> | { text: string }) => (await readPapers([paper], TODAY)).failed;
  test('тексту багато, а дороги немає', async () => expect(await why({ text: 'Дякуємо за замовлення! Чекаємо тебе знову.' })).toBe('none'));
  test('на знімку немає літер', async () => expect(await why(file(PNG))).toBe('none'));
  test('це не картинка і не PDF', async () => {
    phone.look.mockRejectedValue(Object.assign(new Error('no'), { code: 'ERR_UNREADABLE' }));
    expect(await why(file(Uint8Array.of(0x50, 0x4b, 3, 4, 0, 0, 0, 0)))).toBe('broken');
  });
  test('файл зник, поки відкривали', async () => {
    const gone = { ...file(''), bytes: async () => Promise.reject(new Error('gone')) };
    expect(await why(gone)).toBe('broken');
    expect(drop).toHaveBeenCalledTimes(1);
  });
  test('браузер картинок не читає', async () => {
    jest.replaceProperty(phone, 'SIGHT', false);
    expect(await why(file(PNG))).toBe('picture');
    expect(await why(pdf('picture'))).toBe('picture');
    expect(await why(pdf('locked-user'))).toBe('locked');
    expect(phone.look).not.toHaveBeenCalled();
  });
  test('браузер не називає картинкою все, чого не прочитав', async () => {
    jest.replaceProperty(phone, 'SIGHT', false);
    expect(await why(file(Uint8Array.of(0x50, 0x4b, 3, 4, 0, 0, 0, 0)))).toBe('broken');
    expect(await why(file('%PDF-1.7\n\0\0обірваний файл'))).toBe('broken');
  });
});
