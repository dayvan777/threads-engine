import { create } from 'zustand';

/** «Їду Плюс». Куплене зберігає App Store, а не ми: застосунок лише питає його під час запуску. */
type Plus = { active: boolean };

export const usePlusStore = create<Plus>(() => ({ active: false }));
export const usePlus = (): boolean => usePlusStore((s) => s.active);
