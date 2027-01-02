import { type Art, isGroup, isWords, type Words } from './shape';
import { STICKERS } from './stickers';

const words = (art: readonly Art[]): Words[] => art.flatMap((a) => (isGroup(a) ? words(a.kids) : isWords(a) ? [a] : []));
/** Без розділових знаків і повторів: кожен рядок намальовано двічі, літерами й їхнім боком. */
const plain = (s: string) => s.toLowerCase().replace(/['’.]/g, '');

test('шістнадцять різних наліпок, і кожна каже те саме, що її опис', () => {
  expect(new Set(STICKERS.map((s) => s.id)).size).toBe(16);
  for (const { text, art } of STICKERS) expect(plain([...new Set(words(art).map((w) => w.text))].join(' '))).toBe(plain(text));
});

test('у наборі є найчастіша відповідь з дороги й те, що на неї пишуть', () => {
  const said = STICKERS.map((s) => s.text);
  for (const text of ['Вже їду', 'Доїхали!', 'Розетка є?', 'По каві й далі']) expect(said).toContain(text);
});
