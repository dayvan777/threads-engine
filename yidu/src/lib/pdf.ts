import type { Box } from './layout';
import { type Font, readFont, readText } from './pdf-font';
import { type Dict, Document, latin, Lexer, Name, Op, Stream, type Value } from './pdf-objects';

/**
 * Текст із PDF просто в застосунку: однаково на телефоні, в Expo Go і в браузері, і нікуди не надсилаючи файла.
 * Читаємо лише те, що треба квитку: які слова і де на сторінці. Малюнків, форм і підписів не чіпаємо.
 */
export type PdfText = {
  /** Аркуші: сторінка, а для перевернутих частин талона ще один окремий. */
  sheets: Box[][];
  /** locked: захищений; picture: тексту немає, лише зображення; broken: це не PDF або він пошкоджений. */
  state: 'text' | 'locked' | 'picture' | 'broken';
};

/** Квиток має одну-дві сторінки, далі йдуть правила перевезення. */
const PAGES = 12;
const OPERATORS = 400_000;
/** Менше літер за це на всьому аркуші: справжній текст намальовано картинкою. */
const LEAST = 12;

type Matrix = [number, number, number, number, number, number];
const ONE: Matrix = [1, 0, 0, 1, 0, 0];
const times = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[1] * n[2],
  m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2],
  m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4],
  m[4] * n[1] + m[5] * n[3] + n[5],
];
const matrix = (v: Value[]): Matrix => (v.length === 6 && v.every((n) => typeof n === 'number') ? (v as Matrix) : ONE);

type Pen = { ctm: Matrix; font: Font | undefined; size: number; char: number; word: number; stretch: number; lead: number; rise: number };

/** Малює сторінку подумки: збирає не чорнило, а шматки тексту й їхні місця. */
class Painter {
  /** За напрямком письма: прямо, на боці, догори дриґом. */
  readonly sheets: Box[][] = [[], [], [], []];
  private left = OPERATORS;
  private fonts = new Map<Value, Font>();

  constructor(private doc: Document) {}

  run(bytes: Uint8Array, resources: Dict, start: Matrix, depth = 0) {
    let pen: Pen = { ctm: start, font: undefined, size: 1, char: 0, word: 0, stretch: 1, lead: 0, rise: 0 };
    const saved: Pen[] = [];
    let line = ONE;
    let text = ONE;
    let stack: Value[] = [];
    // Chromium так підписує знаки, яких немає в таблиці шрифту, наприклад двокрапку між цифрами.
    const marks: ({ actual: string } | undefined)[] = [];
    const lexer = new Lexer(bytes);
    const num = (i: number) => (typeof stack.at(i) === 'number' ? (stack.at(i) as number) : 0);
    const move = (x: number, y: number) => (text = line = times([1, 0, 0, 1, x, y], line));
    const show = (value: Value) => {
      if (value instanceof Uint8Array)
        text = this.show(
          value,
          pen,
          text,
          marks.findLast((m) => m !== undefined),
        );
    };

    for (let v = lexer.next(); v !== undefined && this.left > 0; v = lexer.next()) {
      if (!(v instanceof Op)) {
        if (stack.length < 64) stack.push(v);
        continue;
      }
      this.left--;
      switch (v.op) {
        case 'q':
          if (saved.length < 200) saved.push({ ...pen });
          break;
        case 'Q':
          pen = saved.pop() ?? pen;
          break;
        case 'cm':
          pen.ctm = times(matrix(stack.slice(-6)), pen.ctm);
          break;
        case 'BT':
          text = line = ONE;
          break;
        case 'Tf':
          pen.size = num(-1);
          pen.font = this.font(stack.at(-2), resources);
          break;
        case 'Tc':
          pen.char = num(-1);
          break;
        case 'Tw':
          pen.word = num(-1);
          break;
        case 'Tz':
          pen.stretch = num(-1) / 100;
          break;
        case 'TL':
          pen.lead = num(-1);
          break;
        case 'Ts':
          pen.rise = num(-1);
          break;
        case 'Td':
          move(num(-2), num(-1));
          break;
        case 'TD':
          pen.lead = -num(-1);
          move(num(-2), num(-1));
          break;
        case 'Tm':
          text = line = matrix(stack.slice(-6));
          break;
        case 'T*':
          move(0, -pen.lead);
          break;
        case 'Tj':
          show(stack.at(-1));
          break;
        case "'":
          move(0, -pen.lead);
          show(stack.at(-1));
          break;
        case '"':
          pen.word = num(-3);
          pen.char = num(-2);
          move(0, -pen.lead);
          show(stack.at(-1));
          break;
        case 'TJ': {
          const parts = stack.at(-1);
          for (const part of Array.isArray(parts) ? parts : [])
            if (typeof part === 'number') text = times([1, 0, 0, 1, (-part / 1000) * pen.size * pen.stretch, 0], text);
            else show(part);
          break;
        }
        case 'BMC':
          marks.push(undefined);
          break;
        case 'BDC': {
          const label = stack.at(-1);
          const actual = this.doc.dict(label instanceof Name ? this.doc.dict(resources.Properties)[label.name] : label).ActualText;
          marks.push(actual instanceof Uint8Array ? { actual: readText(actual) } : undefined);
          break;
        }
        case 'EMC':
          marks.pop();
          break;
        case 'Do':
          this.form(stack.at(-1), resources, pen.ctm, depth);
          break;
        case 'ID':
          // Вкладена картинка: довільні байти до «EI», інакше вони здаються операторами.
          while (lexer.at < bytes.length && !/^\sEI\s/.test(latin(bytes.subarray(lexer.at, lexer.at + 4)))) lexer.at++;
          break;
      }
      stack = [];
    }
  }

  private font(value: Value, resources: Dict): Font | undefined {
    const key = value instanceof Name ? this.doc.dict(resources.Font)[value.name] : undefined;
    const dict = this.doc.get(key);
    const known = this.fonts.get(dict);
    if (known || !dict) return known;
    const font = readFont(this.doc, this.doc.dict(key));
    this.fonts.set(dict, font);
    return font;
  }

  private form(value: Value, resources: Dict, ctm: Matrix, depth: number) {
    const form = value instanceof Name ? this.doc.get(this.doc.dict(resources.XObject)[value.name]) : undefined;
    if (!(form instanceof Stream) || this.doc.name(form.dict.Subtype) !== 'Form' || depth > 8) return;
    const own = form.dict.Resources === undefined ? resources : this.doc.dict(form.dict.Resources);
    const place = matrix(this.doc.list(form.dict.Matrix).map((n) => this.doc.get(n)));
    this.run(this.doc.data(form), own, times(place, ctm), depth + 1);
  }

  /** Записує шматок і повертає, де стоїть перо після нього. */
  private show(bytes: Uint8Array, pen: Pen, from: Matrix, mark?: { actual: string }): Matrix {
    const { font, size, stretch } = pen;
    if (!font) return from;
    let text = '';
    let shift = 0;
    for (let i = 0; i < bytes.length; i += font.wide ? 2 : 1) {
      const code = font.wide ? bytes[i] * 256 + (bytes[i + 1] ?? 0) : bytes[i];
      text += font.text(code);
      shift += (font.width(code) * size + pen.char + (code === 32 && !font.wide ? pen.word : 0)) * stretch;
    }
    const to = times([1, 0, 0, 1, shift, 0], from);
    if (mark) [text, mark.actual] = [mark.actual, ''];
    if (text.trim()) {
      const a = times([1, 0, 0, 1, 0, pen.rise], times(from, pen.ctm));
      const b = times(to, pen.ctm);
      const turn = ((Math.round(Math.atan2(a[1], a[0]) / (Math.PI / 2)) % 4) + 4) % 4;
      // Повертаємо аркуш так, щоб цей текст читався прямо; далі «y» росте донизу.
      const [x, y] = [
        [a[4], -a[5]],
        [a[5], a[4]],
        [-a[4], a[5]],
        [-a[5], -a[4]],
      ][turn];
      const height = Math.abs(size) * Math.hypot(a[2], a[3]);
      const width = Math.hypot(b[4] - a[4], b[5] - a[5]);
      if (height > 0) this.sheets[turn].push({ text, x, y: y - height * 0.8, width, height });
    }
    return to;
  }
}

export function readPdf(bytes: Uint8Array): PdfText {
  if (!latin(bytes.subarray(0, 1024)).includes('%PDF')) return { state: 'broken', sheets: [] };
  const doc = new Document(bytes);
  if (doc.locked) return { state: 'locked', sheets: [] };
  const pages = doc.pages(PAGES);
  const sheets = pages.flatMap((page) => {
    const [x0, y0] = doc.list(page.MediaBox).map((n) => doc.number(n, 0));
    const turn = (((doc.number(page.Rotate, 0) / 90) % 4) + 4) % 4;
    const origin: Matrix = [1, 0, 0, 1, -(x0 ?? 0), -(y0 ?? 0)];
    const rotate = ([ONE, [0, -1, 1, 0, 0, 0], [-1, 0, 0, -1, 0, 0], [0, 1, -1, 0, 0, 0]] as Matrix[])[Math.round(turn)] ?? ONE;
    const painter = new Painter(doc);
    // Частини вмісту сторінки це один потік, розрізаний де завгодно.
    const parts = doc.list(page.Contents).flatMap((c) => {
      const stream = doc.get(c);
      return stream instanceof Stream ? [doc.data(stream), Uint8Array.of(10)] : [];
    });
    const content = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
    parts.reduce((at, p) => (content.set(p, at), at + p.length), 0);
    painter.run(content, doc.dict(page.Resources), times(origin, rotate));
    return painter.sheets.filter((s) => s.length);
  });
  const letters = sheets.flat().reduce((sum, b) => sum + b.text.replace(/[\s\u0000-\u001f]/g, '').length, 0);
  if (letters >= LEAST || (letters > 0 && !pages.some((p) => hasImage(doc, p)))) return { state: 'text', sheets };
  return { state: pages.length ? 'picture' : 'broken', sheets: [] };
}

const hasImage = (doc: Document, page: Dict) =>
  Object.values(doc.dict(doc.dict(page.Resources).XObject)).some((x) => doc.name(doc.dict(x).Subtype) === 'Image');
