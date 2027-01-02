import { type Day, toDay } from '@/lib/dates';
import type { Data } from './changes';
import { overview } from './travel';

/** Apple показує своє вікно щонайбільше тричі на рік. Ми питаємо ще рідше. */
const PAUSE = 120;

/**
 * Чи це та мить, коли доречно спитати про відгук: люди щойно повернулись, устигли вчасно і їздять із нами не вперше.
 * `back`: хто повернувся.
 */
export function happyEnd({ trips, travelers, settings }: Data, back: readonly string[], today: Day): boolean {
  if (settings.sample || (settings.reviewAsked !== null && today - toDay(settings.reviewAsked) < PAUSE)) return false;
  const done = trips.filter((t) => t.end !== null && toDay(t.end) <= today);
  return done.length > 1 && travelers.filter((t) => back.includes(t.id)).every((t) => overview(trips, t, today, today).state !== 'stop');
}
