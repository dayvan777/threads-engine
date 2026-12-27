/**
 * Готує supabase/seed.sql: пункти пропуску, про які сервер приймає звіти.
 * Список один, у застосунку: src/data/crossings.ts. Після змін у ньому: npm run seed.
 * Node сам читає TypeScript, починаючи з версії 22.18.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CROSSINGS } from '../../src/data/crossings.ts';

export const SEED = fileURLToPath(new URL('../supabase/seed.sql', import.meta.url));

/** Пункт, якого в застосунку вже немає, лишається: про нього ще питають старі версії. */
export const seedSql = () => `-- Створено scripts/build-seed.mjs зі списку src/data/crossings.ts. Руками не правити.
-- Можна запускати скільки завгодно разів: додає лише те, чого ще немає.
insert into public.crossings (id) values
${CROSSINGS.map((c) => `  ('${c.id.replaceAll("'", "''")}')`).join(',\n')}
on conflict (id) do nothing;
`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(SEED, seedSql());
  console.log(`seed.sql: пунктів ${CROSSINGS.length}`);
}
