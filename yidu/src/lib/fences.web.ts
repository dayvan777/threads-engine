import type { Place } from '@/domain/scan';

/** Закрита сторінка не знає, де телефон, і ми не вдаємо, що знає. */
export const FENCES = false;
export type Leave = 'ask' | 'use' | 'rough' | 'always' | 'denied';
export const setZones = async (_: string[]): Promise<boolean> => true;
export const lastPlace = async (): Promise<Place | null> => null;
export const getLeave = async (): Promise<Leave> => 'denied';
export const askUse = async (): Promise<Leave> => 'denied';
export const askAlways = async (): Promise<Leave> => 'denied';
