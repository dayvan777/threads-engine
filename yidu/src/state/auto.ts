import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { pickZones } from '@/domain/fences';
import { askAlways, askUse, FENCES, getLeave, lastPlace, type Leave, setZones } from '@/lib/fences';
import type { Access } from '@/lib/notify';
import { useActive, useToday } from './hooks';
import { usePlus } from './plus';
import { allowReminders } from './reminders';
import { useStore } from './store';

type Auto = {
  /** Коли телефон дозволяє бачити місце; null: ще не знаємо. */
  leave: Leave | null;
  /** Про «завжди» вже питали, і людина лишила «під час користування». */
  refused: boolean;
  /** За якими пунктами стежимо. */
  zones: string[];
  /** Телефон не дав поставити зони. */
  failed: boolean;
  /** Щоразу, як це число росте, зони вибираються наново. */
  look: number;
};
export const useAuto = create<Auto>(() => ({ leave: null, refused: false, zones: [], failed: false, look: 0 }));
export const retryZones = () => useAuto.setState((s) => ({ look: s.look + 1 }));

/** Чого бракує, щоб помічати кордон. `closed`: iPhone більше не питатиме, далі лише Параметри. */
export type Need = { need: 'place' | 'always' | 'precise' | 'notices'; closed: boolean };
export function nextNeed({ leave, refused, notices }: Pick<Auto, 'leave' | 'refused'> & { notices: Access | null }): Need | null {
  if (leave === 'ask' || leave === 'denied') return { need: 'place', closed: leave === 'denied' };
  if (leave === 'use') return { need: 'always', closed: refused };
  if (leave === 'rough') return { need: 'precise', closed: true };
  if (notices === 'ask' || notices === 'denied') return { need: 'notices', closed: notices === 'denied' };
  return null;
}

/** Питає один дозвіл. Кожен окремо й лише тоді, коли поруч написано, навіщо він. */
export async function allowNext(need: Need['need']): Promise<void> {
  if (need === 'place') useAuto.setState({ leave: await askUse() });
  if (need === 'always') {
    const leave = await askAlways();
    useAuto.setState({ leave, refused: leave === 'use' });
  }
  if (need === 'notices') await allowReminders();
}

/** «Стерти всі дані»: більше ні за чим не стежимо, і телефон забуває, біля яких пунктів людина бувала. */
export async function forgetZones(): Promise<void> {
  if (FENCES) await setZones([]);
  useAuto.setState({ zones: [], failed: false });
}

export const checkLeave = () =>
  void (
    FENCES &&
    getLeave().then(
      (leave) => useAuto.setState({ leave }),
      () => {},
    )
  );

/** Після запуску App Store відповідає не одразу. Доки він мовчить, зони не прибираємо. */
const PATIENCE = 15_000;

/** Біля кордону iPhone будить застосунок сам, без людини. Тоді зон не чіпаємо: нові заглушили б саму подію. */
const asleep = () => AppState.currentState === 'background';

/** Тримає зони в парі з перемикачем, «Плюсом», поїздками й місцем. Один раз у корені застосунку. */
export function useAutoCross() {
  const ready = useStore((s) => s.ready);
  const trips = useStore((s) => s.trips);
  const reports = useStore((s) => s.reports);
  const { autoCross, sample } = useStore((s) => s.settings);
  const leave = useAuto((s) => s.leave);
  const look = useAuto((s) => s.look);
  const plus = usePlus();
  const me = useActive();
  const today = useToday();
  const wanted = ready && autoCross && !sample;

  // Дозвіл могли змінити в Параметрах, а людина могла переїхати: дивимось щоразу, як застосунок відкрили.
  useEffect(() => {
    if (!FENCES || !wanted) return;
    checkLeave();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      checkLeave();
      retryZones();
    });
    return () => subscription.remove();
  }, [wanted]);

  useEffect(() => {
    if (!FENCES || !ready || asleep() || (wanted && plus)) return;
    const stop = async () => {
      if (asleep()) return;
      await setZones([]);
      useAuto.setState({ zones: [], failed: false });
    };
    const timer = setTimeout(() => void stop(), wanted ? PATIENCE : 0);
    return () => clearTimeout(timer);
  }, [ready, wanted, plus, look]);

  useEffect(() => {
    if (!FENCES || !wanted || !plus || asleep() || leave !== 'always') return;
    let late = false;
    void lastPlace().then(async (at) => {
      if (late) return;
      const zones = pickZones({ at, trips, me, today, used: reports.map((r) => r.crossingId) });
      const done = await setZones(zones);
      useAuto.setState({ zones: done ? zones : [], failed: !done });
    });
    return () => {
      late = true;
    };
  }, [wanted, plus, leave, trips, reports, me, today, look]);
}
