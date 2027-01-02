import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import type { CountryCode } from '@/data/countries';
import { scan } from '@/domain/scan';
import { type Depth, type Shot, SINCE } from '@/domain/stays';
import type { Traveler, Trip } from '@/domain/travel';
import { countryAt } from '@/domain/where';
import type { Day } from '@/lib/dates';
import { askPhotos, phoneLibrary, pickPhotos } from '@/lib/photos';
import { exampleLibrary, exampleShots } from './example';

type State = {
  stage: 'start' | 'search' | 'result' | 'denied' | 'broken';
  depth: Depth;
  shots: Shot[];
  /** Країни в тому порядку, у якому знайшлись. */
  lands: CountryCode[];
  /** До якого дня вже дійшли. */
  day: Day;
  done: number;
  /** Видно лише вибрані знімки. */
  limited: boolean;
};

/** Поїздка могла початись до потрібного нам часу: зазираємо ще на місяць, щоб знайти її справжній перший день. */
const BEFORE = 30;
/** Останній нашивці треба впасти, перш ніж показати результат. */
const LANDING = 900;
/** Екран не встигає за телефоном: досить дванадцяти змін за секунду. */
const BLINK = 80;
/** Скільки триває вигаданий пошук. Без руху чекати нема чого. */
const PACE: Record<Depth, number> = { count: 640, europe: 190 };

/** Пошук поїздок у знімках: дозвіл, хід, зупинка. `example`: шукати у вигаданих знімках цих людей. */
export function useSearch(today: Day, example: { trips: readonly Trip[]; me: Traveler } | null) {
  const calm = useReducedMotion();
  const [state, setState] = useState<State>({ stage: 'start', depth: 'count', shots: [], lands: [], day: today, done: 0, limited: false });
  const run = useRef<AbortController | null>(null);
  const waiting = useRef<(() => void) | null>(null);
  const trips = example?.trips;
  const me = example?.me;
  const invented = useMemo(() => (trips && me ? exampleShots(trips, me, today) : null), [trips, me, today]);

  // Пішли з екрана: пошук далі не потрібен.
  useEffect(
    () => () => {
      run.current?.abort();
      run.current = null;
      waiting.current?.();
    },
    [],
  );

  const start = async (depth: Depth = state.depth) => {
    run.current?.abort();
    const mine = new AbortController();
    run.current = mine;
    let limited = false;
    if (!invented) {
      const access = await askPhotos();
      if (run.current !== mine) return;
      if (access === 'denied' || access === 'ask') return setState((s) => ({ ...s, stage: 'denied', depth }));
      limited = access === 'limited';
    }
    setState({ stage: 'search', depth, shots: [], lands: [], day: today, done: 0, limited });
    const met = new Set<CountryCode>();
    let told = 0;
    try {
      const shots = await scan(invented ? exampleLibrary(invented, calm ? 0 : PACE[depth]) : phoneLibrary, {
        since: SINCE[depth](today) - BEFORE,
        today,
        signal: mine.signal,
        onStep: ({ day, done, shots }) => {
          const fresh = shots.flatMap((s) => {
            const code = countryAt(s.lat, s.lon);
            if (!code || code === 'UA' || met.has(code)) return [];
            met.add(code);
            return [code];
          });
          if (fresh.length === 0 && done < 1 && Date.now() - told < BLINK) return;
          told = Date.now();
          if (run.current === mine)
            setState((s) => ({ ...s, day: Math.min(day, today), done, lands: fresh.length ? [...s.lands, ...fresh] : s.lands }));
        },
      });
      if (!calm) await new Promise((next) => setTimeout(next, LANDING));
      if (run.current === mine) setState((s) => ({ ...s, stage: 'result', shots }));
    } catch {
      if (run.current === mine) setState((s) => ({ ...s, stage: 'broken' }));
    }
  };

  return {
    ...state,
    start,
    /** Досить: лишаємо те, що вже знайшлось. */
    stop: () => run.current?.abort(),
    setDepth: (depth: Depth) => setState((s) => ({ ...s, depth })),
    /** Відкрити застосунку більше знімків і пошукати ще раз. */
    pickMore: () => {
      waiting.current?.();
      waiting.current = pickPhotos(() => void start());
    },
  };
}
