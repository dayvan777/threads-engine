import type { ReactNode } from 'react';

type At = { currentTarget: unknown };

export type Tip = {
  /** Події, які показують і ховають підказку. */
  on: { onMouseEnter?: (e: At) => void; onMouseLeave?: () => void; onFocus?: (e: At) => void; onBlur?: () => void };
  hide: () => void;
  bubble: ReactNode;
};

const NONE: Tip = { on: {}, hide: () => {}, bubble: null };

/** На iPhone миші немає, а назву кнопки читає VoiceOver. Підказка живе лише на вебі. */
export const useTip = (_label?: string, _keys?: string): Tip => NONE;
