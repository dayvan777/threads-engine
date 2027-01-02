import { type Dict, type Document, Lexer, Name, Op, Stream, type Value } from './pdf-objects';

/** Шрифт PDF: який знак ховається за кодом і яка в нього ширина. */
export type Font = {
  /** Код займає два байти. */
  wide: boolean;
  text: (code: number) => string;
  /** У частках розміру шрифту. */
  width: (code: number) => number;
};

/** Верхня половина таблиці Windows-1252, нею користуються майже всі прості шрифти. */
const WIN = '€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ';
const MAC =
  'ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»…\u00a0ÀÃÕŒœ–—“”‘’÷◊ÿŸ⁄€‹›ﬁﬂ‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔ\u0000ÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ';
const plain = (code: number, mac: boolean) =>
  code < 128 ? String.fromCharCode(code) : mac ? (MAC[code - 128] ?? '') : code < 160 ? WIN[code - 128] : String.fromCharCode(code);

const SIGNS: Record<string, string> = {
  space: ' ',
  exclam: '!',
  quotedbl: '"',
  numbersign: '#',
  dollar: '$',
  percent: '%',
  ampersand: '&',
  quotesingle: "'",
  quoteright: '’',
  quoteleft: '‘',
  parenleft: '(',
  parenright: ')',
  asterisk: '*',
  plus: '+',
  comma: ',',
  hyphen: '-',
  minus: '−',
  period: '.',
  slash: '/',
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  colon: ':',
  semicolon: ';',
  less: '<',
  equal: '=',
  greater: '>',
  question: '?',
  at: '@',
  bracketleft: '[',
  bracketright: ']',
  underscore: '_',
  bar: '|',
  endash: '–',
  emdash: '—',
  bullet: '•',
  degree: '°',
  guillemotleft: '«',
  guillemotright: '»',
  quotedblleft: '“',
  quotedblright: '”',
  quotedblbase: '„',
  ellipsis: '…',
  Euro: '€',
  numero: '№',
  arrowright: '→',
  germandbls: 'ß',
  ae: 'æ',
  AE: 'Æ',
  oe: 'œ',
  OE: 'Œ',
  oslash: 'ø',
  Oslash: 'Ø',
  lslash: 'ł',
  Lslash: 'Ł',
  dcroat: 'đ',
  Dcroat: 'Đ',
  eth: 'ð',
  Eth: 'Ð',
  thorn: 'þ',
  Thorn: 'Þ',
  dotlessi: 'ı',
  fi: 'fi',
  fl: 'fl',
  nbspace: ' ',
  afii10023: 'Ё',
  afii10071: 'ё',
  afii10050: 'Ґ',
  afii10098: 'ґ',
  afii10053: 'Є',
  afii10101: 'є',
  afii10055: 'І',
  afii10103: 'і',
  afii10056: 'Ї',
  afii10104: 'ї',
  afii61352: '№',
};
const ACCENTS: Record<string, string> = {
  grave: '\u0300',
  acute: '\u0301',
  circumflex: '\u0302',
  tilde: '\u0303',
  macron: '\u0304',
  breve: '\u0306',
  dotaccent: '\u0307',
  dieresis: '\u0308',
  ring: '\u030a',
  hungarumlaut: '\u030b',
  caron: '\u030c',
  cedilla: '\u0327',
  commaaccent: '\u0326',
  ogonek: '\u0328',
};

/** «odieresis», «afii10026», «uni0456»: знак за його назвою. */
function glyph(full: string): string {
  const name = full.split('.')[0];
  const known = SIGNS[name];
  if (known !== undefined) return known;
  if (/^[A-Za-z]$/.test(name)) return name;
  const code = /^(?:uni|u)([0-9A-F]{4,6})$/.exec(name);
  if (code) return String.fromCodePoint(Math.min(parseInt(code[1].slice(0, name.startsWith('uni') ? 4 : 6), 16), 0x10ffff));
  const cyrillic = Number(/^afii(100\d\d)$/.exec(name)?.[1]);
  // А…Я і а…я йдуть поспіль, лише «Ё» стоїть посередині окремо.
  if (cyrillic >= 10017 && cyrillic <= 10049) return String.fromCharCode(0x410 + cyrillic - 10017 - (cyrillic > 10023 ? 1 : 0));
  if (cyrillic >= 10065 && cyrillic <= 10097) return String.fromCharCode(0x430 + cyrillic - 10065 - (cyrillic > 10071 ? 1 : 0));
  const accent = ACCENTS[name.slice(1)];
  return accent ? (name[0] + accent).normalize('NFC') : '';
}

const number = (bytes: Uint8Array) => bytes.reduce((sum, b) => sum * 256 + b, 0);
function utf16(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) out += String.fromCharCode(bytes[i] * 256 + bytes[i + 1]);
  return bytes.length === 1 ? String.fromCharCode(bytes[0]) : out;
}

/** Рядок із властивостей документа: UTF-16 з позначкою на початку або просто латиниця. */
export const readText = (bytes: Uint8Array): string =>
  bytes[0] === 0xfe && bytes[1] === 0xff ? utf16(bytes.subarray(2)) : Array.from(bytes, (b) => plain(b, false)).join('');

type Unicode = { get: (code: number) => string | undefined; /** Скільки байтів у коді, якщо таблиця про це каже. */ size?: number };

/** Таблиця ToUnicode: окремі знаки й проміжки. */
function unicode(bytes: Uint8Array): Unicode {
  const single = new Map<number, string>();
  const ranges: { from: number; to: number; text: string }[] = [];
  let size: number | undefined;
  let stack: Value[] = [];
  const lexer = new Lexer(bytes);
  for (let v = lexer.next(); v !== undefined; v = lexer.next()) {
    if (!(v instanceof Op)) {
      stack.push(v);
      continue;
    }
    const codes = stack.filter((s): s is Uint8Array | Value[] => s instanceof Uint8Array || Array.isArray(s));
    if (v.op === 'endcodespacerange' && codes[0] instanceof Uint8Array) size = codes[0].length;
    if (v.op === 'endbfchar')
      for (let i = 0; i + 1 < codes.length; i += 2) {
        const [from, to] = [codes[i], codes[i + 1]];
        if (from instanceof Uint8Array && to instanceof Uint8Array) single.set(number(from), utf16(to));
      }
    if (v.op === 'endbfrange')
      for (let i = 0; i + 2 < codes.length; i += 3) {
        const [from, to, target] = [codes[i], codes[i + 1], codes[i + 2]];
        if (!(from instanceof Uint8Array) || !(to instanceof Uint8Array)) continue;
        if (Array.isArray(target)) target.forEach((t, n) => t instanceof Uint8Array && single.set(number(from) + n, utf16(t)));
        else ranges.push({ from: number(from), to: number(to), text: utf16(target) });
      }
    stack = [];
  }
  return {
    size,
    get: (code) => {
      const one = single.get(code);
      if (one !== undefined) return one;
      const range = ranges.find((r) => code >= r.from && code <= r.to);
      return range && range.text.slice(0, -1) + String.fromCharCode(range.text.charCodeAt(range.text.length - 1) + code - range.from);
    },
  };
}

/** Ширини Helvetica від пробілу до «~»: стандартні шрифти у файл не вкладають, а проміжки між словами треба знати. */
const HELVETICA =
  '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'
    .split(' ')
    .map((w) => +w / 1000);

export function readFont(doc: Document, font: Dict): Font {
  const map = doc.get(font.ToUnicode);
  const table: Unicode = map instanceof Stream ? unicode(doc.data(map)) : { get: () => undefined };
  const widths = new Map<number, number>();

  if (doc.name(font.Subtype) === 'Type0') {
    const inner = doc.dict(doc.list(font.DescendantFonts)[0]);
    const usual = doc.number(inner.DW, 1000) / 1000;
    const w = doc.list(inner.W);
    for (let i = 0; i < w.length;) {
      const from = doc.number(w[i], 0);
      const next = doc.get(w[i + 1]);
      if (Array.isArray(next)) {
        next.forEach((v, n) => widths.set(from + n, doc.number(v, 0) / 1000));
        i += 2;
      } else {
        const [to, width] = [Math.min(doc.number(next, 0), from + 65_535), doc.number(w[i + 2], 0) / 1000];
        for (let c = from; c <= to; c++) widths.set(c, width);
        i += 3;
      }
    }
    return { wide: table.size !== 1, text: (c) => table.get(c) ?? '', width: (c) => widths.get(c) ?? usual };
  }

  const encoding = doc.get(font.Encoding);
  const base = doc.name(encoding) || doc.name(doc.dict(encoding).BaseEncoding);
  const names = new Map<number, string>();
  let code = 0;
  for (const v of doc.list(doc.dict(encoding).Differences)) {
    const item = doc.get(v);
    if (typeof item === 'number') code = item;
    else if (item instanceof Name) names.set(code++, item.name);
  }
  const scale = doc.name(font.Subtype) === 'Type3' ? Math.abs(doc.number(doc.list(font.FontMatrix)[0], 0.001)) : 0.001;
  const first = doc.number(font.FirstChar, 0);
  doc.list(font.Widths).forEach((v, n) => widths.set(first + n, doc.number(v, 0) * scale));
  const mono = doc.name(font.BaseFont).includes('Courier');
  return {
    wide: false,
    text: (c) => table.get(c) ?? (names.has(c) ? glyph(names.get(c)!) : plain(c, base === 'MacRomanEncoding')),
    width: (c) => widths.get(c) ?? (mono ? 0.6 : (HELVETICA[c - 32] ?? 0.556)),
  };
}
