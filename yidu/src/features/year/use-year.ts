import { useMemo } from 'react';
import type { ClothCard } from '@/art/cards';
import { passportOf } from '@/domain/passport';
import { clothRow } from '@/domain/share';
import { yearOf, yearToShow, type YearView } from '@/domain/year';
import { yearMonth } from '@/lib/dates';
import { useActive, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';

export type Recap = { view: YearView; rows: ClothCard['rows'] };

/** «Рік у дорозі» людини, вибраної на екрані. null, коли розповідати ще нічого. */
export function useYear(): Recap | null {
  const today = useToday();
  const me = useActive();
  const trips = useStore((s) => s.trips);
  const reports = useStore((s) => s.reports);
  return useMemo(() => {
    const year = yearToShow(trips, me, today);
    if (year === null) return null;
    const { sewn } = passportOf(trips, me, today);
    return {
      view: yearOf({ trips, me, year, today, reports }),
      rows: sewn.filter((t) => yearMonth(t.end).year >= year && yearMonth(t.start).year <= year).map(clothRow),
    };
  }, [trips, me, today, reports]);
}
