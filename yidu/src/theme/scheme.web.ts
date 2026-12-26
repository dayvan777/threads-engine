import { useSyncExternalStore } from 'react';
import type { Theme } from './tokens';

/** На вебі сторінку можуть вбудувати з власною темою: data-theme на <html> важливіший за систему. */
const read = (): 'light' | 'dark' => {
  const forced = document.documentElement.dataset.theme;
  if (forced === 'dark' || forced === 'light') return forced;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const subscribe = (notify: () => void) => {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const observer = new MutationObserver(notify);
  media.addEventListener('change', notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => {
    media.removeEventListener('change', notify);
    observer.disconnect();
  };
};

export const useSystemScheme = () => useSyncExternalStore(subscribe, read, () => 'light' as const);

/** CSS у public/index.html нічого не знає про тему, вибрану в самому застосунку. Розповідаємо. */
export function paintShell(theme: Theme): void {
  const { style } = document.documentElement;
  style.setProperty('--ink', theme.ink);
  style.setProperty('--paper', theme.paper);
  style.colorScheme = theme.dark ? 'dark' : 'light';
}
