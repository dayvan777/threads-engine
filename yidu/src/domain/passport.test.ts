import { toDay } from '@/lib/dates';
import { passportOf } from './passport';
import type { Traveler, Trip } from './travel';

const TODAY = toDay('2026-12-25');
const me: Traveler = { id: 'a', name: 'Оля', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (id: string, country: Trip['country'], start: string, end: string | null, who = ['a']): Trip => ({
  id,
  travelerIds: who,
  country,
  start,
  end,
});

const trips = [
  trip('old', 'PL', '2026-03-01', '2026-03-07'),
  trip('later', 'AT', '2027-01-03', '2027-01-10'),
  trip('now', 'PL', '2026-12-20', null),
  trip('other', 'RO', '2026-05-01', '2026-05-03', ['b']),
  trip('mid', 'CZ', '2026-06-10', '2026-06-10'),
];

describe('паспорт: що вже вишито, а що лише накреслено', () => {
  const p = passportOf(trips, me, TODAY);

  it('смуги від найновішої, відкрита поїздка росте до сьогодні', () => {
    expect(p.sewn.map((t) => [t.trip.id, t.days])).toEqual([
      ['now', 6],
      ['mid', 1],
      ['old', 7],
    ]);
    expect(p.sewn[0].open).toBe(true);
    expect(p.sewn[1].open).toBe(false);
  });

  it('майбутні поїздки це крейда: найближча найнижче, одразу над вишитими', () => {
    const two = passportOf([...trips, trip('summer', 'IT', '2027-06-01', '2027-06-10')], me, TODAY);
    expect(two.chalk.map((t) => t.trip.id)).toEqual(['summer', 'later']);
  });

  it('нашивка дається за країну, де вже був, з днями всіх поїздок', () => {
    expect(p.places).toEqual([
      { code: 'PL', trips: 2, days: 13, last: toDay('2026-12-20') },
      { code: 'CZ', trips: 1, days: 1, last: toDay('2026-06-10') },
    ]);
  });

  it('підсумок без чужих поїздок', () => {
    expect(p.days).toBe(14);
    expect(passportOf([], me, TODAY)).toEqual({ sewn: [], chalk: [], places: [], days: 0 });
  });

  it('два дні в один день на кордоні рахуються раз: день не може тривати двічі', () => {
    const touch = [trip('x', 'PL', '2026-02-01', '2026-02-05'), trip('y', 'DE', '2026-02-05', '2026-02-08')];
    expect(passportOf(touch, me, TODAY).days).toBe(8);
  });
});
