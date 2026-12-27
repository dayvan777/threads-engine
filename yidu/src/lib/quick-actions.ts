import * as QuickActions from 'expo-quick-actions';
import type { Shortcut } from '@/domain/shortcuts';

/** Меню на довгому дотику до іконки. У браузері й Expo Go його немає, і тоді нічого не стається. */
export const setShortcuts = (list: Shortcut[]): Promise<void> =>
  QuickActions.setItems(list.map(({ id, title, subtitle, icon }) => ({ id, title, subtitle, icon }))).catch(() => {});

let fresh = true;

/** Дотик до швидкої дії. Ту, якою запустили застосунок, iOS памʼятає, поки він живе, а виконати її треба один раз. */
export function onShortcut(run: (id: string) => void): () => void {
  const first = fresh ? QuickActions.initial : undefined;
  fresh = false;
  if (first) run(first.id);
  const subscription = QuickActions.addListener(({ id }) => run(id));
  return () => subscription.remove();
}
