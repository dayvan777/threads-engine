import { type Data, emptyData, type QueueReport } from '@/domain/changes';
import type { Traveler, Trip } from '@/domain/travel';
import { at, type Day, toISO } from '@/lib/dates';

/** Приклад родини: у кожного свій лічильник і своя ситуація. Дати відносні, тому приклад завжди свіжий. */
export function demoData(now: Day): Data {
  const iso = (offset: number) => toISO(now + offset);
  const travelers: Traveler[] = [
    { id: 'olena', name: 'Олена', child: false, status: { kind: 'visaFree' }, passport: { issued: iso(-1500), expires: iso(2150) } },
    { id: 'andrii', name: 'Андрій', child: false, status: { kind: 'visaFree' }, passport: { issued: iso(-900), expires: iso(2750) } },
    { id: 'sofiia', name: 'Софійка', child: true, status: { kind: 'visaFree' }, passport: { issued: iso(-1360), expires: iso(96) } },
  ];
  const trip = (
    id: string,
    who: string[],
    code: Trip['country'],
    start: number,
    end: number,
    transport: Trip['transport'] = 'bus',
    crossingId?: string,
  ): Trip => ({ id, travelerIds: who, country: code, start: iso(start), end: iso(end), transport, ...(crossingId && { crossingId }) });

  const waited = (offset: number, hour: number, direction: QueueReport['direction'], minutes: number): QueueReport => ({
    crossingId: 'krakivets-korczowa',
    mode: 'bus',
    direction,
    minutes,
    at: at(now + offset, hour).getTime(),
  });

  const empty = emptyData();
  return {
    ...empty,
    settings: { ...empty.settings, sample: true },
    travelers,
    activeId: 'olena',
    trips: [
      trip('d1', ['olena', 'andrii', 'sofiia'], 'BG', -171, -158, 'car'),
      trip('d2', ['andrii'], 'PL', -140, -112),
      trip('d3', ['olena', 'sofiia'], 'IT', -121, -112),
      trip('d4', ['andrii'], 'DE', -96, -70),
      trip('d5', ['olena'], 'PL', -84, -81),
      trip('d6', ['olena', 'andrii'], 'CZ', -50, -44),
      trip('d7', ['andrii'], 'PL', -30, -26),
      trip('d8', ['olena'], 'PL', -19, -16),
      trip('d9', ['olena', 'andrii', 'sofiia'], 'AT', 9, 16, 'bus'),
    ],
    reports: [waited(-84, 22, 'out', 95), waited(-81, 15, 'in', 210), waited(-19, 5, 'out', 50), waited(-16, 18, 'in', 165)],
  };
}
