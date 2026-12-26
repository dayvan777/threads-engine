import { requireOptionalNativeModule } from 'expo';
import type { QueueSession } from '@/domain/changes';
import { queueActivity, type WidgetEntry } from '@/domain/widget';
import { at } from '@/lib/dates';
import { islandTone, tonesOf } from './colors';

/** У Expo Go цього модуля немає: там застосунок працює без віджета й таймера на заблокованому екрані. */
export const WIDGETS: boolean = requireOptionalNativeModule('ExpoWidgets') !== null;

const days = () => (require('./days') as typeof import('./days'));
const timer = () => (require('./queue') as typeof import('./queue')).queueTimer;

export function showDays(entries: WidgetEntry[]): void {
  if (!WIDGETS) return;
  const { daysWidget, invitation } = days();
  if (entries.length === 0) return daysWidget.updateSnapshot(invitation);
  daysWidget.updateTimeline(
    entries.map(({ day, props }, i) => ({ date: i === 0 ? new Date() : at(day), props: { ...props, tones: tonesOf(props.state) } })),
  );
}

export const runningQueues = (): number => (WIDGETS ? timer().getInstances().length : 0);

const payload = (queue: QueueSession) => {
  const { props, staleAt } = queueActivity(queue, Date.now());
  return {
    props: {
      ...props,
      tones: { go: tonesOf('go'), warn: tonesOf('warn'), stop: tonesOf('stop') },
      island: { go: islandTone('go'), warn: islandTone('warn'), stop: islandTone('stop') },
    },
    stale: staleAt === undefined ? undefined : new Date(staleAt),
  };
};

export function startQueueTimer(queue: QueueSession): void {
  const { props, stale } = payload(queue);
  timer().start(props, 'yidu:///queue', stale);
}

export function updateQueueTimer(queue: QueueSession): void {
  const { props, stale } = payload(queue);
  for (const one of timer().getInstances()) void one.update(props, stale).catch(() => {});
}

export function endQueueTimer(): void {
  for (const one of timer().getInstances()) void one.end('immediate').catch(() => {});
}
