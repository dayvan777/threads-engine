import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const folder = new URL('../supabase/', import.meta.url);
const read = (path) => (existsSync(new URL(path, folder)) ? readFileSync(new URL(path, folder), 'utf8') : '');

/** Усе, що ставлять на порожній проєкт, у тому самому порядку. */
const files = () => [
  ...readdirSync(new URL('migrations/', folder))
    .sort()
    .map((name) => `migrations/${name}`),
  'seed.sql',
];

/**
 * Ролі й права, з якими народжується проєкт Supabase. Там власник таблиць зветься postgres і не суперкористувач.
 * Пастка в кінці: усе нове в public одразу відкрите для anon, тому права треба забирати, а не просто не давати.
 */
const SUPABASE = `
  create role anon nologin noinherit;
  create role authenticated nologin noinherit;
  create role service_role nologin noinherit bypassrls;
  create role owner nologin createrole bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  grant usage, create on schema public to owner;
  alter default privileges for role owner in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges for role owner in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges for role owner in schema public grant all on sequences to anon, authenticated, service_role;
`;

/** Порожня база в пам'яті з нашими міграціями. */
export async function database() {
  const pg = await PGlite.create();
  await pg.exec(SUPABASE);

  /** Кожен запит іде окремою транзакцією, як у PostgREST: інакше now() стояв би на місці. */
  const as = (role) => (sql, params) =>
    pg.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      return (await tx.query(sql, params)).rows;
    });
  const anon = as('anon');

  /** Виклик функції так, як його робить застосунок: від імені anon, параметри за назвами. */
  const rows = (name, args) =>
    anon(
      `select * from public.${name}(${Object.keys(args)
        .map((key, i) => `${key} => $${i + 1}`)
        .join(', ')})`,
      Object.values(args),
    );

  const migrate = async () => {
    for (const file of files()) await pg.exec(`set role owner; ${read(file)}; reset role;`);
  };
  await migrate();

  return {
    migrate,
    anon,
    authenticated: as('authenticated'),
    owner: as('owner'),
    rows,
    /** Те саме для функції, яка повертає одне слово. */
    ask: async (name, args) => (await rows(name, args))[0][name],
    close: () => pg.close(),
  };
}
