import type { Reminder } from '@/domain/reminders';

export type Access = 'granted' | 'denied' | 'ask';

/** Сторінка не може нагадати, коли її закрито, тому не вдаємо, що може. */
export const NOTIFY = false;
export const getAccess = async (): Promise<Access> => 'denied';
export const askAccess = async (): Promise<Access> => 'denied';
type Note = { id: string; title: string; body: string; href: string };
export const schedule = async (_: Reminder[], __?: string): Promise<void> => {};
export const notifyNow = async (_: Note): Promise<void> => {};
export const notifyAt = async (_: Note, __: number): Promise<void> => {};
export const withdraw = async (_: string): Promise<void> => {};
export const onOpen =
  (_: (href: string) => void): (() => void) =>
  () => {};
