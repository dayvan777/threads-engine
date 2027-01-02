import { emptyData } from '@/domain/changes';
import type { Traveler } from '@/domain/travel';
import { today, toISO } from '@/lib/dates';
import { center, resetCenter } from '@/testing/notifications';
import { showDays } from '@/widgets';
import { refreshOutside } from './outside';
import { useStore } from './store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);
jest.mock('@/widgets', () => ({ WIDGETS: true, showDays: jest.fn() }));

const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const planned = () => center.planned.map((n) => n.identifier);

beforeEach(() => {
  resetCenter();
  center.granted = true;
  center.planned = [{ identifier: 'fence-pass' }, { identifier: 'plus-renewal' }, { identifier: 'limit-old' }];
  const trip = { id: 't', travelerIds: ['me'], country: 'PL', start: toISO(today()), end: null } as const;
  useStore.setState({ ...emptyData(), travelers: [me], activeId: 'me', trips: [{ ...trip, travelerIds: ['me'] }], ready: true });
});

it('записали у тлі: віджет і нагадування вже знають про нову поїздку', async () => {
  await refreshOutside();
  expect(jest.mocked(showDays).mock.calls[0][0].length).toBeGreaterThan(1);
  expect(planned()).toEqual(expect.arrayContaining(['fence-pass', 'plus-renewal']));
  expect(planned()).not.toContain('limit-old');
  expect(planned().length).toBeGreaterThan(2);
});

it('віджет не вийшло оновити: нагадування стають однаково', async () => {
  jest.mocked(showDays).mockImplementationOnce(() => {
    throw new Error('widget');
  });
  await refreshOutside();
  expect(planned()).not.toContain('limit-old');
});

it('сповіщень не дозволено: нічого не планує', async () => {
  center.granted = false;
  await refreshOutside();
  expect(planned()).toContain('limit-old');
});
