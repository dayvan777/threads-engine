import { useEffect } from 'react';
import { create } from 'zustand';
import { readIcon, type Worn } from '@/data/app-icons';
import { currentIcon, ICONS, wearIcon } from '@/lib/app-icon';

/** Яка іконка стоїть на телефоні. Памʼятає це iOS, а не ми. */
const useIconStore = create<{ worn: string | null }>(() => ({ worn: null }));

const look = () =>
  currentIcon().then(
    (worn) => useIconStore.setState({ worn }),
    () => {},
  );

/** Імʼя поставленої іконки: null, коли стоїть головна. */
export function useWornIcon(): string | null {
  useEffect(() => {
    if (ICONS) void look();
  }, []);
  return useIconStore((s) => s.worn);
}

export const useWorn = (): Worn => readIcon(useWornIcon());

/** Чи вдалося поставити. */
export async function wear(name: string | null): Promise<boolean> {
  try {
    useIconStore.setState({ worn: await wearIcon(name) });
    return true;
  } catch {
    return false;
  }
}
