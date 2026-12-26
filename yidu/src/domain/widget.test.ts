import { toDay } from '@/lib/dates';
import type { Traveler, Trip } from './travel';
import { queueActivity, widgetTimeline } from './widget';

const now = toDay('2027-02-10');
const me: Traveler = { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: {} };
const kid: Traveler = { ...me, id: 'b', name: 'Софійка' };
const trip = (id: string, start: string, end: string | null, country: Trip['country'] = 'PL'): Trip => ({ id, travelerIds: ['a'], country, start, end });

describe('стрічка віджета', () => {
  test('без поїздок у запасі всі 90 днів', () => {
    const [first] = widgetTimeline({ trips: [], travelers: [me], activeId: 'a' }, now, 3);
    expect(first.day).toBe(now);
    expect(first.props).toMatchObject({ state: 'go', headline: 'Можна бути ще', number: '90', unit: 'днів', line: 'днів, до 10 травня', used: 'використано 0 з 90', share: 1, next: null });
    // На заблокованому екрані й над годинником заголовка нема, тож рядки мають бути зрозумілі самі.
    expect(first.props).toMatchObject({ lock: 'до 10 травня', short: '90 днів, до 10 травня' });
  });

  test('поки людина там, число щодня меншає без відкриття застосунку', () => {
    const list = widgetTimeline({ trips: [trip('t', '2027-02-01', null)], travelers: [me], activeId: 'a' }, now, 3);
    expect(list.slice(0, 3).map((e) => e.props.number)).toEqual(['80', '79', '78']);
    expect(list[0].props).toMatchObject({ headline: 'Можна лишатись ще', line: 'днів, до 1 травня', used: 'використано 10 з 90' });
  });

  test('після ліміту показує, на скільки днів перебрано', () => {
    const list = widgetTimeline({ trips: [trip('t', '2026-11-15', null)], travelers: [me], activeId: 'a' }, now, 6);
    const over = list.find((e) => e.day === toDay('2027-02-14'))!;
    expect(over.props).toMatchObject({ state: 'stop', headline: 'Понад ліміт уже', number: '2', unit: 'дні', line: 'дні, час виїжджати', lock: 'понад ліміт', short: 'понад ліміт на 2 дні', share: 0 });
  });

  test('захист скінчився, а людина ще там: число йде вниз саме з наступного дня', () => {
    const anna: Traveler = { ...me, status: { kind: 'protection', country: 'DE', until: '2027-02-11' } };
    const list = widgetTimeline({ trips: [trip('t', '2026-06-01', null, 'DE')], travelers: [anna], activeId: 'a' }, now, 4);
    expect(list.slice(0, 4).map((e) => [e.props.number, e.props.used])).toEqual([
      ['90', 'використано 0 з 90'],
      ['90', 'використано 0 з 90'],
      ['89', 'використано 1 з 90'],
      ['88', 'використано 2 з 90'],
    ]);
  });

  test("коли в'їзд закрито, рахує дні до відкриття", () => {
    const [first] = widgetTimeline({ trips: [trip('t', '2026-11-10', '2027-02-07')], travelers: [me], activeId: 'a' }, now, 1);
    expect(first.props).toMatchObject({ state: 'stop', headline: "В'їзд закрито ще", number: '88', line: 'днів, до 9 травня', lock: "в'їзд закрито", short: "в'їзд з 9 травня" });
  });

  test('паспорт спливає: віджет показує стільки ж, скільки застосунок, і не обіцяє зайвого', () => {
    const ask = (expires: string) => widgetTimeline({ trips: [], travelers: [{ ...me, passport: { expires } }], activeId: 'a' }, now, 1)[0];
    const first = ask('2027-05-20');
    expect(first.props).toMatchObject({ state: 'warn', number: '11', line: 'днів, до 20 лютого' });
    expect(ask('2027-04-01').props).toMatchObject({ state: 'stop', number: '0', headline: 'З цим паспортом', line: 'днів, потрібен новий', lock: 'потрібен новий паспорт', short: 'потрібен новий паспорт' });
  });

  test("ім'я потрібне лише тоді, коли людей кілька", () => {
    const data = { trips: [], activeId: 'a' };
    expect(widgetTimeline({ ...data, travelers: [me] }, now, 1)[0].props.name).toBe('');
    expect(widgetTimeline({ ...data, travelers: [me, kid] }, now, 1)[0].props.name).toBe('Олена');
  });

  test('приклад так і підписаний прикладом', () => {
    const data = { trips: [], travelers: [me, kid], activeId: 'a' };
    expect(widgetTimeline(data, now, 1, true).map((e) => e.props.name)).toEqual(['Приклад', 'Приклад']);
  });

  test('наступна поїздка наближається разом зі стрічкою', () => {
    const list = widgetTimeline({ trips: [trip('t', '2027-02-12', '2027-02-20', 'AT')], travelers: [me], activeId: 'a' }, now, 3);
    expect(list[0].props.next).toEqual({ title: 'Австрія', line: 'через 2 дні' });
    expect(list[1].props.next).toEqual({ title: 'Австрія', line: 'завтра' });
    expect(list[2].props.next).toBeNull();
  });

  test('180 днів у шістдесяти рисках, по три дні в кожній', () => {
    const bars = (start: string, end: string) => widgetTimeline({ trips: [trip('t', start, end)], travelers: [me], activeId: 'a' }, now, 1)[0].props.bars;
    expect(bars('2027-01-28', '2027-02-10')).toBe('0'.repeat(55) + '1'.repeat(5));
    // Навіть одноденна поїздка лишає слід.
    expect(bars('2027-01-01', '2027-01-01').replaceAll('0', '')).toBe('1');
  });

  test('останній запис чесно каже, що дані застаріли', () => {
    const list = widgetTimeline({ trips: [], travelers: [me], activeId: 'a' }, now, 5);
    expect(list).toHaveLength(6);
    expect(list[5]).toMatchObject({ day: now + 5, props: { state: 'neutral', headline: 'Давно не оновлювалось', line: 'Відкрий Їду', lock: 'Відкрий Їду', short: 'Відкрий Їду' } });
  });

  test('без людей показувати нічого', () => {
    expect(widgetTimeline({ trips: [], travelers: [], activeId: '' }, now, 5)).toEqual([]);
  });
});

describe('таймер на заблокованому екрані', () => {
  const at = new Date(2027, 1, 10, 14, 5).getTime();
  const queue = { crossingId: 'shehyni-medyka', mode: 'bus', direction: 'out', startedAt: at } as const;
  const MIN = 60_000;

  test('називає місце, час початку і чим людина їде', () => {
    expect(queueActivity(queue, at).props).toMatchObject({ place: 'Шегині', since: 'У черзі з 14:05', until: '', icon: 'bus.fill', startedAt: at });
    expect(queueActivity({ ...queue, mode: 'car' }, at).props.icon).toBe('car.fill');
    expect(queueActivity({ ...queue, mode: 'foot' }, at).props.icon).toBe('figure.walk');
  });

  test('колір росте разом із чергою, а межу система перейде сама', () => {
    expect(queueActivity(queue, at + 10 * MIN)).toMatchObject({ props: { level: 'go', then: 'warn' }, staleAt: at + 60 * MIN });
    expect(queueActivity(queue, at + 90 * MIN)).toMatchObject({ props: { level: 'warn', then: 'stop' }, staleAt: at + 180 * MIN });
    expect(queueActivity(queue, at + 200 * MIN)).toMatchObject({ props: { level: 'stop', then: 'stop' }, staleAt: undefined });
  });

  test('знає, коли приблизно підійде черга, і не зеленіє на «червоному» пункті', () => {
    expect(queueActivity({ ...queue, expected: 200 }, at)).toMatchObject({ props: { level: 'stop', endsAt: at + 200 * MIN, until: 'орієнтовно о 17:25', from: 'Шегині', to: 'Медика' } });
    expect(queueActivity(queue, at).props.endsAt).toBeNull();
    // Уже довше, ніж показувала черга: смуга, що давно заповнена, лише дратує.
    expect(queueActivity({ ...queue, expected: 30 }, at + 40 * MIN).props).toMatchObject({ endsAt: null, until: 'довше, ніж показувала черга' });
  });

  test('у бік України лінія розвертається', () => {
    expect(queueActivity({ ...queue, direction: 'in' }, at).props).toMatchObject({ from: 'Медика', to: 'Шегині' });
  });

  test('невідомий пункт не ламає таймер', () => {
    expect(queueActivity({ ...queue, crossingId: 'nema' }, at).props).toMatchObject({ place: 'Черга на кордоні', from: '', to: '' });
  });
});
