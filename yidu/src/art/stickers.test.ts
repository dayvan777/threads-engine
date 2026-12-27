import { type Art, isGroup, isWords, type Words } from './shape';
import { STICKERS } from './stickers';

const words = (art: readonly Art[]): Words[] => art.flatMap((a) => (isGroup(a) ? words(a.kids) : isWords(a) ? [a] : []));
/** Без розділових знаків і повторів: кожен рядок намальовано двічі, літерами й їхнім боком. */
const plain = (s: string) => s.toLowerCase().replace(/['’.]/g, '');

test('дванадцять різних наліпок, і кожна каже те саме, що її опис', () => {
  expect(new Set(STICKERS.map((s) => s.id)).size).toBe(12);
  for (const { text, art } of STICKERS) expect(plain([...new Set(words(art).map((w) => w.text))].join(' '))).toBe(plain(text));
});
