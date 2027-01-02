import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { byKeyboard } from '@/lib/focus';
import { radius, time, useTheme } from '@/theme';
import { T } from './text';
import type { Tip } from './tip';

/** Скільки миша має постояти, щоб це було питання, а не проїзд повз. */
const WAIT = 400;
/** Час, щоб перевести мишу з кнопки на саму підказку. */
const GRACE = 120;
const GAP = 8;

type Spot = { top: number; bottom: number; middle: number };

const hovers = () => window.matchMedia('(hover: hover)').matches;

/** Назва кнопки-іконки біля миші або фокуса клавіатури. На дотик пальцем не з'являється. */
export function useTip(label?: string, keys?: string): Tip {
  const [spot, setSpot] = useState<Spot | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const later = (ms: number, then: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(then, ms);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setSpot(null);
  };
  const show = (node: unknown, ms: number) =>
    later(ms, () => {
      const box = (node as Element).getBoundingClientRect();
      setSpot({ top: box.top, bottom: box.bottom, middle: box.left + box.width / 2 });
    });

  useEffect(() => () => clearTimeout(timer.current), []);
  const shown = spot !== null;
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSpot(null);
    const onScroll = () => setSpot(null);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [shown]);

  if (!label) return { on: {}, hide, bubble: null };
  return {
    on: {
      onMouseEnter: (e) => hovers() && show(e.currentTarget, WAIT),
      onMouseLeave: () => later(shown ? GRACE : 0, () => setSpot(null)),
      onFocus: (e) => byKeyboard(e.currentTarget) && show(e.currentTarget, time.tap),
      onBlur: hide,
    },
    hide,
    bubble: spot && <Bubble label={label} keys={keys} spot={spot} onStay={() => clearTimeout(timer.current)} onLeave={hide} />,
  };
}

function Bubble({
  label,
  keys,
  spot,
  onStay,
  onLeave,
}: {
  label: string;
  keys?: string;
  spot: Spot;
  onStay: () => void;
  onLeave: () => void;
}) {
  const theme = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const { width, height } = ref.current.getBoundingClientRect();
    const above = spot.top - GAP - height;
    setAt({
      left: Math.max(GAP, Math.min(spot.middle - width / 2, window.innerWidth - width - GAP)),
      top: above >= GAP ? above : spot.bottom + GAP,
    });
  }, [spot]);
  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      onMouseEnter={onStay}
      onMouseLeave={onLeave}
      style={{
        position: 'fixed',
        zIndex: 100,
        left: at?.left ?? 0,
        top: at?.top ?? 0,
        opacity: at ? 1 : 0,
        transition: `opacity ${time.tap}ms ease-out`,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 10px',
        borderRadius: radius.s,
        backgroundColor: theme.ink,
        whiteSpace: 'nowrap',
      }}
    >
      <T v="smallStrong" color={theme.card}>
        {label}
      </T>
      {keys && (
        <T v="meta" color={theme.card} style={{ opacity: 0.72 }}>
          {keys}
        </T>
      )}
    </div>,
    document.body,
  );
}
