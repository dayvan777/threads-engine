import type { CountryCode } from '@/data/countries';
import { toDay } from '@/lib/dates';
import type { QueueReport, QueueSession } from './changes';
import { cardsOf } from './share';
import type { Traveler, Trip } from './travel';

const me: Traveler = { id: 'me', name: 'Я', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (id: string, country: CountryCode, start: string, end: string | null): Trip => ({
  id,
  travelerIds: ['me'],
  country,
  start,
  end,
});
const today = toDay('2026-12-25');
const now = new Date('2026-12-25T14:20').getTime();
const of = (trips: Trip[], more: { queue?: QueueSession; reports?: QueueReport[]; tripId?: string } = {}) =>
  cardsOf({ trips, me, today, now, queue: more.queue ?? null, reports: more.reports ?? [], tripId: more.tripId });
const ids = (cards: ReturnType<typeof of>) => cards.map((c) => c.id);

describe('чим можна поділитись', () => {
  it('без поїздок є лише число і шпалери', () => expect(ids(of([]))).toEqual(['days', 'wall']));

  it('з поїздками додаються рушник і мапа', () => {
    const cards = of([trip('a', 'PL', '2026-12-01', '2026-12-04'), trip('b', 'CZ', '2026-11-01', '2026-11-04')]);
    expect(ids(cards)).toEqual(['days', 'cloth', 'map', 'wall']);
    expect(cards[1].data).toMatchObject({ kind: 'cloth', line: '2 поїздки, 2 країни, 8 днів' });
    expect(cards[2].data).toMatchObject({ kind: 'map', places: ['PL', 'CZ'], line: '2 країни з 29' });
  });

  it('понад ліміт числом не хваляться', () => {
    const cards = of([trip('a', 'PL', '2026-07-01', '2026-12-20')]);
    expect(ids(cards)).not.toContain('days');
  });

  it('хто вже в дорозі, пише рідним, що доїзд нормальний', () => {
    const [card] = of([trip('a', 'AT', '2026-12-24', null)], { tripId: 'a' });
    expect(card).toMatchObject({ id: 'trip', data: { kind: 'trip', code: 'AT', arrived: true } });
  });

  it('хто лише збирається, ділиться датами', () => {
    const cards = of([trip('b', 'IT', '2027-02-03', '2027-02-10'), trip('a', 'AT', '2027-01-03', '2027-01-10')]);
    expect(cards.find((c) => c.id === 'trip')?.data).toEqual({
      kind: 'trip',
      code: 'AT',
      arrived: false,
      dates: '3–10 січня',
      days: '8 днів',
    });
  });

  it('можна вибрати саме ту поїздку, з якої прийшли', () => {
    const cards = of([trip('b', 'IT', '2027-02-03', '2027-02-10'), trip('a', 'AT', '2027-01-03', '2027-01-10')], { tripId: 'b' });
    expect(cards.find((c) => c.id === 'trip')?.data).toMatchObject({ code: 'IT' });
  });

  it('поки йде таймер, перша картка це черга для чату автобуса', () => {
    const cards = of([], { queue: { crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'out', startedAt: now - 85 * 60_000 } });
    expect(cards[0]).toMatchObject({
      id: 'queue',
      data: { from: 'Краківець', to: 'Корчова', minutes: 85, state: 'warn', when: 'станом на 14:20' },
    });
  });

  it('щойно закінчений замір теж годиться, а вчорашній ні', () => {
    const report = (at: number): QueueReport => ({ crossingId: 'krakivets-korczowa', mode: 'bus', direction: 'in', minutes: 40, at });
    expect(of([], { reports: [report(now - 30 * 60_000)] })[0].data).toMatchObject({
      kind: 'queue',
      from: 'Корчова',
      to: 'Краківець',
      minutes: 40,
      state: 'go',
      when: 'о 13:50',
    });
    expect(ids(of([], { reports: [report(now - 24 * 3600_000)] }))).not.toContain('queue');
  });
});
