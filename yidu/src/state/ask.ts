import { create } from 'zustand';
import type { Ask } from '@/domain/fences';

/** Питання про кордон, на яке ще не відповіли. Лежить разом із зонами, а тут його копія для екрана. */
export const useAsk = create<{ ask: Ask | null }>(() => ({ ask: null }));
