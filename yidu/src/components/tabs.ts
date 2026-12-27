import type { FeltName } from '@/art/icons';

export type TabName = 'index' | 'plan' | 'border' | 'passport' | 'guide';

export const TABS: { name: TabName; href: '/' | '/plan' | '/border' | '/passport' | '/guide'; label: string; felt: FeltName }[] = [
  { name: 'index', href: '/', label: 'Дні', felt: 'days' },
  { name: 'plan', href: '/plan', label: 'План', felt: 'plan' },
  { name: 'border', href: '/border', label: 'Кордон', felt: 'border' },
  { name: 'passport', href: '/passport', label: 'Паспорт', felt: 'passport' },
  { name: 'guide', href: '/guide', label: 'Гід', felt: 'guide' },
];
