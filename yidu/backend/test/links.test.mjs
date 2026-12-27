import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import { database } from './db.mjs';

let db;
before(async () => (db = await database()));
after(() => db.close());
beforeEach(() => db.owner('delete from public.links'));

const ID = 'AbCdEfGhIjKlMnOpQrSt-_';
const OWNER = 'owner_secret-012345678';
const STRANGER = 'other_secret-012345678';
const put = (args = {}) => db.ask('put_link', { id: ID, owner: OWNER, body: 'first', days: 30, ...args });
const get = (id = ID) => db.rows('get_link', { id });
const drop = (args = {}) => db.ask('drop_link', { id: ID, owner: OWNER, ...args });
const row = async () => (await db.owner('select * from public.links'))[0];
const count = async () => Number((await db.owner('select count(*) as n from public.links'))[0].n);
const inDays = (date) => (date.getTime() - Date.now()) / 86_400_000;

/** Багато чужих посилань, створених `ago` днів тому. */
const crowd = (n, ago) =>
  db.owner(
    `insert into public.links (id, owner_hash, body, created_at, updated_at, expires_at)
     select lpad(n::text, 22, 'x'), '\\x00', 'x', now() - $2 * interval '1 day', now() - $2 * interval '1 day', now() + interval '30 days' from generate_series(1, $1) n`,
    [n, ago],
  );

describe('посилання для рідних', () => {
  it('хто знає id, той читає; часу на сервері видно лише останню зміну', async () => {
    assert.equal(await put(), 'ok');
    const [link, ...rest] = await get();
    assert.deepEqual(rest, []);
    assert.deepEqual(Object.keys(link).sort(), ['body', 'updated_at']);
    assert.equal(link.body, 'first');
    assert.ok(Math.abs(Date.now() - link.updated_at.getTime()) < 60_000);
  });

  it('власник оновлює, і строк рахується заново', async () => {
    await put({ days: 10 });
    await db.owner(`update public.links set updated_at = updated_at - interval '5 days', created_at = created_at - interval '5 days'`);
    assert.equal(await put({ body: 'second', days: 100 }), 'ok');
    const [link] = await get();
    assert.equal(link.body, 'second');
    assert.ok(Date.now() - link.updated_at.getTime() < 60_000);
    assert.ok(Math.abs(inDays((await row()).expires_at) - 100) < 0.01);
    assert.equal(await count(), 1);
  });

  it('невідомий id, порожній чи хибний: просто нічого', async () => {
    await put();
    for (const id of ['AbCdEfGhIjKlMnOpQrSt-A', '', '%', null]) assert.deepEqual(await get(id), []);
  });

  it('власник забирає доступ, і посилання зникає з бази', async () => {
    await put();
    assert.equal(await drop(), 'ok');
    assert.deepEqual(await get(), []);
    assert.equal(await count(), 0);
  });

  it('секрет власника не зберігається, лише його sha256', async () => {
    await put();
    const link = await row();
    assert.equal(Buffer.from(link.owner_hash).toString('hex'), createHash('sha256').update(OWNER).digest('hex'));
    const [{ whole }] = await db.owner('select l::text as whole from public.links l');
    assert.ok(!whole.includes(OWNER));
  });
});

describe('чужий', () => {
  it('не може ні змінити, ні видалити', async () => {
    await put();
    const before = await row();
    assert.equal(await put({ owner: STRANGER, body: 'evil', days: 1 }), 'denied');
    assert.equal(await drop({ owner: STRANGER }), 'denied');
    assert.deepEqual(await row(), before);
  });

  it('з відповіді не дізнається, чи є таке посилання', async () => {
    await put();
    const missing = 'zzzzzzzzzzzzzzzzzzzzzz';
    for (const owner of [STRANGER, 'short', '', null]) assert.equal(await drop({ owner }), await drop({ id: missing, owner }));
    assert.equal(await drop({ id: missing }), 'denied');
    // Форму перевіряємо раніше, ніж дивимось у таблицю.
    for (const wrong of [{ owner: 'short' }, { body: '' }, { days: 0 }])
      assert.equal(await put({ owner: STRANGER, ...wrong }), await put({ id: missing, owner: STRANGER, ...wrong }));
  });
});

describe('хибні дані: відповідь «invalid», і нічого не записано', () => {
  for (const [what, args] of [
    ['закороткий id', { id: 'a'.repeat(21) }],
    ['задовгий id', { id: 'a'.repeat(23) }],
    ['сторонній знак в id', { id: `${'a'.repeat(21)}+` }],
    ['немає id', { id: null }],
    ['закороткий секрет власника', { owner: 'a'.repeat(21) }],
    ['задовгий секрет власника', { owner: 'a'.repeat(65) }],
    ['немає секрету власника', { owner: null }],
    ['порожній вміст', { body: '' }],
    ['вміст не base64url', { body: '{"name":"x"}' }],
    ['зайвий рядок у кінці вмісту', { body: 'abc\n' }],
    ['вміст понад 32 КБ', { body: 'a'.repeat(32 * 1024 + 1) }],
    ['немає вмісту', { body: null }],
    ['нуль днів', { days: 0 }],
    ['понад 400 днів', { days: 401 }],
    ['немає днів', { days: null }],
  ])
    it(what, async () => {
      assert.equal(await put(args), 'invalid');
      assert.equal(await count(), 0);
    });

  it('а на самих межах усе гаразд', async () => {
    const body = 'a'.repeat(32 * 1024);
    assert.equal(await put({ body, days: 400 }), 'ok');
    assert.equal((await get())[0].body, body);
    assert.equal(await put({ id: 'a'.repeat(22), owner: 'a'.repeat(64), days: 1 }), 'ok');
  });
});

describe('строк', () => {
  const expire = () => db.owner(`update public.links set expires_at = now() - interval '1 second'`);

  it('прострочене не читається', async () => {
    await put();
    await expire();
    assert.deepEqual(await get(), []);
  });

  it('прострочене зникає з бази, щойно хтось запише інше посилання або звіт про чергу', async () => {
    await put();
    await expire();
    await put({ id: 'a'.repeat(22) });
    assert.equal(await count(), 1);
    await expire();
    await db.ask('report_queue', { device: 'a'.repeat(22), crossing: 'shehyni-medyka', mode: 'car', direction: 'in', minutes: 45 });
    assert.equal(await count(), 0);
  });

  it('власник може повернути прострочене', async () => {
    await put();
    await expire();
    assert.equal(await put({ body: 'again' }), 'ok');
    assert.equal((await get())[0].body, 'again');
  });
});

describe('щоб базу не заповнили', () => {
  it('на добу лише тисяча нових посилань, а наявні оновлюються й далі', async () => {
    await put();
    await crowd(999, 0.5);
    assert.equal(await put({ id: 'a'.repeat(22) }), 'limited');
    assert.equal(await put({ body: 'second' }), 'ok');
    assert.equal(await put({ owner: STRANGER }), 'denied');
    // Наступного дня знову можна.
    await db.owner(`update public.links set created_at = created_at - interval '1 day'`);
    assert.equal(await put({ id: 'a'.repeat(22) }), 'ok');
  });

  it('усього не більше десяти тисяч', async () => {
    await put();
    await crowd(9_998, 3);
    assert.equal(await put({ id: 'a'.repeat(22) }), 'ok');
    assert.equal(await put({ id: 'b'.repeat(22) }), 'limited');
    assert.equal(await put({ body: 'second' }), 'ok');
    assert.equal(await count(), 10_000);
  });
});
