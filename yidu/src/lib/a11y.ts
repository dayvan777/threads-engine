import type { ViewProps } from 'react-native';

const WEB = process.env.EXPO_OS === 'web';

/** Кнопку вибрано: VoiceOver каже «вибрано», у браузері це натиснута кнопка. */
export const pressed = (on: boolean) => (WEB ? { 'aria-pressed': on } : { 'aria-selected': on }) as ViewProps;

/** Рядок, вміст якого відкрито поруч. */
export const current = (on: boolean) => (WEB ? { 'aria-current': on ? 'true' : undefined } : { 'aria-selected': on }) as ViewProps;

type Slider = {
  label: string;
  /** Що сказати про поточне значення. */
  text: string;
  now: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Крок для PageUp і PageDown. */
  page: number;
  /** Куди повертає Home. */
  home: number;
};

/** Повзунок: VoiceOver рухає його змахом, клавіатура стрілками. */
export function slider({ label, text, now, min, max, onChange, page, home }: Slider): ViewProps {
  const go = (value: number) => onChange(Math.min(max, Math.max(min, value)));
  const keys: Record<string, number> = { ArrowLeft: now - 1, ArrowRight: now + 1, PageUp: now - page, PageDown: now + page, Home: home };
  const web = {
    tabIndex: 0,
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      if (!(e.key in keys)) return;
      e.preventDefault();
      go(keys[e.key]);
    },
  };
  return {
    accessible: true,
    accessibilityRole: 'adjustable',
    accessibilityLabel: label,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': now,
    'aria-valuetext': text,
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
    onAccessibilityAction: (e) => go(now + (e.nativeEvent.actionName === 'increment' ? 1 : -1)),
    ...((WEB ? web : null) as object),
  };
}
