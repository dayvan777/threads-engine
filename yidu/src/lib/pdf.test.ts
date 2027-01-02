import { zlibSync } from 'fflate';
import { readings } from './layout';
import { readPdf } from './pdf';

const { readFileSync } = require('node:fs');

/** Ті самі вигадані квитки, зроблені різними програмами: Chromium, LibreOffice, pdf-lib, PDFKit, ReportLab. */
const file = (name: string) => new Uint8Array(readFileSync(`src/testing/pdf/${name}.pdf`));
const rows = (bytes: Uint8Array) =>
  readings(readPdf(bytes).sheets)[0]
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim());

describe('PDF різних виробників', () => {
  test("pdf-lib: об'єкти в стиснених потоках, кирилиця, дві колонки", () => {
    const text = rows(file('pdflib-flix'));
    expect(text).toContain('Вівторок, 5 січня 2027');
    expect(text).toContain('18:30 Київ, Центральний автовокзал Олена Коваленко 12A');
    expect(text).toContain('08:15 Краків МДА');
  });

  test('PDFKit: поля квитка Укрзалізниці в одному рядку', () => {
    const text = rows(file('pdfkit-uz'));
    expect(text).toContain('Відправлення КИЇВ-ПАСАЖИРСЬКИЙ Дата/час відпр. 05.01.2027 06:25');
    expect(text).toContain("Прізвище, Ім'я КОВАЛЕНКО ОЛЕНА");
  });

  test('LibreOffice: таблиця з документа Word', () => {
    const text = rows(file('office'));
    expect(text).toContain('Звідки Київ, автовокзал Відправлення 05.01.2027 12:00');
    expect(text).toContain('Дата продажу: 20.12.2026 18:40');
  });

  test('ReportLab: стандартний шрифт без власних ширин', () => {
    const text = rows(file('reportlab-booking'));
    expect(text).toContain('CONFIRMATION NUMBER: 1234.567.890');
    expect(text).toContain('Address: Via Esempio 12 JANUARY JANUARY');
  });

  test('Chromium: колонками число стає поруч зі своїм місяцем', () => {
    const [, blocks] = readings(readPdf(file('chrome-booking')).sheets);
    expect(blocks).toMatch(/CHECK-IN\s+5\s+JANUARY\s+Tuesday\s+from 15:00/);
    expect(blocks).toMatch(/CHECK-OUT\s+12\s+JANUARY\s+Tuesday\s+until 11:00/);
  });
});

describe('коли тексту немає', () => {
  test('захищений паролем', () => expect(readPdf(file('locked-user'))).toEqual({ state: 'locked', sheets: [] }));
  test('лише картинка', () => expect(readPdf(file('picture')).state).toBe('picture'));
  test('не PDF або обрізаний', () => {
    expect(readPdf(new Uint8Array()).state).toBe('broken');
    expect(readPdf(latin('<html>Sign in to download your ticket</html>')).state).toBe('broken');
    const cut = file('pdflib-flix').slice(0, 5000);
    expect(() => readPdf(cut)).not.toThrow();
  });
});

// ── Власний маленький PDF: перевіряємо те, чого немає у файлах вище ────────

const latin = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));
const pack = (data: Uint8Array) => Array.from(zlibSync(data), (b) => String.fromCharCode(b)).join('');
/** Складає файл з об'єктів: значення словом або потік. Таблицю xref навмисно не пишемо: читаємо й без неї. */
type Piece = string | { dict?: string; body: string; flate?: boolean };
function pdf(objects: Record<number, Piece>): Uint8Array {
  let out = '%PDF-1.4\n';
  for (const [id, value] of Object.entries(objects)) {
    if (typeof value === 'string') out += `${id} 0 obj\n${value}\nendobj\n`;
    else {
      const body = value.flate ? pack(latin(value.body)) : value.body;
      out += `${id} 0 obj\n<< ${value.dict ?? ''} /Length ${body.length}${value.flate ? ' /Filter /FlateDecode' : ''} >>\nstream\n${body}\nendstream\nendobj\n`;
    }
  }
  return latin(`${out}trailer << /Root 1 0 R >>\n%%EOF`);
}
const page = (content: string, { extra = '', resources = '/Font << /F 5 0 R >>' } = {}) => ({
  1: '<< /Type /Catalog /Pages 2 0 R >>',
  2: `<< /Type /Pages /Kids [3 0 R] /Count 1 /MediaBox [0 0 600 800] /Resources << ${resources} >> ${extra} >>`,
  3: '<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>',
  4: { body: content, flate: true },
  5: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
});

describe('оператори тексту', () => {
  test('проміжки в TJ: маленькі всередині слова, великі це пробіл', () =>
    expect(rows(pdf(page('BT /F 10 Tf 50 700 Td [(Kra) 20 (k\\363w) -300 (M) 15 (DA)] TJ ET')))).toEqual(['Kraków MDA']));

  test('рядки T*, апостроф і TL; екрановані дужки й переноси', () =>
    expect(rows(pdf(page("BT /F 10 Tf 12 TL 50 700 Td (one \\(1\\)) Tj T* (two\\\n2) Tj (three) ' ET")))).toEqual([
      'one (1)',
      'two2',
      'three',
    ]));

  test('порядок рядків за місцем на сторінці, а не у файлі', () =>
    expect(
      rows(pdf(page('BT /F 10 Tf 1 0 0 1 50 600 Tm (bottom) Tj 1 0 0 1 50 700 Tm (top) Tj 1 0 0 1 200 700 Tm (right) Tj ET'))),
    ).toEqual(['top right', 'bottom']));

  test('форма всередині сторінки зі своєю матрицею, вкладена картинка не заважає', () => {
    const file = {
      ...page('q 1 0 0 1 0 100 cm /X Do Q BI /W 1 /H 1 /BPC 8 /CS /G ID \\377(x EI BT /F 10 Tf 50 700 Td (page) Tj ET', {
        resources: '/Font << /F 5 0 R >> /XObject << /X 6 0 R >>',
      }),
      6: { dict: '/Type /XObject /Subtype /Form /BBox [0 0 600 800] /Matrix [1 0 0 1 10 0]', body: 'BT /F 10 Tf 50 650 Td (form) Tj ET' },
    };
    expect(rows(pdf(file))).toEqual(['form', 'page']);
  });

  test('сторінка на боці й перевернутий талон читаються прямо', () => {
    expect(rows(pdf(page('BT /F 10 Tf 0 1 -1 0 300 100 Tm (KRK) Tj 0 1 -1 0 300 200 Tm (DUB) Tj ET', { extra: '/Rotate 90' })))).toEqual([
      'KRK DUB',
    ]);
    const upside = pdf(
      page('BT /F 10 Tf 50 700 Td (front) Tj ET BT /F 10 Tf -1 0 0 -1 300 100 Tm (Gate) Tj -1 0 0 -1 250 100 Tm (12) Tj ET'),
    );
    expect(rows(upside).filter(Boolean)).toEqual(['front', 'Gate 12']);
  });

  test('ActualText: знак без таблиці каже, що він насправді', () =>
    expect(rows(pdf(page('BT /F 10 Tf 50 700 Td (18) Tj /Span << /ActualText <FEFF003A> >> BDC (\\001) Tj EMC (30) Tj ET')))).toEqual([
      '18:30',
    ]));

  test('жирний, намальований двічі зі зсувом, не подвоює слова', () =>
    expect(rows(pdf(page('BT /F 10 Tf 1 0 0 1 50 700 Tm (KRK) Tj 1 0 0 1 50.3 700 Tm (KRK) Tj ET')))).toEqual(['KRK']));
});

describe('шрифти', () => {
  const font = (dict: string, content: string, cmap = '') => rows(pdf({ ...page(content), 5: dict, 6: { body: cmap, flate: true } }));

  test('назви літер: латиниця зі значками, кирилиця, uniXXXX', () =>
    expect(
      font(
        '<< /Type /Font /Subtype /Type1 /FirstChar 65 /Widths [600 600 600 600 600 600 600] /Encoding << /Differences [65 /Lslash /odieresis /afii10027 /uni0456 /zero /hyphen /ccaron] >> >>',
        'BT /F 10 Tf 50 700 Td (ABCDEFG) Tj ET',
      ),
    ).toEqual(['ŁöЙі0-č']));

  test('ToUnicode: окремі знаки, проміжки, лігатура з двох літер', () =>
    expect(
      font(
        '<< /Type /Font /Subtype /Type0 /Encoding /Identity-H /ToUnicode 6 0 R /DescendantFonts [<< /DW 600 /W [1 [500 500] 3 5 700] >>] >>',
        'BT /F 10 Tf 50 700 Td <000100020003000400050010> Tj ET',
        '1 begincodespacerange <0000> <FFFF> endcodespacerange 2 beginbfchar <0001> <041A> <0010> <00660069> endbfchar 2 beginbfrange <0002> <0003> <0438> <0004> <0005> [<0457> <0432>] endbfrange',
      ),
    ).toEqual(['Кийївfi']));
});

test("оновлений файл: діє остання версія об'єкта", () => {
  const first = pdf(page('BT /F 10 Tf 50 700 Td (old) Tj ET'));
  const next = latin('\n4 0 obj\n<< /Length 42 >>\nstream\nBT /F 10 Tf 50 700 Td (05.01.2027) Tj ET   \nendstream\nendobj\n');
  expect(rows(Uint8Array.from([...first, ...next]))).toEqual(['05.01.2027']);
});

test("бомба зі стиснених нулів не з'їдає пам'ять", () => {
  const bomb = pack(new Uint8Array(100_000_000).fill(32));
  const file = pdf({ ...page(''), 4: { dict: '/Filter /FlateDecode', body: bomb } });
  const began = performance.now();
  expect(readPdf(file).sheets).toEqual([]);
  expect(performance.now() - began).toBeLessThan(6000);
});
