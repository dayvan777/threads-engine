import { type RefObject, useEffect } from 'react';

type Scrollable = { getScrollableNode?: () => HTMLElement };

/** Дозволяє тягнути горизонтальний список мишею, як пальцем. */
export function useDragScroll(ref: RefObject<unknown>, onStart?: () => void) {
  useEffect(() => {
    const target = ref.current as (Scrollable & HTMLElement) | null;
    const node = target?.getScrollableNode?.() ?? target;
    if (!node) return;
    let from: { x: number; left: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      from = { x: e.clientX, left: node.scrollLeft };
      onStart?.();
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      e.preventDefault();
      node.scrollLeft = from.left - (e.clientX - from.x);
    };
    const up = () => {
      from = null;
    };
    node.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      node.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [ref, onStart]);
}
