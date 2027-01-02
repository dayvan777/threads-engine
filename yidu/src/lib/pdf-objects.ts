import { Inflate } from 'fflate';

/**
 * Нижній шар читача PDF: байти в об'єкти. Таблиці xref не віримо, бо в пересланих і дописаних файлах вона часто хибна:
 * просто йдемо файлом від початку, і остання версія об'єкта перемагає.
 */
export class Name {
  constructor(readonly name: string) {}
}
export class Ref {
  constructor(readonly id: number) {}
}
/** Слово, яке не є значенням: оператор на сторінці або «obj», «endobj». */
export class Op {
  constructor(readonly op: string) {}
}
export class Stream {
  constructor(
    readonly dict: Dict,
    readonly raw: Uint8Array,
  ) {}
}
export type Dict = { [key: string]: Value };
export type Value = number | boolean | null | undefined | Uint8Array | Name | Ref | Op | Stream | Value[] | Dict;

export const isDict = (v: Value): v is Dict =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && [Name, Ref, Op, Stream, Uint8Array].every((kind) => !(v instanceof kind));
export const latin = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 4096) out += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return out;
};

const space = (c: number) => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
const digit = (c: number) => c >= 48 && c <= 57;
const DELIMITERS = new Set(Array.from('()<>[]{}/%', (c) => c.charCodeAt(0)));
const regular = (c: number) => !space(c) && !DELIMITERS.has(c);
const hex = (c: number) => (digit(c) ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1);
const ESCAPES: Record<string, number> = { n: 10, r: 13, t: 9, b: 8, f: 12 };
/** Глибше за це вкладають лише зіпсовані файли. */
const DEEP = 40;

export class Lexer {
  constructor(
    readonly bytes: Uint8Array,
    public at = 0,
    private depth = 0,
  ) {}

  private skip() {
    const { bytes } = this;
    while (this.at < bytes.length) {
      const c = bytes[this.at];
      if (c === 37) while (this.at < bytes.length && bytes[this.at] !== 10 && bytes[this.at] !== 13) this.at++;
      else if (space(c)) this.at++;
      else break;
    }
  }

  /** Наступне значення або оператор. undefined: кінець. */
  next(): Value {
    this.skip();
    const { bytes } = this;
    if (this.at >= bytes.length) return undefined;
    const c = bytes[this.at];
    const char = String.fromCharCode(c);
    if (char === '/') return this.name();
    if (char === '(') return this.text();
    if (char === '<') return bytes[this.at + 1] === c ? this.dict() : this.hexText();
    if (char === '[') {
      this.at++;
      return this.list(']');
    }
    if (!regular(c)) {
      this.at += char === '>' && bytes[this.at + 1] === c ? 2 : 1;
      return new Op(char === '>' ? '>>' : char);
    }
    const from = this.at;
    while (this.at < bytes.length && regular(bytes[this.at])) this.at++;
    const word = latin(bytes.subarray(from, Math.min(this.at, from + 64)));
    if (digit(c) || char === '-' || char === '+' || char === '.') {
      const n = parseFloat(word.replace(/^[+-]*(?=-)/, ''));
      return Number.isFinite(n) ? n : 0;
    }
    return word === 'true' ? true : word === 'false' ? false : word === 'null' ? null : new Op(word);
  }

  private name(): Name {
    const { bytes } = this;
    const from = ++this.at;
    while (this.at < bytes.length && regular(bytes[this.at])) this.at++;
    return new Name(
      latin(bytes.subarray(from, this.at)).replace(/#([0-9a-f]{2})/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16))),
    );
  }

  private text(): Uint8Array {
    const { bytes } = this;
    const out: number[] = [];
    let open = 1;
    for (this.at++; this.at < bytes.length; this.at++) {
      let c = bytes[this.at];
      if (c === 40) open++;
      else if (c === 41 && --open === 0) {
        this.at++;
        break;
      } else if (c === 92) {
        c = bytes[++this.at];
        const known = ESCAPES[String.fromCharCode(c)];
        if (known !== undefined) c = known;
        else if (c >= 48 && c <= 55) {
          let code = c - 48;
          for (let n = 0; n < 2 && bytes[this.at + 1] >= 48 && bytes[this.at + 1] <= 55; n++) code = code * 8 + bytes[++this.at] - 48;
          c = code & 255;
        } else if (c === 13 || c === 10) {
          // Перенесення рядка лише в записі файла, у тексті його немає.
          if (c === 13 && bytes[this.at + 1] === 10) this.at++;
          continue;
        }
      }
      out.push(c);
    }
    return Uint8Array.from(out);
  }

  private hexText(): Uint8Array {
    const { bytes } = this;
    const half: number[] = [];
    for (this.at++; this.at < bytes.length && bytes[this.at] !== 62; this.at++)
      if (hex(bytes[this.at]) >= 0) half.push(hex(bytes[this.at]));
    this.at++;
    if (half.length % 2) half.push(0);
    return Uint8Array.from({ length: half.length / 2 }, (_, i) => half[i * 2] * 16 + half[i * 2 + 1]);
  }

  private list(end: string): Value[] {
    const out: Value[] = [];
    if (this.depth++ > DEEP) this.at = this.bytes.length;
    for (let v = this.next(); v !== undefined; v = this.next()) {
      if (v instanceof Op) {
        if (v.op === end) break;
        // «12 0 R»: два числа перед R це посилання.
        if (v.op === 'R' && out.length > 1) out.splice(-2, 2, new Ref(Number(out[out.length - 2])));
        else if (v.op.startsWith('end') || v.op === 'stream') {
          this.at -= v.op.length;
          break;
        }
      } else out.push(v);
    }
    this.depth--;
    return out;
  }

  private dict(): Dict {
    this.at += 2;
    const list = this.list('>>');
    const out: Dict = {};
    for (let i = 0; i + 1 < list.length;) {
      const key = list[i++];
      if (key instanceof Name) out[key.name] = list[i++];
    }
    return out;
  }
}

const find = (bytes: Uint8Array, word: string, from: number): number => {
  const codes = Array.from(word, (c) => c.charCodeAt(0));
  for (let i = from; i <= bytes.length - codes.length; i++)
    if (bytes[i] === codes[0] && codes.every((c, n) => bytes[i + n] === c)) return i;
  return -1;
};
const starts = (bytes: Uint8Array, word: string, at: number) => Array.from(word).every((c, n) => bytes[at + n] === c.charCodeAt(0));

// ── Розпакування ──────────────────────────────────────────────────────────

/** Стільки розпакованого тексту не має жоден квиток: далі це зіпсований або зловмисний файл. */
const MOST = 24_000_000;

/** Розпаковує частинами: з обрізаного файла лишається те, що встигли, а бомба зупиняється на межі. */
function inflate(data: Uint8Array): Uint8Array {
  const zlib = data.length > 2 && (data[0] & 15) === 8 && ((data[0] << 8) | data[1]) % 31 === 0;
  const parts: Uint8Array[] = [];
  let size = 0;
  const stream = new Inflate((chunk) => {
    parts.push(chunk);
    size += chunk.length;
  });
  try {
    for (let at = zlib ? 2 : 0; at < data.length && size < MOST; at += 8192)
      stream.push(data.subarray(at, at + 8192), at + 8192 >= data.length);
  } catch {
    // Далі дані зіпсовано: працюємо з тим, що є.
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function ascii85(data: Uint8Array): Uint8Array {
  const out: number[] = [];
  let group: number[] = [];
  const flush = (n: number) => {
    while (group.length < 5) group.push(84);
    const value = group.reduce((sum, d) => sum * 85 + d, 0);
    for (let i = 0; i < n; i++) out.push(Math.floor(value / 256 ** (3 - i)) & 255);
    group = [];
  };
  for (const c of data) {
    if (c === 126) break;
    if (c === 122 && group.length === 0) out.push(0, 0, 0, 0);
    else if (c >= 33 && c <= 117) {
      group.push(c - 33);
      if (group.length === 5) flush(4);
    }
  }
  if (group.length > 1) flush(group.length - 1);
  return Uint8Array.from(out);
}

/** Потоки об'єктів і таблиці перед стисненням «віднімають» сусідній байт, тут повертаємо його назад. */
function unpredict(data: Uint8Array, { Predictor = 1, Columns = 1, Colors = 1, BitsPerComponent = 8 }: Dict): Uint8Array {
  if (Number(Predictor) < 10) return data;
  const pixel = Math.max(1, (Number(Colors) * Number(BitsPerComponent)) >> 3);
  const row = Math.ceil((Number(Columns) * Number(Colors) * Number(BitsPerComponent)) / 8);
  const lines = Math.floor(data.length / (row + 1));
  const out = new Uint8Array(lines * row);
  for (let y = 0; y < lines; y++) {
    const kind = data[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const at = y * row + x;
      const left = x >= pixel ? out[at - pixel] : 0;
      const up = y > 0 ? out[at - row] : 0;
      const corner = y > 0 && x >= pixel ? out[at - row - pixel] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
      const add = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][kind] ?? 0;
      out[at] = data[y * (row + 1) + 1 + x] + add;
    }
  }
  return out;
}

// ── Файл ──────────────────────────────────────────────────────────────────

export class Document {
  private objects = new Map<number, Value>();
  root: Value;
  /** Зашифрований: без рідного читача тексту не дістати. */
  locked = false;

  constructor(bytes: Uint8Array) {
    for (let i = 0; i < bytes.length; i++) {
      const c = bytes[i];
      if (c === 116 && starts(bytes, 'trailer', i)) {
        const dict = new Lexer(bytes, i + 7).next();
        if (isDict(dict)) this.trailer(dict);
        i += 7;
      } else if (c === 111 && starts(bytes, 'obj', i) && !(bytes[i - 1] > 64)) i = this.object(bytes, i) - 1;
    }
  }

  private trailer(dict: Dict) {
    this.root = dict.Root ?? this.root;
    this.locked ||= dict.Encrypt !== undefined && dict.Encrypt !== null;
  }

  /** «12 0 obj …»: повертає, звідки читати далі. */
  private object(bytes: Uint8Array, at: number): number {
    let p = at - 1;
    const back = (test: (c: number) => boolean) => {
      const end = p;
      while (p >= 0 && end - p < 12 && test(bytes[p])) p--;
      return latin(bytes.subarray(p + 1, end + 1));
    };
    back(space);
    const gen = back(digit);
    back(space);
    const id = back(digit);
    const lexer = new Lexer(bytes, at + 3);
    if (!gen || !id) return lexer.at;
    const value = lexer.next();
    const after = lexer.at;
    const word = lexer.next();
    if (!isDict(value) || !(word instanceof Op) || word.op !== 'stream') {
      this.objects.set(+id, value);
      return after;
    }
    let from = lexer.at;
    if (bytes[from] === 13) from++;
    if (bytes[from] === 10) from++;
    const length = typeof value.Length === 'number' ? value.Length : -1;
    const sure = length >= 0 && find(bytes.subarray(0, Math.min(bytes.length, from + length + 16)), 'endstream', from + length) >= 0;
    const found = sure ? from + length : find(bytes, 'endstream', from);
    const end = found < 0 ? bytes.length : found;
    const stream = new Stream(value, bytes.subarray(from, end));
    this.objects.set(+id, stream);
    const type = value.Type instanceof Name ? value.Type.name : '';
    if (type === 'XRef') this.trailer(value);
    if (type === 'ObjStm' && !this.locked) this.packed(stream);
    return end;
  }

  /** Кілька об'єктів в одному стисненому потоці. */
  private packed(stream: Stream) {
    const data = this.data(stream);
    const head = new Lexer(data);
    const first = Number(this.get(stream.dict.First));
    const count = Math.min(Number(this.get(stream.dict.N)), 100_000);
    for (let i = 0; i < count; i++) {
      const [id, offset] = [head.next(), head.next()];
      if (typeof id !== 'number' || typeof offset !== 'number') break;
      this.objects.set(id, new Lexer(data, first + offset).next());
    }
  }

  get(value: Value): Value {
    for (let n = 0; value instanceof Ref && n < 10; n++) value = this.objects.get(value.id);
    return value;
  }
  dict(value: Value): Dict {
    const found = this.get(value);
    return found instanceof Stream ? found.dict : isDict(found) ? found : {};
  }
  list(value: Value): Value[] {
    const found = this.get(value);
    return Array.isArray(found) ? found : found === undefined || found === null ? [] : [found];
  }
  name(value: Value): string {
    const found = this.get(value);
    return found instanceof Name ? found.name : '';
  }
  number(value: Value, or: number): number {
    const found = this.get(value);
    return typeof found === 'number' ? found : or;
  }

  /** Розпакований вміст потоку. Порожньо, якщо це картинка або стиснення, якого не знаємо. */
  data({ dict, raw }: Stream): Uint8Array {
    const params = this.list(dict.DecodeParms);
    return this.list(dict.Filter).reduce<Uint8Array>((data, filter, i) => {
      const name = this.name(filter);
      const options = this.dict(params[i]);
      if (name === 'FlateDecode' || name === 'Fl') return unpredict(inflate(data), options);
      if (name === 'ASCII85Decode' || name === 'A85') return ascii85(data);
      if (name === 'ASCIIHexDecode' || name === 'AHx') return new Lexer(latinBytes(`<${latin(data)}`)).next() as Uint8Array;
      return new Uint8Array();
    }, raw);
  }

  /** Усі сторінки по порядку разом із тим, що вони успадкували. */
  pages(limit: number): Dict[] {
    const out: Dict[] = [];
    const seen = new Set<Value>();
    const walk = (value: Value, from: Dict) => {
      const node = this.dict(value);
      if (out.length >= limit || seen.has(node)) return;
      seen.add(node);
      const own = { ...from };
      for (const key of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) if (node[key] !== undefined) own[key] = node[key];
      if (node.Kids !== undefined) for (const kid of this.list(node.Kids)) walk(kid, own);
      else if (node.Contents !== undefined) out.push({ ...own, Contents: node.Contents });
    };
    walk(this.dict(this.root).Pages, {});
    // Дерево сторінок загублено: беремо сторінки в порядку файла.
    if (!out.length) for (const value of this.objects.values()) if (isDict(value) && this.name(value.Type) === 'Page') walk(value, {});
    return out;
  }
}

const latinBytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));
