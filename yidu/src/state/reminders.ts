import { type Href, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { planReminders, type Reminder, renewalReminder } from '@/domain/reminders';
import { type Access, askAccess, getAccess, NOTIFY, onOpen, schedule } from '@/lib/notify';
import { useToday } from './hooks';
import { usePlusStore } from './plus';
import { useStore } from './store';

/** Чи дозволені сповіщення; null: ще не знаємо. */
export const useAccess = create<{ access: Access | null }>(() => ({ access: null }));

const refresh = () => getAccess().then((access) => useAccess.setState({ access }));

/** Питає дозвіл. Викликати лише після зрозумілої згоди людини. */
export async function allowReminders(): Promise<Access> {
  useStore.getState().set({ remindersAsked: true });
  const access = await askAccess();
  useAccess.setState({ access });
  return access;
}

/** Тримає сповіщення телефона в парі з поїздками. Один раз у корені застосунку. */
export function useReminderSync() {
  const today = useToday();
  const access = useAccess((s) => s.access);
  const ready = useStore((s) => s.ready);
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const { limitReminders: limit, passportReminders: passport, greenCard, sample } = useStore((s) => s.settings);
  // Поза покупкою це null, тож перемикач не чіпає решту нагадувань.
  const renewal = usePlusStore((s) => (s.remind ? s.renewal : null));
  const plan = useMemo(() => {
    // Вигадані люди з прикладу нікого не повинні будити.
    const own = sample ? [] : planReminders({ trips, travelers, now: today, limit, passport, greenCard });
    return JSON.stringify(renewal ? [...own, renewalReminder(renewal)] : own);
  }, [trips, travelers, today, limit, passport, greenCard, sample, renewal]);

  useEffect(() => {
    if (!NOTIFY) return;
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && void refresh());
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!NOTIFY || !ready || access !== 'granted') return;
    const timer = setTimeout(() => void schedule(JSON.parse(plan) as Reminder[]), 400);
    return () => clearTimeout(timer);
  }, [ready, plan, access]);
}

/**
 * Дотик до нагадування відкриває свій екран. Викликати там, де екрани вже намальовано:
 * якщо застосунок запустили саме цим дотиком, раніше роутеру ще нема куди покласти новий екран,
 * і він малює другий застосунок поверх першого.
 */
export function useReminderLinks() {
  const { push } = useRouter();
  useEffect(() => onOpen((href) => push(href as Href)), [push]);
}
