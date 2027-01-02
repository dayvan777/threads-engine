/** Закрита сторінка не знає, де телефон, і ми не вдаємо, що знає. */
export const FENCES = false;
export type Leave = 'ask' | 'use' | 'rough' | 'always' | 'denied';
export const watch = async (_: boolean): Promise<string[] | null> => [];
export const forget = async (): Promise<void> => {};
export const dismiss = async (): Promise<void> => {};
export const getLeave = async (): Promise<Leave> => 'denied';
export const askUse = async (): Promise<Leave> => 'denied';
export const askAlways = async (): Promise<Leave> => 'denied';
