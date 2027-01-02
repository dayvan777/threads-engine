import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { database } from './db.mjs';

/** Усе, що дозволено застосунку. Нова функція потрапляє сюди лише свідомо. */
const OPEN = ['drop_link', 'get_link', 'put_link', 'queues_now', 'report_queue'];

let db;
before(async () => (db = await database()));
after(() => db.close());

const allowed = async (role) =>
  (
    await db.owner(
      `select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege($1, p.oid, 'execute') order by 1`,
      [role],
    )
  ).map((r) => r.proname);

describe('права', () => {
  it("застосунок може викликати рівно п'ять функцій", async () => {
    assert.deepEqual(await allowed('anon'), OPEN);
    // Акаунтів немає, тож і тих, хто увійшов, бути не може.
    assert.deepEqual(await allowed('authenticated'), []);
  });

  for (const role of ['anon', 'authenticated'])
    it(`${role} не бачить і не змінює таблиць напряму`, async () => {
      for (const sql of [
        'select * from public.reports',
        'select * from public.links',
        'select * from public.crossings',
        `insert into public.crossings (id) values ('x')`,
        `insert into public.reports (device, crossing, mode, direction, minutes) values ('\\x00', 'shehyni-medyka', 'bus', 'out', 1)`,
        `insert into public.links (id, owner_hash, body, expires_at) values ('x', '\\x00', 'x', now())`,
        'update public.reports set minutes = 0',
        `update public.links set body = 'x'`,
        'delete from public.reports',
        'delete from public.links',
        'truncate public.links',
      ])
        await assert.rejects(db[role](sql), /permission denied/, sql);
    });

  it('жодна таблиця й послідовність не має прав для застосунку', async () => {
    const open = await db.owner(
      `select c.relname, r.role, p.privilege
       from pg_class c, unnest(array['anon', 'authenticated']) as r (role), unnest(array['select', 'insert', 'update', 'delete', 'truncate', 'references', 'trigger']) as p (privilege)
       where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'm', 'p') and has_table_privilege(r.role, c.oid, p.privilege)
       union all
       select c.relname, r.role, 'usage' from pg_class c, unnest(array['anon', 'authenticated']) as r (role)
       where c.relnamespace = 'public'::regnamespace and c.relkind = 'S' and has_sequence_privilege(r.role, c.oid, 'usage')`,
    );
    assert.deepEqual(open, []);
  });

  it('навіть якщо хтось випадково дасть права, рядки лишаться закритими', async () => {
    const tables = await db.owner(
      `select c.relname, c.relrowsecurity, (select count(*)::int from pg_policy p where p.polrelid = c.oid) as policies
       from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' order by 1`,
    );
    assert.deepEqual(
      tables,
      ['crossings', 'links', 'reports'].map((relname) => ({ relname, relrowsecurity: true, policies: 0 })),
    );
  });

  it('функції працюють від імені власника і не шукають таблиць у чужих схемах', async () => {
    const functions = await db.owner(
      `select proname, prosecdef, proconfig from pg_proc where pronamespace = 'public'::regnamespace and proname = any ($1)`,
      [OPEN],
    );
    assert.equal(functions.length, OPEN.length);
    for (const f of functions)
      assert.deepEqual({ prosecdef: f.prosecdef, proconfig: f.proconfig }, { prosecdef: true, proconfig: ['search_path=""'] }, f.proname);
  });
});

it('міграції можна поставити вдруге: дані й права лишаються', async () => {
  const report = { device: 'a'.repeat(22), crossing: 'shehyni-medyka', mode: 'car', direction: 'in', minutes: 45 };
  const link = { id: 'b'.repeat(22), owner: 'c'.repeat(22), body: 'abc', days: 30 };
  assert.equal(await db.ask('report_queue', report), 'ok');
  assert.equal(await db.ask('put_link', link), 'ok');
  await db.migrate();
  assert.equal((await db.rows('queues_now', { mode: 'car', direction: 'in' }))[0].minutes, 45);
  assert.equal((await db.rows('get_link', { id: link.id }))[0].body, 'abc');
  assert.deepEqual(await allowed('anon'), OPEN);
  assert.deepEqual(await allowed('authenticated'), []);
});
