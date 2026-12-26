import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { type Day, today } from '@/lib/dates';
import type { Traveler } from '@/domain/travel';
import { useStore } from './store';

/** Поточна дата. Оновлюється, коли людина повертається в застосунок або настає північ. */
export function useToday(): Day {
  const [day, setDay] = useState(() => today());
  useEffect(() => {
    const check = () => setDay(today());
    const timer = setInterval(check, 30_000);
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return day;
}

/** Поточний час із заданим кроком, для таймерів і прогнозів. */
export function useNow(stepMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), stepMs);
    return () => clearInterval(timer);
  }, [stepMs]);
  return now;
}

const nobody: Traveler = { id: '', name: '', child: false, status: { kind: 'visaFree' }, passport: {} };

export const useActive = (): Traveler =>
  useStore((s) => s.travelers.find((t) => t.id === s.activeId) ?? s.travelers[0] ?? nobody);
