import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { database } from './db.mjs';

const PLACE = 'krakivets-korczowa';
const OTHERS = [
  'yahodyn-dorohusk',
  'ustyluh-zosin',
  'uhryniv-dolhobyczow',
  'rava-ruska-hrebenne',
  'hrushiv-budomierz',
  'shehyni-medyka',
  'nyzhankovychi-malhowice',
  'smilnytsia-kroscienko',
];

let db;
before(async () => (db = await database()));
after(() => db.close());
beforeEach(() => db.owner('delete from public.reports'));

/** Випадковий id, який застосунок вигадав для телефона. */
const phone = (n) => `phone-${String(n).padStart(16, '0')}`;
const report = (who, minutes, extra = {}) =>
  db.ask('report_queue', { device: phone(who), crossing: PLACE, mode: 'bus', direction: 'out', minutes, ...extra });
const queues = (mode = 'bus', direction = 'out') => db.rows('queues_now', { mode, direction });
/** Лише те, що бачить людина: хвилини й скільки телефонів за ними. */
const shown = async () => (await queues()).map(({ minutes, people }) => ({ minutes, people }));
const stored = async (where = 'true') => Number((await db.owner(`select count(*) as n from public.reports where ${where}`))[0].n);

/** Минув час: усі звіти стали давнішими. */
const later = (interval) => db.owner('update public.reports set at = at - $1::interval', [interval]);
/** Звіт, зроблений `ago` хвилин тому. Час ставить лише сервер, тому кладемо повз report_queue. */
const past = (who, minutes, ago, { crossing = PLACE, day = 0 } = {}) =>
  db.owner(
    `insert into public.reports (device, crossing, mode, direction, minutes, at)
     values (public.device_hash($1, (now() at time zone 'utc')::date - $2::int), $3, 'bus', 'out', $4, now() - $5 * interval '1 minute')`,
    [phone(who), day, crossing, minutes, ago],
  );

describe('звіт про чергу', () => {
  it('його бачать усі, хто їде тим самим способом у той самий бік', async () => {
    assert.equal(await report(1, 95), 'ok');
    const [row, ...rest] = await queues();
    assert.deepEqual(rest, []);
    assert.deepEqual({ ...row, latest: null }, { crossing: PLACE, minutes: 95, people: 1, latest: null });
    assert.ok(Math.abs(Date.now() - row.latest.getTime()) < 2 * 60_000);
    assert.deepEqual(await queues('car', 'out'), []);
    assert.deepEqual(await queues('bus', 'in'), []);
  });

  for (const [what, extra] of [
    ['невідомий транспорт', { mode: 'train' }],
    ['невідомий бік', { direction: 'back' }],
    ['невідомий пункт', { crossing: 'nowhere' }],
    ["від'ємні хвилини", { minutes: -1 }],
    ['більше доби', { minutes: 1441 }],
    ['закороткий id телефона', { device: 'phone' }],
    ['задовгий id телефона', { device: 'a'.repeat(65) }],
    ['сторонні знаки в id телефона', { device: `${'a'.repeat(30)}'; --` }],
    ['немає id телефона', { device: null }],
    ['немає пункту', { crossing: null }],
    ['немає транспорту', { mode: null }],
    ['немає боку', { direction: null }],
    ['немає хвилин', { minutes: null }],
  ])
    it(`${what}: відповідь «invalid», а не помилка, і нічого не записано`, async () => {
      assert.equal(await report(1, 60, extra), 'invalid');
      assert.equal(await stored(), 0);
    });

  it('черги може не бути зовсім, а може бути й на добу', async () => {
    assert.equal(await report(1, 0), 'ok');
    assert.equal(await report(2, 1440, { crossing: 'shehyni-medyka' }), 'ok');
    assert.deepEqual(
      (await queues()).map((r) => r.minutes).sort((a, b) => a - b),
      [0, 1440],
    );
  });

  it('за пів години людина лише уточнює, потім повідомляє знову', async () => {
    await report(1, 60);
    await later('29 minutes');
    assert.equal(await report(1, 80), 'ok');
    assert.equal(await stored(), 1);
    assert.deepEqual(await shown(), [{ minutes: 80, people: 1 }]);
    await later('31 minutes');
    assert.equal(await report(1, 100), 'ok');
    assert.equal(await stored(), 2);
    assert.deepEqual(await shown(), [{ minutes: 100, people: 1 }]);
  });

  it('уточнення про один пункт не чіпає інших пунктів, транспорту й боку', async () => {
    await report(1, 60);
    await report(1, 70, { crossing: 'shehyni-medyka' });
    await report(1, 80, { mode: 'car' });
    await report(1, 90, { direction: 'in' });
    assert.equal(await stored(), 4);
  });
});

describe('ліміт: вісім звітів на добу', () => {
  it("дев'ятий не приймає, інших людей це не стосується", async () => {
    for (const crossing of OTHERS) assert.equal(await report(1, 60, { crossing }), 'ok');
    assert.equal(await report(1, 60), 'limited');
    assert.equal(await stored(), 8);
    assert.equal(await report(2, 60), 'ok');
  });

  it('виправити щойно надісланий можна й тоді', async () => {
    for (const crossing of OTHERS) await report(1, 60, { crossing });
    assert.equal(await report(1, 75, { crossing: OTHERS[7] }), 'ok');
    assert.equal(await stored(), 8);
  });

  it('за добу лічильник починається знову', async () => {
    for (const crossing of OTHERS) await report(1, 60, { crossing });
    await later('23 hours 59 minutes');
    assert.equal(await report(1, 60), 'limited');
    await later('1 minute');
    assert.equal(await report(1, 60), 'ok');
  });

  it('опівночі не обнуляється: вчорашні звіти теж рахуються', async () => {
    for (const crossing of OTHERS.slice(0, 5)) await past(1, 60, 50, { crossing, day: 1 });
    for (const crossing of OTHERS.slice(5)) assert.equal(await report(1, 60, { crossing }), 'ok');
    assert.equal(await report(1, 60), 'limited');
  });
});

describe('скільки стояти зараз', () => {
  it('звіт живе три години', async () => {
    await past(1, 60, 179);
    assert.deepEqual(await shown(), [{ minutes: 60, people: 1 }]);
    await later('2 minutes');
    assert.deepEqual(await shown(), []);
  });

  it('свіжий звіт важить більше за давній', async () => {
    await past(1, 180, 150);
    await past(2, 40, 1);
    assert.deepEqual(await shown(), [{ minutes: 40, people: 2 }]);
  });

  it('двоє свіжих переважують двох давніших', async () => {
    await past(1, 200, 170);
    await past(2, 210, 160);
    await past(3, 100, 2);
    await past(4, 110, 1);
    assert.deepEqual(await shown(), [{ minutes: 110, people: 4 }]);
  });

  it('два однаково свіжі: посередині', async () => {
    await past(1, 60, 10);
    await past(2, 91, 0);
    await db.owner('update public.reports set at = now()');
    assert.deepEqual(await shown(), [{ minutes: 76, people: 2 }]);
  });

  it('час показує від тих, хто врахований', async () => {
    await past(1, 60, 50);
    await past(2, 70, 40);
    await past(3, 700, 1);
    const [{ latest }] = await queues();
    const ago = (Date.now() - latest.getTime()) / 60_000;
    assert.ok(ago > 39 && ago < 42, `минуло ${ago} хв`);
  });
});

describe('хибні числа', () => {
  it('утрьох видно, хто помилився, і його число не рахується', async () => {
    await past(1, 60, 3);
    await past(2, 70, 2);
    await past(3, 600, 1);
    assert.deepEqual(await shown(), [{ minutes: 70, people: 2 }]);
  });

  it('нуль серед довгих черг теж помилка', async () => {
    await past(1, 160, 3);
    await past(2, 170, 2);
    await past(3, 0, 1);
    assert.deepEqual(await shown(), [{ minutes: 170, people: 2 }]);
  });

  it('утричі більше, але різниця до години: буває', async () => {
    await past(1, 5, 3);
    await past(2, 10, 2);
    await past(3, 50, 1);
    assert.deepEqual(await shown(), [{ minutes: 10, people: 3 }]);
  });

  it('різниця понад годину, але не втричі: теж буває', async () => {
    await past(1, 100, 3);
    await past(2, 150, 2);
    await past(3, 290, 1);
    assert.deepEqual(await shown(), [{ minutes: 150, people: 3 }]);
  });

  it('удвох невідомо, хто помилився: лишаються обидва, показано свіжіший', async () => {
    await past(1, 300, 20);
    await past(2, 10, 1);
    assert.deepEqual(await shown(), [{ minutes: 10, people: 2 }]);
  });
});

describe('одна людина не може прикинутись юрбою', () => {
  it('скільки звітів вона не надішле, голос у неї один', async () => {
    for (let i = 0; i < 5; i++) {
      assert.equal(await report(1, 5), 'ok');
      await later('31 minutes');
    }
    assert.equal(await stored(), 5);
    assert.deepEqual(await shown(), [{ minutes: 5, people: 1 }]);
    await report(2, 120);
    await report(3, 130);
    assert.equal(await report(1, 5), 'ok');
    assert.deepEqual(await shown(), [{ minutes: 130, people: 2 }]);
  });

  it('щойно надісланий хибний звіт не переважить двох майже тригодинних', async () => {
    await past(1, 120, 178);
    await past(2, 130, 177);
    await report(3, 5);
    assert.deepEqual(await shown(), [{ minutes: 130, people: 2 }]);
  });

  it('опівночі хеш телефона змінюється, а голос лишається один', async () => {
    await past(1, 200, 40, { day: 1 });
    await report(1, 60);
    assert.deepEqual(await shown(), [{ minutes: 60, people: 1 }]);
  });

  it('уточнити можна й звіт, зроблений до опівночі', async () => {
    await past(1, 200, 10, { day: 1 });
    await report(1, 60);
    assert.equal(await stored(), 1);
    assert.deepEqual(await shown(), [{ minutes: 60, people: 1 }]);
  });
});

describe('що лишається на сервері', () => {
  it('id телефона не зберігає, лише хеш, і щодня інший', async () => {
    await report(1, 60);
    const [row] = await db.owner('select r::text as whole, encode(r.device, $1) as hash from public.reports r', ['hex']);
    assert.ok(!row.whole.includes(phone(1)) && !row.whole.includes(Buffer.from(phone(1)).toString('hex')));
    const hash = async (day) =>
      (
        await db.owner(`select encode(public.device_hash($1, (now() at time zone 'utc')::date + $2::int), 'hex') as hash`, [phone(1), day])
      )[0].hash;
    assert.equal(row.hash, await hash(0));
    assert.notEqual(await hash(0), await hash(-1));
  });

  it('сьогоднішній звіт не лишає на вчорашніх позначки, за якою впізнали б телефон', async () => {
    await past(1, 40, 20 * 60, { day: 1 });
    await past(1, 60, 100, { day: 1, crossing: OTHERS[0] });
    await past(1, 50, 90, { day: 1 });
    await report(1, 45);
    const under = (day) =>
      db.owner(
        `select minutes, counts from public.reports where device = public.device_hash($1, (now() at time zone 'utc')::date - $2::int) order by at`,
        [phone(1), day],
      );
    assert.deepEqual(await under(1), [
      { minutes: 40, counts: true },
      { minutes: 60, counts: true },
    ]);
    // Цей ще мав голос. Щоб не рахувати людину двічі, він перейшов під сьогоднішній хеш, до нового звіту.
    assert.deepEqual(await under(0), [
      { minutes: 50, counts: false },
      { minutes: 45, counts: true },
    ]);
  });

  it('звіти, старші за дві доби, зникають, щойно хтось надішле новий', async () => {
    await past(1, 60, 49 * 60, { day: 2 });
    await past(2, 60, 47 * 60, { day: 2 });
    await report(3, 60);
    assert.equal(await stored(), 2);
    assert.equal(await stored(`at < now() - interval '48 hours'`), 0);
  });

  it('вигаданими телефонами базу не заповнити: на кожен пункт лише тисяча найновіших', async () => {
    await db.owner(
      `insert into public.reports (device, crossing, mode, direction, minutes, at)
       select public.device_hash('flood' || n, current_date), $1, 'bus', 'out', 60, now() - interval '2 hours' - n * interval '1 second' from generate_series(1, 1200) n`,
      [PLACE],
    );
    await past(1, 60, 47 * 60, { crossing: 'shehyni-medyka' });
    assert.equal(await report(2, 60), 'ok');
    assert.equal(await stored(`crossing = '${PLACE}'`), 1000);
    assert.equal(await stored(`crossing = '${PLACE}' and at > now() - interval '1 minute'`), 1);
    assert.equal(await stored(`crossing = 'shehyni-medyka'`), 1);
  });
});
