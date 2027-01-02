import type { CountryCode } from '@/data/countries';
import { happyEnd } from '@/domain/review';
import { currentTrip, type Transport, tripStart } from '@/domain/travel';
import { type Day, today, toISO } from '@/lib/dates';
import { newId } from '@/lib/id';
import { askReview } from '@/lib/review';
import { dayMonth } from '@/lib/uk';
import { showStamp, showToast } from '@/state/overlay';
import { pickData, useStore } from '@/state/store';

type Crossed = { kind: 'in' | 'out'; country: CountryCode; travelerIds: string[]; on: Day; transport?: Transport; crossingId?: string };

/** Записує перетин кордону: поїздка, штамп на екрані і можливість повернути все назад. */
export function cross({ kind, country, travelerIds, on, transport, crossingId }: Crossed) {
  const store = useStore.getState();
  const before = pickData(store);
  const undo = () => useStore.getState().restore(before);
  if (kind === 'in') {
    store.checkIn({ id: newId(), travelerIds, country, on, transport, crossingId });
    showStamp({ country, start: on, end: null, transport });
    showToast(`В'їзд ${dayMonth(on)} записано`, undo);
    return;
  }
  // Штамп належить поїздці того, хто виїхав: вона вже може бути не тією, що в активної людини.
  const trip = store.travelers.filter((t) => travelerIds.includes(t.id)).flatMap((t) => currentTrip(store.trips, t, on) ?? [])[0];
  store.checkOut(travelerIds, on);
  const after = () => {
    if (!happyEnd(useStore.getState(), travelerIds, today())) return;
    useStore.getState().set({ reviewAsked: toISO(today()) });
    void askReview();
  };
  if (trip) showStamp({ country: trip.country, start: tripStart(trip), end: on, transport: trip.transport, after });
  showToast(`Виїзд ${dayMonth(on)} записано`, undo);
}
