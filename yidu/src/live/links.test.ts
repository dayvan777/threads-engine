import * as fc from 'fast-check';
import {
  type FamilyLink,
  fetchLink,
  fromBase64url,
  linkCode,
  newLink,
  open,
  parseCode,
  publish,
  seal,
  toBase64url,
  withdraw,
} from './links';
import { rpc, ServerError } from './server';

jest.mock('./server', () => ({ ...jest.requireActual('./server'), rpc: jest.fn() }));
jest.mock('expo-crypto', () => require('@/testing/crypto').module);

const ask = jest.mocked(rpc);
beforeEach(() => ask.mockReset());

const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const KEY = bytes(32);
const payload = { name: 'Леся', used: 39, trips: [{ country: 'PL', start: '2026-12-01', end: null }] };

describe('base64url', () => {
  /** Для звірки: те саме вбудованими btoa й atob, яких у телефоні може не бути. */
  const write = (data: Uint8Array) =>
    btoa(String.fromCharCode(...data))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  const rewrite = (text: string) => {
    try {
      return write(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
    } catch {
      return null;
    }
  };

  it('пише так само, як вбудований, і читає назад', async () => {
    await fc.assert(
      fc.property(fc.uint8Array({ maxLength: 100 }), (data) => {
        const text = toBase64url(data);
        expect(text).toBe(write(data));
        expect(Array.from(fromBase64url(text)!)).toEqual(Array.from(data));
      }),
    );
  });

  it('читає рівно те, що й сам би записав: в одних даних лише один запис', async () => {
    const almost = fc.string({ unit: fc.constantFrom(...'AQgwBCz019-_=+/ '), maxLength: 12 });
    await fc.assert(
      fc.property(fc.oneof(almost, fc.string()), (text) => {
        const data = fromBase64url(text);
        expect(data && toBase64url(data)).toBe(rewrite(text) === text ? text : null);
      }),
      { numRuns: 1000 },
    );
  });

  it.each(['A', 'AB', 'AAAAA', 'AA==', 'A+/A', 'AA AA', 'AAAА', 'AAAA\n'])('%p: не base64url', (text) =>
    expect(fromBase64url(text)).toBeNull(),
  );
});

describe('замок', () => {
  it('відчиняється тим самим ключем і дає те саме', async () => {
    await fc.assert(
      fc.asyncProperty(fc.jsonValue(), fc.uint8Array({ minLength: 32, maxLength: 32 }), async (value, key) => {
        const body = await seal(value, key);
        expect(body).toMatch(/^[\w-]+$/);
        expect(await open(body, key)).toEqual(JSON.parse(JSON.stringify(value)));
      }),
    );
  });

  it('однаковий вміст щоразу виглядає інакше, тож сервер не бачить, чи щось змінилось', async () => {
    expect(new Set(await Promise.all(Array.from({ length: 50 }, () => seal(payload, KEY)))).size).toBe(50);
  });

  it('читається лише ключем: самого вмісту в рядку немає', async () => {
    const body = await seal(payload, KEY);
    const raw = String.fromCharCode(...fromBase64url(body)!);
    for (const word of ['Леся', 'trips', '2026']) expect(raw).not.toContain(String.fromCharCode(...new TextEncoder().encode(word)));
    expect(await open(body, bytes(32))).toBeNull();
  });

  it('зайвого лише 28 байтів: випадковий початок і печатка', async () => {
    const plain = new TextEncoder().encode(JSON.stringify(payload)).length;
    expect(fromBase64url(await seal(payload, KEY))!.length).toBe(plain + 28);
  });

  it('змінений бодай в одному знаку не відчиняється', async () => {
    const body = await seal(payload, KEY);
    await fc.assert(
      fc.asyncProperty(fc.nat(body.length - 1), fc.constantFrom(...'ABCxyz0189-_'), async (i, char) => {
        fc.pre(body[i] !== char);
        expect(await open(body.slice(0, i) + char + body.slice(i + 1), KEY)).toBeNull();
      }),
    );
  });

  it('обрізаний, порожній чи випадковий: нічого, а не помилка', async () => {
    const body = await seal(payload, KEY);
    for (let n = 0; n < body.length; n += 7) expect(await open(body.slice(0, n), KEY)).toBeNull();
    await fc.assert(fc.asyncProperty(fc.string(), async (text) => expect(await open(text, KEY)).toBeNull()));
    expect(await open(body, bytes(16))).toBeNull();
    expect(await open(body, bytes(5))).toBeNull();
  });

  it('формат загальний, а не наш: таке посилання прочитає будь-яка наступна версія', async () => {
    const key = fromBase64url('AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8')!;
    expect(await open(SAMPLE, key)).toEqual({ v: 1, name: 'Леся' });
  });
});

describe('нове посилання', () => {
  it('три окремі випадкові рядки такої довжини, якої чекає сервер', () => {
    const { id, owner, key } = newLink();
    expect([id, owner, key].map((x) => fromBase64url(x)!.length)).toEqual([16, 16, 32]);
    const many = Array.from({ length: 200 }, newLink).flatMap((l) => [l.id, l.owner, l.key]);
    expect(new Set(many).size).toBe(600);
  });
});

describe('код для рідних', () => {
  const link = newLink();
  const code = `${link.id}.${link.key}`;
  const known = { id: link.id, key: link.key };

  it('містить id і ключ, а секрету власника в ньому немає', () => {
    expect(linkCode(link)).toBe(code);
    expect(linkCode(link)).not.toContain(link.owner);
    expect(parseCode(linkCode(link))).toEqual(known);
  });

  it.each([
    ['сам код', code],
    ['із пробілами й рядками довкола', `\n  ${code}\t\r\n`],
    ['посилання, код після #', `https://example.com/family#${code}`],
    ['посилання, код у ?f=', `https://example.com/family?f=${code}`],
    ['?f= серед інших параметрів', `https://example.com/?lang=uk&f=${code}&utm=x`],
    ['?f= і якір після нього', `https://example.com/?f=${code}#top`],
    ['код після #, а ?f= про інше', `https://example.com/?f=1#${code}`],
    ['посилання застосунку', `yidu://family?f=${code}`],
    ['посилання теж із пробілами', `  yidu:///family#${code} \n`],
  ])('%s', (_, text) => expect(parseCode(text)).toEqual(known));

  it.each([
    ['порожньо', ''],
    ['лише id', link.id],
    ['ключ без id', `.${link.key}`],
    ['коротший ключ', code.slice(0, -1)],
    ['довший ключ', `${code}A`],
    ['інший роздільник', code.replace('.', ':')],
    ['три частини', `${code}.${link.owner}`],
    ['пробіл усередині', code.replace('.', '. ')],
    ['слова довкола', `Ось мій код: ${code}`],
    ['посилання серед слів', `Дивись https://example.com/#${code}`],
    ['посилання без коду', 'https://example.com/family'],
    ['код у шляху', `https://example.com/${code}`],
    ['код в іншому параметрі', `https://example.com/?ref=${code}`],
    ['не повне посилання', `example.com/#${code}`],
    ['решітка без посилання', `code: #${code}`],
    ['пробіл у посиланні', `https://example.com/моя родина#${code}`],
    ['за кодом іще щось', `https://example.com/#${code}#top`],
    ['кирилиця замість латиниці', `${'А'.repeat(22)}.${link.key}`],
    // 16 байтів це 22 знаки, і останній із них не може бути будь-яким.
    ['такого id не буває', `${'A'.repeat(21)}B.${link.key}`],
  ])('%s: не код', (_, text) => expect(parseCode(text)).toBeNull());

  it('з випадкового тексту коду не вигадує', async () => {
    await fc.assert(fc.property(fc.string(), (text) => expect(parseCode(text)).toBeNull()));
  });
});

describe('обмін із сервером', () => {
  const link: FamilyLink = newLink();
  const sent = () => ask.mock.calls.map(([name, args]) => ({ name, args }));

  it('публікує лише зашифроване: ключа сервер не отримує', async () => {
    ask.mockResolvedValue('ok');
    expect(await publish(link, payload, 180)).toBe('ok');
    const [{ name, args }] = sent();
    expect(name).toBe('put_link');
    expect(args).toEqual({ id: link.id, owner: link.owner, body: expect.any(String), days: 180 });
    expect(JSON.stringify(args)).not.toContain(link.key);
    expect(await open(args.body as string, fromBase64url(link.key)!)).toEqual(payload);
  });

  it.each(['ok', 'denied', 'invalid', 'limited'])('відповідь сервера «%s» передає як є', async (said) => {
    ask.mockResolvedValue(said);
    expect(await publish(link, payload, 180)).toBe(said);
  });

  it('незрозуміла відповідь або немає мережі: «down»', async () => {
    ask.mockResolvedValue({ message: 'ok' });
    expect(await publish(link, payload, 180)).toBe('down');
    ask.mockRejectedValue(new ServerError('500'));
    expect(await publish(link, payload, 180)).toBe('down');
    expect(await withdraw(link)).toBe('down');
    expect(await fetchLink(link.id, link.key)).toBe('down');
  });

  it('рідні читають те, що опубліковано, і бачать, коли', async () => {
    const body = await seal(payload, fromBase64url(link.key)!);
    ask.mockResolvedValue([{ body, updated_at: '2026-12-25T12:30:05+00:00' }]);
    expect(await fetchLink(link.id, link.key)).toEqual({ payload, updatedAt: Date.UTC(2026, 11, 25, 12, 30, 5) });
    // Ключ лишається в телефоні.
    expect(sent()).toEqual([{ name: 'get_link', args: { id: link.id } }]);
  });

  it('посилання забрали або строк минув', async () => {
    ask.mockResolvedValue([]);
    expect(await fetchLink(link.id, link.key)).toBe('gone');
  });

  it.each([
    ['ключ не від цього посилання', () => newLink().key, () => seal(payload, KEY), '2026-12-25T12:30:00+00:00'],
    ['ключ не ключ', () => 'abc', () => seal(payload, KEY), '2026-12-25T12:30:00+00:00'],
    ['вмісту немає', () => link.key, () => null, '2026-12-25T12:30:00+00:00'],
    ['невідомо, від коли', () => link.key, () => seal(payload, fromBase64url(link.key)!), null],
  ])('%s: «broken»', async (_, key, body, updated_at) => {
    ask.mockResolvedValue([{ body: await body(), updated_at }]);
    expect(await fetchLink(link.id, key())).toBe('broken');
  });

  it('відповідь не список: сервер відповів не тим', async () => {
    ask.mockResolvedValue({ message: 'ok' });
    expect(await fetchLink(link.id, link.key)).toBe('down');
  });

  it('забирає доступ своїм секретом; якщо посилання вже немає, то й добре', async () => {
    ask.mockResolvedValue('ok');
    expect(await withdraw(link)).toBe('ok');
    expect(sent()).toEqual([{ name: 'drop_link', args: { id: link.id, owner: link.owner } }]);
    ask.mockResolvedValue('denied');
    expect(await withdraw(link)).toBe('ok');
  });
});

/** Зашифровано двома іншими бібліотеками (OpenSSL і cryptography), однаково: ключ 00…1f, випадковий початок 40…4b. */
const SAMPLE = 'QEFCQ0RFRkdISUpLmZvYARwNqyGjpXpTuV4xi-IW54025IABCl8pt416MbO20BdE-h_KIb0';
