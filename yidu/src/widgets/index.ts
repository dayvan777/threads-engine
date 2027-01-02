import { requireOptionalNativeModule } from 'expo';
import { Dimensions } from 'react-native';
import type { Style } from '@/data/embroidery';
import type { QueueSession } from '@/domain/changes';
import { queueActivity, type WidgetEntry, type whoseDays, widgetFit } from '@/domain/widget';
import { at } from '@/lib/dates';
import type { DaysProps } from './place';
import { clothOf } from './skins';

/** У Expo Go цього модуля немає: там застосунок працює без віджета й таймера на заблокованому екрані. */
export const WIDGETS: boolean = requireOptionalNativeModule('ExpoWidgets') !== null;

const days = () => require('./days') as typeof import('./days');
const timer = () => (require('./queue') as typeof import('./queue')).queueTimer;

/** Обидва віджети показують ті самі дні. Чиї саме й у якому вигляді, другий питає в людини сам. */
export function showDays(entries: WidgetEntry[], { plus, style }: { plus: boolean; style: Style }): void {
  if (!WIDGETS) return;
  const { daysWidget, personWidget, invitation } = days();
  const kit = { plus, cloth: clothOf(style), ...widgetFit(Dimensions.get('screen')) };
  for (const widget of [daysWidget, personWidget]) {
    if (entries.length === 0) widget.updateSnapshot({ ...invitation, ...kit });
    else
      widget.updateTimeline(
        entries.map(({ day, props }, i): { date: Date; props: DaysProps } => ({
          date: i === 0 ? new Date() : at(day),
          props: { ...props, ...kit },
        })),
      );
  }
}

/** Кого можна вибрати в «Редагувати віджет». */
export function offerPeople(options: ReturnType<typeof whoseDays>): void {
  if (WIDGETS) days().personWidget.setConfigurationParameterEnum('who', options);
}

export const runningQueues = (): number => (WIDGETS ? timer().getInstances().length : 0);

const payload = (queue: QueueSession) => {
  const { props, staleAt } = queueActivity(queue, Date.now());
  return { props, stale: staleAt === undefined ? undefined : new Date(staleAt) };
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
