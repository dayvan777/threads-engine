import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { styleOf } from '@/data/embroidery';
import type { QueueSession } from '@/domain/changes';
import { whoseDays, widgetTimeline } from '@/domain/widget';
import { endQueueTimer, offerPeople, runningQueues, showDays, startQueueTimer, updateQueueTimer, WIDGETS } from '@/widgets';
import { useToday } from './hooks';
import { usePlus } from './plus';
import { useStore } from './store';

/** Чи видно зараз таймер черги на заблокованому екрані. */
export const useLockScreen = create<{ timer: boolean }>(() => ({ timer: false }));

/** На скільки днів наперед віджет знає відповідь сам. */
const AHEAD = 60;

/** Стільки живе таймер на заблокованому екрані, далі iOS прибирає його сама. */
const LIFE = 8 * 3_600_000;

/**
 * Що зробити з таймером на заблокованому екрані. `before` undefined: застосунок щойно відкрили.
 * Прибраний людиною таймер назад не вертаємо, а прибраний системою через вісім годин показуємо знову.
 */
export function liveStep(
  before: QueueSession | null | undefined,
  queue: QueueSession | null,
  running: number,
  now: number,
): 'start' | 'update' | 'end' | 'none' {
  if (!queue) return running > 0 ? 'end' : 'none';
  if (running > 0) return 'update';
  return before === null || now - queue.startedAt > LIFE ? 'start' : 'none';
}

function follow(before: QueueSession | null | undefined, now: QueueSession | null) {
  let shown = false;
  try {
    const step = liveStep(before, now, runningQueues(), Date.now());
    if (step === 'end') endQueueTimer();
    if (step === 'start' && now) startQueueTimer(now);
    if (step === 'update' && now) updateQueueTimer(now);
    shown = now !== null && runningQueues() > 0;
  } catch {
    // Людина вимкнула «Живі активності» в налаштуваннях iPhone: таймер у застосунку працює й без них.
  }
  useLockScreen.setState({ timer: shown });
}

/** Тримає віджет і таймер у парі з даними. Один раз у корені застосунку. */
export function useWidgetSync() {
  const today = useToday();
  const ready = useStore((s) => s.ready);
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const activeId = useStore((s) => s.activeId);
  const sample = useStore((s) => s.settings.sample);
  const embroidery = useStore((s) => s.settings.embroidery);
  const plus = usePlus();
  const queue = useStore((s) => s.queue);
  const before = useRef<QueueSession | null | undefined>(undefined);

  useEffect(() => {
    if (!WIDGETS || !ready) return;
    const timer = setTimeout(
      () => showDays(widgetTimeline({ trips, travelers, activeId }, today, AHEAD, sample), { plus, style: styleOf(embroidery) }),
      400,
    );
    return () => clearTimeout(timer);
  }, [ready, trips, travelers, activeId, sample, today, plus, embroidery]);

  useEffect(() => {
    if (WIDGETS && ready) offerPeople(whoseDays(sample ? [] : travelers));
  }, [ready, travelers, sample]);

  useEffect(() => {
    if (!WIDGETS || !ready) return;
    follow(before.current, queue);
    before.current = queue;
  }, [ready, queue]);

  useEffect(() => {
    if (!WIDGETS) return;
    // Після паузи рівень черги міг змінитись, а таймер міг лишитись від минулого разу.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && useStore.getState().ready) follow(undefined, useStore.getState().queue);
    });
    return () => subscription.remove();
  }, []);
}
