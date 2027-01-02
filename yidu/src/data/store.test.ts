import { type PlanId, PLANS, SKU } from '@/domain/shop';
import { CROSSINGS } from './crossings';
import { STYLES } from './embroidery';

const fs = require('fs');
const path = require('path');
/** Jest запускають із теки застосунку. */
const root = path.resolve('.');
const listing = require('../../store/listing.cjs');
const frames: { id: string; title: string[]; wide: string[] }[] = require('../../store/shots/frames.cjs');

type Page = { title: string; subtitle: string; promoText: string; description: string; keywords: string[]; releaseNotes: string };
type Listing = { info: Record<'uk' | 'en-US' | 'en-GB', Page>; notes: string };

const facts = { site: 'https://yidu.test', crossings: CROSSINGS.length, styles: STYLES.length };
const build = (server: boolean): Listing => listing({ ...facts, server });
const { info, notes } = build(true);
const pages = Object.entries(info);
const words = (text: string): string[] => text.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];

/** Увесь код застосунку одним рядком: щоб знайти в ньому назву кнопки чи розділу. */
const code = (() => {
  const files: string[] = fs.readdirSync(path.join(root, 'src'), { recursive: true });
  return files
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
    .map((f) => fs.readFileSync(path.join(root, 'src', f), 'utf8'))
    .join('\n')
    .replaceAll(' ', ' ');
})();

describe.each(pages)('сторінка в App Store, %s', (lang, page) => {
  it('вкладається в межі Apple', () => {
    expect(page.title.length).toBeLessThanOrEqual(30);
    expect(page.subtitle.length).toBeLessThanOrEqual(30);
    expect(page.promoText.length).toBeLessThanOrEqual(170);
    expect(page.description.length).toBeLessThanOrEqual(4000);
    expect(page.keywords.join(',').length).toBeLessThanOrEqual(100);
  });

  it('ключові слова не повторюють ні назви, ні одне одного: за повтор Apple нічого не дає', () => {
    const shown = new Set(words(`${page.title} ${page.subtitle}`));
    expect(page.keywords.filter((k) => shown.has(k) || /\s|,/.test(k))).toEqual([]);
    expect(new Set(page.keywords).size).toBe(page.keywords.length);
  });

  it('розділи опису відділяє порожній рядок: App Store показує його суцільним текстом', () => {
    for (const without of [true, false]) {
      const { description } = build(without).info[lang as keyof Listing['info']];
      const heads = description.split('\n').filter((l) => /^[\p{Lu}\d /,?!’'-]+$/u.test(l));
      expect(heads.length).toBeGreaterThanOrEqual(6);
      for (const head of heads) expect(description).toContain(`\n\n${head}\n`);
      expect(description).not.toMatch(/\n{3}|false|undefined/);
    }
  });

  it('каже все, чого Apple вимагає про підписку', () => {
    expect(page.description).toContain('https://www.apple.com/legal/internet-services/itunes/dev/stdeula/');
    expect(page.description).toContain('https://yidu.test/privacy');
    expect(page.description).toMatch(/поновлюється сама|renews automatically/);
  });

  it('не хвалиться і не обіцяє за прикордонника', () => {
    expect(`${page.title} ${page.subtitle} ${page.promoText} ${page.description}`).not.toMatch(
      /найкращ|№ ?1|гаранту|\bbest\b|guarantee|#1/i,
    );
    expect(page.description).toMatch(/прикордонник|border guard/);
  });
});

/** Слово в описі і файл, без якого воно було б неправдою. */
const PROMISES: [RegExp, string][] = [
  [/90\/180/, 'src/domain/schengen.ts'],
  [/Google (Карт|Maps)/, 'src/app/timeline.tsx'],
  [/квит(о?к|ків)|ticket/i, 'src/app/ticket.tsx'],
  [/фото|photos/i, 'src/app/photos.tsx'],
  [/віджет|widget/i, 'src/widgets/days.tsx'],
  [/заблокованому екрані|lock screen/i, 'src/widgets/queue.tsx'],
  [/код|code/i, 'src/app/kin.tsx'],
  [/сторіс|stories/i, 'src/app/share.tsx'],
  [/рік у дорозі|year/i, 'src/app/year.tsx'],
  [/EES/, 'src/data/guide.ts'],
  [/сам.* кордон|кордон сам|by itself/i, 'src/lib/fences.ts'],
];

it('кожне обіцяне вміння справді є в застосунку', () => {
  const text = pages.map(([, p]) => `${p.description} ${p.promoText}`).join('\n') + frames.map((f) => f.title.join(' ')).join('\n');
  const broken = PROMISES.filter(([promise, file]) => promise.test(text) && !fs.existsSync(path.join(root, file)));
  expect(broken).toEqual([]);
});

it('без сервера не обіцяє, скільки чекали інші', () => {
  const alone = Object.values(build(false).info).map((p) => p.description);
  for (const text of alone) expect(text).not.toMatch(/чекали інші|others waited/);
  for (const text of pages.map(([, p]) => p.description)) expect(text).toMatch(/чекали інші|others waited/);
});

it('примітки для перевірки називають лише ті кнопки й розділи, які справді є', () => {
  const names = [...notes.matchAll(/«([^»]+)»/g)].map((m) => m[1]);
  expect(names.length).toBeGreaterThan(8);
  expect(names.filter((n) => !code.includes(n))).toEqual([]);
  expect(notes.length).toBeLessThanOrEqual(4000);
});

/** Розмір JPEG записано в його заголовку. */
function jpegSize(file: string): [number, number] {
  const b = fs.readFileSync(file);
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2))
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  throw new Error(file);
}

it.each([
  ['iphone', 1320, 2868],
  ['ipad', 2064, 2752],
])('знімки %s: від трьох до десяти, усі потрібного розміру й у порядку кадрів', (device, width, height) => {
  const dir = path.join(root, 'store/shots', device);
  const files: string[] = fs.readdirSync(dir).sort();
  expect(files).toEqual(frames.map((f, i) => `${String(i + 1).padStart(2, '0')}-${f.id}.jpg`));
  expect(files.length).toBeGreaterThanOrEqual(3);
  expect(files.length).toBeLessThanOrEqual(10);
  for (const file of files) expect([file, ...jpegSize(path.join(dir, file))]).toEqual([file, width, height]);
});

describe('товари «Їду Плюс»', () => {
  const { group, products } = require('../../store/products.cjs') as {
    group: string;
    products: { plan: PlanId; id: string; kind: string; usd: number; name: string; about: string; family: boolean; trial?: string }[];
  };

  it('ті самі, що продає застосунок', () => {
    expect(products.map((p) => [p.plan, p.id])).toEqual(PLANS.map((plan) => [plan, SKU[plan]]));
  });

  it('вкладаються в межі App Store Connect: назва 30 знаків, опис 45', () => {
    expect(group.length).toBeLessThanOrEqual(30);
    for (const { name, about } of products) {
      expect(name.length).toBeLessThanOrEqual(30);
      expect(about.length).toBeLessThanOrEqual(45);
    }
  });

  it('рік вигідніший за дванадцять місяців, а «назавжди» дорожче за рік', () => {
    const usd = Object.fromEntries(products.map((p) => [p.plan, p.usd]));
    expect(usd.year).toBeLessThan(usd.month * 12);
    expect(usd.life).toBeGreaterThan(usd.year);
  });

  it('умови користування розповідають про те саме: сім’я, скасування, безкоштовний час', () => {
    expect(products.every((p) => p.family)).toBe(true);
    expect(products.filter((p) => p.trial).map((p) => p.plan)).toEqual(['year']);
  });
});
