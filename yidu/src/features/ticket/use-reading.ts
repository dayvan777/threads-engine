import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { belongs, draftOf, readTicket, type Ticket } from '@/domain/ticket';
import type { Edits } from '@/domain/ticket-plan';
import type { Day } from '@/lib/dates';
import { dropIncoming, type Paper } from '@/lib/papers';
import { useInbox } from '@/state/inbox';
import { exampleText } from './example';
import { type Read, readPapers, type Trouble } from './read';

type State = {
  stage: 'start' | 'reading' | 'ready' | 'failed';
  /**
   * Тексти прочитаних квитків. Живуть лише в пам'яті й лише поки відкрито екран, щоб до квитка туди можна було
   * додати квиток назад. У чернетки не йдуть свідомо: там імена й номери.
   */
  documents: string[][];
  /** Чому не вийшло. Після вдалого читання: що було не так з одним із файлів. */
  failed: Trouble | null;
  /** До прочитаного шукаємо ще квиток назад. */
  second: boolean;
  example: boolean;
  edits: Edits;
};
const NEW: State = { stage: 'start', documents: [], failed: null, second: false, example: false, edits: {} };

/** PDF читається миттєво. Щоб екран не блимнув, Клек встигає зробити кілька кроків. */
const WALK = 700;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

const together = (one: string[][], more: string[][], today: Day) => {
  const [a, b] = [readTicket(one, today), readTicket(more, today)];
  return a !== null && b !== null && belongs(draftOf(a), draftOf(b));
};

/** Від файла чи тексту до прочитаного квитка. Файл, яким поділилися, забираємо звідси ж. */
export function useReading(today: Day) {
  const calm = useReducedMotion();
  const shared = useInbox((s) => s.papers);
  const [state, setState] = useState<State>(() => (shared.length ? { ...NEW, stage: 'reading' } : NEW));
  const alive = useRef(true);
  const taken = useRef<Paper[] | null>(null);
  /** Системне вікно вибору вже відкрито: друге поверх нього телефон не покаже. */
  const picking = useRef(false);

  const settle = ({ documents, failed }: Read) =>
    setState((s) => {
      if (!documents.length) return { ...s, stage: 'failed', failed: failed ?? 'none' };
      const join = !s.example && s.documents.length > 0 && (s.second || together(s.documents, documents, today));
      const { who, country, transport } = s.edits;
      return {
        ...NEW,
        stage: 'ready',
        failed,
        documents: join ? [...s.documents, ...documents] : documents,
        edits: join ? { ...(who && { who }), ...(country && { country }), ...(transport && { transport }) } : {},
      };
    });
  const read = async (papers: readonly Paper[], after?: () => void) => {
    setState((s) => ({ ...s, stage: 'reading' }));
    const [found] = await Promise.all([readPapers(papers, today).finally(after), pause(calm ? 0 : WALK)]);
    if (alive.current) settle(found);
  };

  useEffect(() => {
    alive.current = true;
    useInbox.setState({ open: true });
    return () => {
      alive.current = false;
      useInbox.setState({ open: false });
    };
  }, []);
  /** Читаємо раз на кожен отриманий набір. Стираємо аж після читання: разом із записом зникають і самі файли. */
  const take = useEffectEvent((papers: Paper[]) => {
    if (!papers.length || taken.current === papers) return;
    taken.current = papers;
    void read(papers, () => {
      dropIncoming();
      useInbox.setState({ papers: [] });
    });
  });
  useEffect(() => take(shared), [shared]);

  const { documents } = state;
  const ticket = useMemo((): Ticket | null => (documents.length ? readTicket(documents, today) : null), [documents, today]);
  return {
    ...state,
    ticket,
    /** Системне вікно вибору. Передумали: лишаємось, де були. */
    choose: async (pick: () => Promise<Paper[]>) => {
      if (picking.current) return;
      picking.current = true;
      try {
        const papers = await pick();
        if (papers.length && alive.current) await read(papers);
      } catch {
        if (alive.current) settle({ documents: [], failed: 'broken' });
      } finally {
        picking.current = false;
      }
    },
    /** false: дороги в тексті немає. */
    paste: (text: string): boolean => {
      const good = readTicket([text], today) !== null;
      if (good) settle({ documents: [[text]], failed: null });
      return good;
    },
    showExample: () => setState({ ...NEW, stage: 'ready', example: true, documents: [[exampleText(today)]] }),
    edit: (patch: Edits) => setState((s) => ({ ...s, edits: { ...s.edits, ...patch } })),
    addBack: () => setState((s) => ({ ...s, stage: 'start', second: true })),
    /** До вже прочитаного, а якщо його немає, то до вибору. */
    back: () => setState((s) => (s.documents.length ? { ...s, stage: 'ready', second: false, failed: null } : NEW)),
    again: () => setState(NEW),
  };
}
export type Reading = ReturnType<typeof useReading>;
