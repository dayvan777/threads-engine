import type { Data, QueueSession } from '@/domain/changes';
import { emptyData } from '@/domain/changes';
import { liveStep } from './widgets';

const queue: QueueSession = { crossingId: 'shehyni-medyka', mode: 'bus', direction: 'out', startedAt: 1000 };
const data = (q: QueueSession | null): Pick<Data, 'queue'> => ({ ...emptyData(), queue: q });

const HOUR = 3_600_000;

describe('що робити з таймером на заблокованому екрані', () => {
  test('людина натиснула «Я в черзі»: показати', () => {
    expect(liveStep(data(null).queue, queue, 0, 2000)).toBe('start');
  });
  test('змінила час початку: оновити той самий', () => {
    expect(liveStep(queue, { ...queue, startedAt: 500 }, 1, 2000)).toBe('update');
  });
  test('застосунок відкрили знову: оновити, але не повертати закритий людиною', () => {
    expect(liveStep(undefined, queue, 1, 2000)).toBe('update');
    expect(liveStep(undefined, queue, 0, 2000)).toBe('none');
  });
  test('через вісім годин таймер прибирає сама iOS: показати знову, щойно застосунок відкриють', () => {
    expect(liveStep(undefined, queue, 0, queue.startedAt + 7 * HOUR)).toBe('none');
    expect(liveStep(undefined, queue, 0, queue.startedAt + 9 * HOUR)).toBe('start');
  });
  test('кордон позаду: прибрати', () => {
    expect(liveStep(queue, null, 1, 2000)).toBe('end');
    expect(liveStep(undefined, null, 1, 2000)).toBe('end');
  });
  test('нема черги, нема таймера', () => {
    expect(liveStep(undefined, null, 0, 2000)).toBe('none');
  });
});
