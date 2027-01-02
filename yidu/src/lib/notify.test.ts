import type { Reminder } from '@/domain/reminders';
import { center, resetCenter } from '@/testing/notifications';
import { toDay } from './dates';
import { notifyAt, notifyNow, schedule, withdraw } from './notify';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

const TODAY = toDay('2026-12-25');
const reminder = (id: string, day: number): Reminder => ({ id, kind: 'limit', day, title: id, body: '', href: '/' });
const planned = () => center.planned.map((n) => n.identifier);

beforeEach(() => {
  resetCenter();
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 9) });
});

it('застосунок відкрили до десятої: сьогоднішнє нагадування ще прийде', async () => {
  await schedule([reminder('today', TODAY), reminder('later', TODAY + 1)]);
  expect(planned()).toEqual(['today', 'later']);
});

it('десята минула: сьогоднішнє вже ні до чого', async () => {
  jest.setSystemTime(new Date(2026, 11, 25, 10, 1));
  await schedule([reminder('today', TODAY), reminder('later', TODAY + 1)]);
  expect(planned()).toEqual(['later']);
});

it('новий список повністю замінює старий, навіть якщо той ще не встиг стати', async () => {
  const old = [1, 2, 3].map((n) => reminder(`old${n}`, TODAY + n));
  void schedule(old);
  void schedule(old);
  await schedule([reminder('new', TODAY + 1)]);
  expect(planned()).toEqual(['new']);
});

it('збій системи одного разу не зупиняє наступні', async () => {
  const read = jest.spyOn(
    jest.requireMock('expo-notifications') as { getAllScheduledNotificationsAsync: () => Promise<unknown[]> },
    'getAllScheduledNotificationsAsync',
  );
  read.mockRejectedValueOnce(new Error('busy'));
  await schedule([reminder('lost', TODAY + 1)]);
  await schedule([reminder('kept', TODAY + 1)]);
  expect(planned()).toEqual(['kept']);
});

it('питання про кордон приходить одразу, веде куди сказано і не займає місця нагадувань', async () => {
  await schedule([reminder('later', TODAY + 1)]);
  await notifyNow({
    id: 'fence-in',
    title: 'Схоже, ти вже в Польщі',
    body: 'Поставити штамп?',
    href: '/stamp?kind=in&crossing=krakivets-korczowa',
  });
  expect(planned()).toEqual(['later', 'fence-in']);
  expect(center.planned[1]).toMatchObject({
    trigger: null,
    content: { title: 'Схоже, ти вже в Польщі', data: { href: '/stamp?kind=in&crossing=krakivets-korczowa' } },
  });
});

describe('питання про кордон, відкладене на потім', () => {
  const word = { id: 'fence-pass', title: 'Схоже, ти вже в Німеччині', body: 'Додати до поїздок?', href: '/stamp?kind=in&country=DE' };
  const soon = new Date(2026, 11, 25, 12);

  it('чекає свого часу, навіть коли нагадування перепланували', async () => {
    await notifyAt(word, soon.getTime());
    await schedule([reminder('later', TODAY + 1)]);
    await schedule([reminder('other', TODAY + 1)]);
    expect(planned()).toEqual(['fence-pass', 'other']);
    expect(center.planned[0]).toMatchObject({
      trigger: { type: 'date', date: soon },
      content: { title: word.title, data: { href: word.href } },
    });
  });

  it('передумали: зникає і з черги, і з екрана блокування', async () => {
    await notifyAt(word, soon.getTime());
    await withdraw('fence-pass');
    expect(planned()).toEqual([]);
    expect(center.dismissed).toEqual(['fence-pass']);
  });

  it('у тлі стан покупки невідомий, тож нагадування про неї лишається', async () => {
    await schedule([reminder('plus-renewal', TODAY + 1), reminder('old', TODAY + 1)]);
    await schedule([reminder('new', TODAY + 2)], 'plus-renewal');
    expect(planned()).toEqual(['plus-renewal', 'new']);
  });
});
