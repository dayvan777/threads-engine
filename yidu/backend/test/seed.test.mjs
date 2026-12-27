import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { it } from 'node:test';
import { CROSSINGS } from '../../src/data/crossings.ts';
import { SEED, seedSql } from '../scripts/build-seed.mjs';
import { database } from './db.mjs';

it('seed.sql зроблено з теперішнього списку пунктів: якщо ні, запусти npm run seed', () => {
  assert.equal(readFileSync(SEED, 'utf8'), seedSql());
});

it('сервер знає рівно ті пункти, що й застосунок, і вдруге їх не дублює', async () => {
  const db = await database();
  await db.migrate();
  const known = await db.owner('select id from public.crossings');
  assert.deepEqual(known.map((c) => c.id).sort(), CROSSINGS.map((c) => c.id).sort());
  await db.close();
});
