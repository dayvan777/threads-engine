import { router } from 'expo-router';
import { useMemo } from 'react';
import { leave } from '@/components/sheet';
import { country } from '@/data/countries';
import { addFound, type Found } from '@/domain/stays';
import type { Traveler, Trip } from '@/domain/travel';
import { toISO } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { plural } from '@/lib/uk';
import { demoData } from '@/state/demo';
import { useActive, useToday } from '@/state/hooks';
import { showToast } from '@/state/overlay';
import { usePlus } from '@/state/plus';
import { pickData, useStore } from '@/state/store';

/** Звідки точки: зі знімків чи з файла Хронології. */
export type Origin = 'photos' | 'timeline';

/** Чиї це поїздки й куди лягає знайдене: у записані чи в чернетку знайомства. */
export type Target = {
  me: Traveler;
  travelers: readonly Traveler[];
  trips: readonly Trip[];
  /** Вигадана родина: подивитись можна, записати нікуди. */
  invented?: boolean;
  /** Перше знайомство: про «Плюс» ще не йдеться, цікаві лише дні, які рахуються. */
  first?: boolean;
  /** Кілька одразу додає «Плюс», а по одній можна завжди. */
  locked?: boolean;
  add: (picks: readonly Found[], who: readonly string[]) => void;
  /** Лише цю одну. Де все безкоштовне, окремо не треба: досить зняти зайве. */
  alone?: (pick: Found, who: readonly string[]) => void;
  byHand: () => void;
  /** Пошукати в іншому джерелі. */
  go: (origin: Origin) => void;
  leave: () => void;
};

export const trips = (n: number) => `${n} ${plural(n, 'поїздку', 'поїздки', 'поїздок')}`;
const byHand = () => router.push('/trip');

/** Записані поїздки активної людини. `invented`: справжніх точок тут узяти нізвідки, показуємо вигадану родину. */
export function useOwn(origin: Origin, invented = false): Target {
  const today = useToday();
  const plus = usePlus();
  const active = useActive();
  const own = { trips: useStore((s) => s.trips), travelers: useStore((s) => s.travelers) };
  const demo = useMemo(() => demoData(today), [today]);
  const write = (picks: readonly Found[], who: readonly string[], text: string) => {
    const was = pickData(useStore.getState());
    useStore.getState().restore(addFound(was, picks, who, today, newId));
    haptic.sew();
    showToast(text, () => useStore.getState().restore(was));
  };
  return {
    ...(invented ? demo : own),
    me: invented ? demo.travelers[0] : active,
    invented,
    locked: !plus && !invented,
    add(picks, who) {
      if (!plus && picks.length > 1) return router.push(`/plus?from=${origin}`);
      write(picks, who, `Пришито ${trips(picks.length)}`);
      router.dismissTo('/passport');
    },
    alone(pick, who) {
      if (pick.tripId !== null) return write([pick], who, `Дати поїздки ${country(pick.country).to} виправлено`);
      useStore.getState().keepDraft('trip', {
        country: pick.country,
        who: [...who],
        start: toISO(pick.start),
        end: pick.open ? null : toISO(pick.end),
        open: pick.open,
      });
      router.push(`/trip?from=${origin}`);
    },
    byHand,
    go: (other) => router.push(`/${other}`),
    leave,
  };
}
