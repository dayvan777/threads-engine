import { emptyData, type Data } from './changes';
import { parseBackup, readData, toBackup } from './backup';

const full: Data = {
  ...emptyData(),
  travelers: [
    { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: { expires: '2030-01-01' } },
    {
      id: 'b',
      name: 'Андрій',
      child: false,
      status: { kind: 'protection', country: 'DE', since: '2022-03-15', until: '2026-10-10' },
      passport: {},
    },
  ],
  activeId: 'b',
  trips: [
    {
      id: 't',
      travelerIds: ['a', 'b'],
      country: 'PL',
      start: '2026-07-03',
      end: null,
      rough: true,
      transport: 'bus',
      crossingId: 'krakovets',
    },
  ],
  checks: { t: ['passport'] },
  queue: { crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', startedAt: 1_782_000_000_000, expected: 95 },
  settings: { ...emptyData().settings, appearance: 'dark', sample: true, remindersAsked: true },
};

it('копія відновлюється без втрат', () => {
  expect(parseBackup(toBackup(full, new Date('2026-12-25T10:00:00Z')))).toEqual({ ok: true, data: full });
});

it.each([
  ['не JSON', 'hello', 'format'],
  ['чужий JSON', '{"a":1}', 'format'],
  ['новіша версія', '{"app":"yidu","version":99,"data":{}}', 'version'],
  ['без людей', '{"app":"yidu","version":1,"data":{"travelers":[],"trips":[]}}', 'broken'],
])('%s: пояснює, що не так', (_, text, reason) => {
  expect(parseBackup(text)).toEqual({ ok: false, reason });
});

it('строк статусу, якого не може бути, відкидає, а сам статус лишає', () => {
  const status = (dates: object) => {
    const data = JSON.parse(toBackup(full, new Date())) as { data: Data };
    data.data.travelers[1].status = { kind: 'residence', country: 'PL', ...dates };
    const r = parseBackup(JSON.stringify(data));
    return r.ok && r.data.travelers[1].status;
  };
  expect(status({ since: '2026-02-31', until: '2027-01-01' })).toEqual({ kind: 'residence', country: 'PL', until: '2027-01-01' });
  expect(status({ since: '2027-01-01', until: '2026-01-01' })).toEqual({ kind: 'residence', country: 'PL' });
});

it('попередні документи відновлюються, а зіпсовані зникають', () => {
  const past = { kind: 'residence' as const, country: 'CZ' as const, since: '2025-01-01', until: '2026-09-01' };
  const data = JSON.parse(toBackup(full, new Date())) as { data: Data };
  data.data.travelers[1].earlier = [past, { kind: 'visaFree' } as never, { kind: 'residence', country: 'XX' as never }, 7 as never];
  const r = parseBackup(JSON.stringify(data));
  expect(r.ok && r.data.travelers.map((t) => t.earlier)).toEqual([undefined, [past]]);
});

it('поїздка без дати виїзду, навіть коли поля немає зовсім, лишається незавершеною', () => {
  const data = JSON.parse(toBackup(full, new Date())) as { data: { trips: Record<string, unknown>[] } };
  delete data.data.trips[0].end;
  const r = parseBackup(JSON.stringify(data));
  expect(r.ok && r.data.trips[0]).toMatchObject({ id: 't', end: null });
});

it('відкидає поїздки з неможливими датами або невідомими людьми', () => {
  const bad = JSON.parse(toBackup(full, new Date())) as { data: Data };
  bad.data.trips.push(
    { id: 'x1', travelerIds: ['a'], country: 'PL', start: '2026-02-31', end: null },
    { id: 'x2', travelerIds: ['a'], country: 'PL', start: '2026-07-10', end: '2026-07-01' },
    { id: 'x3', travelerIds: ['nobody'], country: 'PL', start: '2026-07-10', end: '2026-07-11' },
    { id: 'x4', travelerIds: ['a'], country: 'XX' as never, start: '2026-07-10', end: '2026-07-11' },
    { id: 'x5', travelerIds: ['a'], country: 'PL', start: '2026-07-10', end: 'завтра' },
  );
  const r = parseBackup(JSON.stringify(bad));
  expect(r.ok && r.data.trips.map((t) => t.id)).toEqual(['t']);
});

describe('вишивка роду і звуки у збережених налаштуваннях', () => {
  const read = (settings: object) => readData({ ...full, settings: { ...full.settings, ...settings } })!.settings;
  it('зберігаються', () =>
    expect(read({ embroidery: 'kosmach', region: 'Івано-Франківщина', sounds: false, autoCross: true })).toMatchObject({
      embroidery: 'kosmach',
      region: 'Івано-Франківщина',
      sounds: false,
      autoCross: true,
    }));
  it('невідома вишивка чи край не ламають рушник', () =>
    expect(read({ embroidery: 'xx', region: 'Атлантида' })).toMatchObject({ embroidery: 'naddnipro', region: null }));
  it('старий запис без цих полів теж читається', () => {
    const { embroidery: _, region: __, sounds: ___, autoCross: ____, ...old } = full.settings;
    expect(readData({ ...full, settings: old })!.settings).toMatchObject({
      embroidery: 'naddnipro',
      region: null,
      sounds: true,
      autoCross: false,
    });
  });
});
