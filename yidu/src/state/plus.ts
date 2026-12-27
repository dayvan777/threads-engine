import { useEffect } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { isPlus, type Offer, type Owned, type PlanId, renewalOf } from '@/domain/shop';
import { type Buy, buy, offers, owned, restore, SHOP, watch } from '@/lib/shop';
import { storage } from '@/lib/storage';

/** «Їду Плюс». Куплене зберігає App Store, а не ми: застосунок лише питає його й пам'ятає останню відповідь. */
type Plus = {
  active: boolean;
  offers: Offer[];
  status: 'idle' | 'loading' | 'ready' | 'failed';
  /** Нагадати за два дні до першого списання. */
  remind: boolean;
  renewal: ReturnType<typeof renewalOf>;
};

export const usePlusStore = create<Plus>(() => ({ active: false, offers: [], status: 'idle', remind: true, renewal: null }));
export const usePlus = (): boolean => usePlusStore((s) => s.active);

const KEY = 'yidu-plus';
const keep = () => {
  const { active, remind } = usePlusStore.getState();
  // Не вийшло записати: наступного разу спитаємо App Store ще раз.
  storage.setItem(KEY, JSON.stringify({ active, remind })).catch(() => {});
};

const learn = (list: Owned[]) => {
  const now = Date.now();
  usePlusStore.setState({ active: isPlus(list, now), renewal: renewalOf(list, now) });
  keep();
};

/** Остання відома відповідь: видно одразу після запуску, ще до App Store. */
export async function wakePlus(): Promise<void> {
  if (!SHOP) return;
  try {
    const saved: unknown = JSON.parse((await storage.getItem(KEY)) ?? 'null');
    if (typeof saved !== 'object' || saved === null) return;
    const { active, remind } = saved as Record<string, unknown>;
    usePlusStore.setState({ active: active === true, remind: remind !== false });
  } catch {
    // Пошкоджений запис нічого не вирішує: далі скаже App Store.
  }
}

export async function syncPlus(): Promise<void> {
  if (!SHOP) return;
  try {
    learn(await owned());
  } catch {
    // Немає зв'язку: лишається те, що знали.
  }
}

export async function loadOffers(): Promise<void> {
  if (usePlusStore.getState().status === 'loading') return;
  usePlusStore.setState({ status: 'loading' });
  try {
    const list = await offers();
    usePlusStore.setState({ offers: list, status: list.length ? 'ready' : 'failed' });
  } catch {
    usePlusStore.setState({ status: 'failed' });
  }
}

export async function buyPlus(id: PlanId): Promise<Buy> {
  const result = await buy(id);
  if (result !== 'bought') return result;
  // Гроші вже списано, тож відкриваємо одразу, а подробиці дочитуємо слідом.
  usePlusStore.setState({ active: true });
  keep();
  await syncPlus();
  return result;
}

export async function restorePlus(): Promise<boolean> {
  learn(await restore());
  return usePlusStore.getState().active;
}

export const setRemind = (remind: boolean) => {
  usePlusStore.setState({ remind });
  keep();
};

/** Один раз у корені застосунку: стан покупки після запуску, повернення й кожної зміни в App Store. */
export function usePlusSync() {
  useEffect(() => {
    if (!SHOP) return;
    void wakePlus().then(syncPlus);
    const stop = watch(() => void syncPlus());
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && void syncPlus());
    return () => {
      stop();
      subscription.remove();
    };
  }, []);
}
