import { country } from '@/data/countries';
import { crossing } from '@/data/crossings';
import type { Day } from '@/lib/dates';
import { crossingNow, type Data } from './changes';

/** Рядок меню, яке iOS показує на довгому дотику до іконки. */
export type Shortcut = {
  id: 'plan' | 'line' | 'stamp' | 'share';
  title: string;
  subtitle?: string;
  icon: `symbol:${string}`;
  href: string;
};

type State = Pick<Data, 'trips' | 'travelers' | 'activeId' | 'queue'> & { onboarded: boolean };

/** Чотири найпотрібніші дії: iOS більше не показує. Чисел тут немає, бо меню живе й тоді, коли застосунок закрито. */
export function shortcutsFor({ onboarded, queue, ...data }: State, today: Day): Shortcut[] {
  const me = data.travelers.find((t) => t.id === data.activeId) ?? data.travelers[0];
  if (!onboarded || !me) return [];
  const { kind, country: code } = crossingNow(data, me, today);
  return [
    { id: 'plan', title: 'Чи можна їхати?', icon: 'symbol:calendar', href: '/plan' },
    queue
      ? { id: 'line', title: 'Мій таймер черги', subtitle: crossing(queue.crossingId)?.ua, icon: 'symbol:timer', href: '/queue' }
      : { id: 'line', title: 'Черга на кордоні', icon: 'symbol:clock', href: '/border' },
    {
      id: 'stamp',
      title: kind === 'out' ? 'Відмітити виїзд' : "Відмітити в'їзд",
      ...(code && { subtitle: country(code).name }),
      icon: 'symbol:checkmark.seal',
      href: `/stamp?kind=${kind}`,
    },
    { id: 'share', title: 'Показати дні своїм', icon: 'symbol:square.and.arrow.up', href: '/share?what=days' },
  ];
}
