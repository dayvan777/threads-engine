import { type Href, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { type Shortcut, shortcutsFor } from '@/domain/shortcuts';
import { today } from '@/lib/dates';
import { onShortcut, setShortcuts } from '@/lib/quick-actions';
import { useToday } from './hooks';
import { useStore } from './store';

/**
 * Швидкі дії на іконці: тримає меню в парі з поїздками й відкриває потрібний екран.
 * Викликати там, де екрани вже намальовано, інакше після холодного старту роутеру ще нема куди йти.
 */
export function useShortcuts() {
  const day = useToday();
  const menu = useStore((s) => JSON.stringify(shortcutsFor(s, day)));
  useEffect(() => {
    void setShortcuts(JSON.parse(menu) as Shortcut[]);
  }, [menu]);

  const { navigate, dismissAll, canDismiss } = useRouter();
  useEffect(
    () =>
      onShortcut((id) => {
        // Меню могли показати вчора, тому куди вести, вирішуємо зараз. До знайомства меню порожнє, і дія нічого не робить.
        const action = shortcutsFor(useStore.getState(), today()).find((s) => s.id === id);
        if (!action) return;
        if (canDismiss()) dismissAll();
        navigate(action.href as Href);
      }),
    [navigate, dismissAll, canDismiss],
  );
}
