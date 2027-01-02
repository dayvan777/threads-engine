import type { Reminder } from '@/domain/reminders';

export type Access = 'granted' | 'denied' | 'ask';

/** Сторінка не може нагадати, коли її закрито, тому не вдаємо, що може. */
export const NOTIFY = false;
export const getAccess = async (): Promise<Access> => 'denied';
export const askAccess = async (): Promise<Access> => 'denied';
export const schedule = async (_: Reminder[]): Promise<void> => {};
export const notifyNow = async (_: { id: string; title: string; body: string; href: string }): Promise<void> => {};
export const onOpen =
  (_: (href: string) => void): (() => void) =>
  () => {};
