/** Літери, яких не розкладає NFD. */
const PLAIN: Record<string, string> = {
  ł: 'l',
  ø: 'o',
  đ: 'd',
  ð: 'd',
  ß: 's',
  æ: 'a',
  œ: 'o',
  ı: 'i',
  þ: 't',
  ы: 'и',
  є: 'е',
  э: 'е',
  ґ: 'г',
  і: 'и',
};
const QUOTES = /['’‘ʼ`´]/;

const seen = new Map<string, string>();
function plain(char: string): string {
  const known = seen.get(char);
  if (known !== undefined) return known;
  const base = QUOTES.test(char) ? "'" : char.toLowerCase().normalize('NFD')[0];
  const out = char.length > 1 ? char : (PLAIN[base] ?? base);
  seen.set(char, out);
  return out;
}

/** Однакові на вигляд літери двох абеток: на квитках і після розпізнавання вони змішані в одному слові («Чернiвцi»). */
const LATIN = 'aceiopxykmtbh';
const CYRILLIC = 'асеиорхукмтвн';
const swap = (word: string, from: string, to: string) => Array.from(word, (c) => to[from.indexOf(c)] ?? c).join('');
const oneScript = (word: string): string => (/[dfgjlnqrsuvwz]/.test(word) ? swap(word, CYRILLIC, LATIN) : swap(word, LATIN, CYRILLIC));

/** Малі літери однієї абетки й без значків. Довжина та сама: місце слова в `flat(text)` це його місце в самому тексті. */
export const flat = (text: string): string =>
  Array.from(text, plain)
    .join('')
    .replace(/[a-z]+[а-я][a-zа-я]*|[а-я]+[a-z][a-zа-я]*/g, oneScript);

/** Слово з `flat` для порівняння: без м'якого знака й апострофа, бо їх часто гублять. */
export const wordKey = (word: string): string => word.replace(/[ьъ']/g, '');

export const WORD = /[a-zа-я]+(?:'[a-zа-я]+)*/g;

/** Одна форма для всіх написань: «Kraków», «KRAKOW» і «krakow» це одне й те саме. */
export const fold = (text: string): string => (flat(text.normalize('NFC')).match(WORD) ?? []).map(wordKey).join(' ');
