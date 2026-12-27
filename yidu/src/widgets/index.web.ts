import type { Style } from '@/data/embroidery';
import type { QueueSession } from '@/domain/changes';
import type { WidgetEntry, whoseDays } from '@/domain/widget';

/** Сторінка в браузері не має ні віджетів, ні заблокованого екрана. */
export const WIDGETS: boolean = false;
export const showDays = (_: WidgetEntry[], __: { plus: boolean; style: Style }): void => {};
export const offerPeople = (_: ReturnType<typeof whoseDays>): void => {};
export const runningQueues = (): number => 0;
export const startQueueTimer = (_: QueueSession): void => {};
export const updateQueueTimer = (_: QueueSession): void => {};
export const endQueueTimer = (): void => {};
