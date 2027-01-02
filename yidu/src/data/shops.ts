/**
 * Де оформити те, що є у зборах. Поки договорів із цими сайтами немає, посилання звичайні й Їду нічого не дають.
 * Партнерську адресу кладемо у змінну збірки, і тоді рядок сам каже, що посилання партнерське.
 */
export type ShopId = 'insurance' | 'green-card' | 'bus';
export type Shop = { label: string; url: string; /** Їду отримує відсоток, коли за цим посиланням щось купили. */ paid: boolean };

const SHOPS: Record<ShopId, { label: string; url: string; partner?: string }> = {
  insurance: {
    label: 'Порівняти страховки на hotline.finance',
    url: 'https://hotline.finance/ua/insurance-travel',
    partner: process.env.EXPO_PUBLIC_YIDU_INSURANCE,
  },
  'green-card': {
    label: 'Порівняти ціни на hotline.finance',
    url: 'https://hotline.finance/ua/green-card',
    partner: process.env.EXPO_PUBLIC_YIDU_GREEN_CARD,
  },
  bus: { label: 'Знайти рейс на INFOBUS', url: 'https://infobus.eu/', partner: process.env.EXPO_PUBLIC_YIDU_BUS },
};

/** Чесно про гроші: цей рядок стоїть біля кожного партнерського посилання. */
export const PAID_NOTE = 'Партнерське посилання: ціна для тебе та сама, а Їду отримає відсоток.';

export function shop(id: ShopId): Shop {
  const { label, url, partner } = SHOPS[id];
  const paid = partner?.startsWith('https://') ?? false;
  return { label, url: paid ? partner! : url, paid };
}
