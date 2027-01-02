import { country, type CountryCode } from '@/data/countries';
import type { ArticleId } from '@/data/guide';
import type { ShopId } from '@/data/shops';
import { type ISODate, toDay } from '@/lib/dates';
import { dayMonthYear } from '@/lib/uk';
import { covers } from './green-card';
import { checkPassport, permitsOn, type Traveler, type Trip, tripStart } from './travel';

/** Коли про це думати: за тижні до поїздки, напередодні чи вже на кордоні. */
export type When = 'ahead' | 'bag' | 'border';

export type CheckItem = {
  /** Незмінний: за ним зберігаються відмітки. */
  id: string;
  when: When;
  title: string;
  hint?: string;
  /** Проблема, яку видно з даних уже зараз. */
  alert?: string;
  article?: ArticleId;
  /** Де це оформити. */
  shop?: ShopId;
  /** Має строк, який можна записати, щоб про нього нагадали. */
  term?: boolean;
};

/** Скільки грошей вважають достатнім. */
const MONEY: Partial<Record<CountryCode, string>> = {
  PL: '75 злотих на день, на поїздку до 4 днів 300 злотих',
  SK: '56 євро на день',
  CZ: 'Близько 1565 крон на день',
  HU: 'Орієнтир 40 євро на день',
  RO: 'Орієнтир 50 євро на день, разом не менше 500',
};

function passportAlert(trip: Trip, people: readonly Traveler[]): string | undefined {
  const start = tripStart(trip);
  const stay = { start, end: trip.end ? toDay(trip.end) : start };
  const problems = people.flatMap((p) =>
    checkPassport(p.passport, stay).map((issue) =>
      issue.kind === 'expires'
        ? `${p.name}: паспорт має діяти щонайменше до ${dayMonthYear(toDay(issue.needed))}`
        : `${p.name}: паспорту вже понад 10 років`,
    ),
  );
  return problems.length ? problems.join('. ') : undefined;
}

/** Купувати нову картку треба, лише поки старої немає або її не вистачить. */
function greenCardItem(trip: Trip, until: ISODate | null): Pick<CheckItem, 'hint' | 'alert' | 'shop'> {
  if (!until) return { hint: 'Діє з наступного дня після покупки', shop: 'green-card' };
  const date = dayMonthYear(toDay(until));
  return covers(until, trip)
    ? { hint: `Діє до ${date}, на поїздку вистачить` }
    : { alert: `Діє лише до ${date}. На цю поїздку не вистачить`, shop: 'green-card' };
}

/** Що взяти саме в цю поїздку: залежить від транспорту, країни і того, хто їде. `greenCard`: до якого дня вона діє, якщо записано. */
export function checklistFor(trip: Trip, people: readonly Traveler[], greenCard: ISODate | null = null): CheckItem[] {
  const place = country(trip.country);
  const car = trip.transport === 'car';
  const items: (CheckItem | false)[] = [
    trip.country === 'GB' && {
      id: 'visa',
      when: 'ahead',
      title: `Віза ${place.to}`,
      hint: 'Безвізу з цією країною немає',
      article: 'outside',
    },
    {
      id: 'passport',
      when: 'bag',
      title: people.length > 1 ? 'Закордонні паспорти' : 'Закордонний паспорт',
      hint: 'Біометричний, не продовжений штампом',
      alert: passportAlert(trip, people),
      article: 'questions',
    },
    people.some((p) => p.child) && {
      id: 'birth',
      when: 'bag',
      title: 'Свідоцтво про народження дитини',
      hint: 'До 16 років разом із паспортом',
      article: 'leaving',
    },
    people.some((p) => permitsOn(p, tripStart(trip)).length > 0) && {
      id: 'status',
      when: 'bag',
      title: 'Документ про захист або посвідка',
      hint: 'На кордоні покажи разом із паспортом',
      article: 'protection',
    },
    people.some((p) => !p.child) && {
      id: 'military',
      when: 'bag',
      title: 'Військово-обліковий документ',
      hint: 'Якщо їде чоловік 18–59 років',
      article: 'leaving',
    },
    { id: 'stay', when: 'ahead', title: 'Адреса житла', hint: 'Бронювання або адреса людини, до якої їдеш', article: 'questions' },
    { id: 'money', when: 'bag', title: 'Картка й трохи готівки', hint: MONEY[trip.country], article: 'questions' },
    {
      id: 'insurance',
      when: 'ahead',
      title: 'Медична страховка',
      hint: place.schengen ? 'Для безвізу не вимога закону, але можуть спитати' : undefined,
      article: 'questions',
      shop: 'insurance',
    },
    {
      id: 'return',
      when: 'ahead',
      title: 'Квиток назад або дата виїзду',
      hint: 'Відповідь на питання «на скільки днів»',
      shop: trip.transport === 'bus' ? 'bus' : undefined,
    },
    car && {
      id: 'green-card',
      when: 'ahead',
      title: 'Зелена картка',
      ...greenCardItem(trip, greenCard),
      article: 'car',
      term: true,
    },
    car && {
      id: 'licence',
      when: 'ahead',
      title: 'Пластикові посвідчення водія і техпаспорт',
      hint: 'Дії за кордоном замало',
      article: 'car',
    },
    car &&
      trip.country !== 'PL' && {
        id: 'vignette',
        when: 'ahead',
        title: 'Віньєтки на всі країни дороги',
        hint: 'У Польщі для легкових не потрібна',
        article: 'car',
      },
    car && { id: 'kit', when: 'bag', title: 'Знак, аптечка, вогнегасник, жилети', article: 'car' },
    !car &&
      trip.transport !== 'foot' && {
        id: 'ticket',
        when: 'bag',
        title: 'Квиток, збережений у телефоні',
        hint: "На кордоні може не бути зв'язку",
      },
    trip.transport === 'bus' &&
      place.eu && { id: 'food', when: 'bag', title: 'Вода і їжа на чергу', hint: "Без м'яса й молочного, їх заберуть", article: 'customs' },
    { id: 'meds', when: 'bag', title: 'Ліки, які приймаєш', hint: 'Разом із рецептом', article: 'customs' },
    place.eu && {
      id: 'roaming',
      when: 'ahead',
      title: 'Роумінг у тарифі',
      hint: 'У ЄС діє домашній, але не на архівних тарифах',
      article: 'phone',
    },
    place.eu && {
      id: 'exit-stamp',
      when: 'border',
      title: 'Штамп на виїзді з України',
      hint: 'Попроси, якщо можеш податись на захист',
      article: 'leaving',
    },
  ];
  return items.filter((x) => x !== false);
}

const GROUPS: { id: When; title: string }[] = [
  { id: 'ahead', title: 'Оформити заздалегідь' },
  { id: 'bag', title: 'Покласти в торбу' },
  { id: 'border', title: 'На кордоні' },
];

/** Той самий список, розкладений за часом. */
export const byTime = (items: readonly CheckItem[]) =>
  GROUPS.map((g) => ({ ...g, items: items.filter((x) => x.when === g.id) })).filter((g) => g.items.length > 0);

export const progress = (items: readonly CheckItem[], done: readonly string[]) => ({
  done: items.filter((x) => done.includes(x.id)).length,
  total: items.length,
});
