import type { QueueSession } from '@/domain/changes';
import type { WidgetEntry } from '@/domain/widget';

/** Сторінка в браузері не має ні віджетів, ні заблокованого екрана. */
export const WIDGETS: boolean = false;
export const showDays = (_: WidgetEntry[]): void => {};
export const runningQueues = (): number => 0;
export const startQueueTimer = (_: QueueSession): void => {};
export const updateQueueTimer = (_: QueueSession): void => {};
export const endQueueTimer = (): void => {};
