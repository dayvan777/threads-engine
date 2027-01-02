import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import type { CountryCode } from '@/data/countries';
import { type Depth, SINCE } from '@/domain/stays';
import { type Fault, readTimeline, type Timeline } from '@/domain/timeline';
import { BEFORE, BLINK, LANDING } from '@/features/found/pace';
import type { Day } from '@/lib/dates';
import type { Picked } from '@/lib/timeline-file';

type State =
  | { stage: 'start' }
  | { stage: 'search'; done: number; day: Day | null; lands: readonly CountryCode[] }
  | { stage: 'result'; timeline: Timeline }
  /** `shut`: система файла не віддала. */
  | { stage: 'fault'; fault: Fault | 'shut' };

/** Вибір файла, хід читання, скасування. Дочитали чи кинули на півдорозі, а файл одразу закрито. */
export function useFile(today: Day, depth: Depth) {
  const calm = useReducedMotion();
  const [state, setState] = useState<State>({ stage: 'start' });
  const run = useRef<AbortController | null>(null);
  // Пішли з екрана: читати далі нема для кого.
  useEffect(() => () => run.current?.abort(), []);

  const read = async (pick: () => Promise<Picked | null>, chunk?: number) => {
    run.current?.abort();
    const mine = new AbortController();
    run.current = mine;
    const show = (next: State) => {
      if (!mine.signal.aborted) setState(next);
    };
    let next: State;
    let file: Picked | null = null;
    try {
      file = await pick();
      if (!file || mine.signal.aborted) return;
      show({ stage: 'search', done: 0, day: null, lands: [] });
      let told = 0;
      let met = 0;
      const timeline = await readTimeline(file, {
        since: SINCE[depth](today) - BEFORE,
        today,
        signal: mine.signal,
        chunk,
        onStep({ done, day, lands }) {
          if (lands.length === met && done < 1 && Date.now() - told < BLINK) return;
          told = Date.now();
          met = lands.length;
          show({ stage: 'search', done, day, lands });
        },
      });
      next = 'fault' in timeline ? { stage: 'fault', ...timeline } : { stage: 'result', timeline };
    } catch {
      next = { stage: 'fault', fault: 'shut' };
    } finally {
      file?.close();
    }
    if (next.stage === 'result' && !calm) await new Promise((landed) => setTimeout(landed, LANDING));
    show(next);
  };

  return {
    state,
    read,
    /** Скасувати читання або повернутись до пояснень. */
    reset() {
      run.current?.abort();
      setState({ stage: 'start' });
    },
  };
}
