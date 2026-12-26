import type { SFSymbol } from 'sf-symbols-typescript';
import type { IconName } from './icon-paths';

export type TabName = 'index' | 'plan' | 'border' | 'passport' | 'guide';

export const TABS: {
  name: TabName;
  href: '/' | '/plan' | '/border' | '/passport' | '/guide';
  label: string;
  icon: IconName;
  active: IconName;
  sf: { default: SFSymbol; selected: SFSymbol };
}[] = [
  { name: 'index', href: '/', label: 'Дні', icon: 'calendar-dots', active: 'calendar-dots-fill', sf: { default: 'calendar', selected: 'calendar' } },
  { name: 'plan', href: '/plan', label: 'План', icon: 'suitcase-rolling', active: 'suitcase-rolling-fill', sf: { default: 'suitcase', selected: 'suitcase.fill' } },
  { name: 'border', href: '/border', label: 'Кордон', icon: 'path', active: 'path-fill', sf: { default: 'signpost.right', selected: 'signpost.right.fill' } },
  { name: 'passport', href: '/passport', label: 'Паспорт', icon: 'stamp', active: 'stamp-fill', sf: { default: 'text.book.closed', selected: 'text.book.closed.fill' } },
  { name: 'guide', href: '/guide', label: 'Гід', icon: 'list-checks', active: 'list-checks-fill', sf: { default: 'checklist', selected: 'checklist' } },
];
