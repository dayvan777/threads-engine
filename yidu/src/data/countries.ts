/**
 * Країни, куди українці їздять за безвізом.
 * `schengen` вирішує, чи рахуються дні. Хорватія у Шенгені з 2023 року,
 * Болгарія і Румунія повністю з 1 січня 2025 року. Кіпр та Ірландія ні.
 */
export type CountryCode =
  | 'AT'
  | 'BE'
  | 'BG'
  | 'HR'
  | 'CZ'
  | 'DK'
  | 'EE'
  | 'FI'
  | 'FR'
  | 'DE'
  | 'GR'
  | 'HU'
  | 'IS'
  | 'IT'
  | 'LV'
  | 'LI'
  | 'LT'
  | 'LU'
  | 'MT'
  | 'NL'
  | 'NO'
  | 'PL'
  | 'PT'
  | 'RO'
  | 'SK'
  | 'SI'
  | 'ES'
  | 'SE'
  | 'CH'
  | 'MD'
  | 'CY'
  | 'GB'
  | 'IE'
  | 'TR'
  | 'RS'
  | 'ME'
  | 'AL'
  | 'MK'
  | 'BA'
  | 'GE';

export type Country = {
  code: CountryCode;
  /** Називний: Польща */
  name: string;
  /** Для документа, який читає прикордонник. */
  en: string;
  /** Куди: до Польщі */
  to: string;
  /** Звідки: з Польщі */
  from: string;
  /** Де: у Польщі */
  in: string;
  schengen: boolean;
  eu: boolean;
};

/** «До Польщі» вже має потрібний відмінок, а «на Мальту» ні. */
const OF: Partial<Record<CountryCode, string>> = { MT: 'Мальти', CY: 'Кіпру' };
const from = (code: CountryCode, to: string) => {
  const name = OF[code] ?? to.replace('до ', '');
  return `${/^(Сл|Шв)/.test(name) ? 'зі' : 'з'} ${name}`;
};

const c = (code: CountryCode, name: string, en: string, to: string, inn: string, schengen = true, eu = true): Country => ({
  code,
  name,
  en,
  to,
  from: from(code, to),
  in: inn,
  schengen,
  eu,
});

export const COUNTRIES: Country[] = [
  c('PL', 'Польща', 'Poland', 'до Польщі', 'у Польщі'),
  c('RO', 'Румунія', 'Romania', 'до Румунії', 'у Румунії'),
  c('HU', 'Угорщина', 'Hungary', 'до Угорщини', 'в Угорщині'),
  c('SK', 'Словаччина', 'Slovakia', 'до Словаччини', 'у Словаччині'),
  c('DE', 'Німеччина', 'Germany', 'до Німеччини', 'у Німеччині'),
  c('CZ', 'Чехія', 'Czechia', 'до Чехії', 'у Чехії'),
  c('AT', 'Австрія', 'Austria', 'до Австрії', 'в Австрії'),
  c('IT', 'Італія', 'Italy', 'до Італії', 'в Італії'),
  c('ES', 'Іспанія', 'Spain', 'до Іспанії', 'в Іспанії'),
  c('FR', 'Франція', 'France', 'до Франції', 'у Франції'),
  c('BG', 'Болгарія', 'Bulgaria', 'до Болгарії', 'у Болгарії'),
  c('GR', 'Греція', 'Greece', 'до Греції', 'у Греції'),
  c('HR', 'Хорватія', 'Croatia', 'до Хорватії', 'у Хорватії'),
  c('NL', 'Нідерланди', 'Netherlands', 'до Нідерландів', 'у Нідерландах'),
  c('BE', 'Бельгія', 'Belgium', 'до Бельгії', 'у Бельгії'),
  c('PT', 'Португалія', 'Portugal', 'до Португалії', 'у Португалії'),
  c('CH', 'Швейцарія', 'Switzerland', 'до Швейцарії', 'у Швейцарії', true, false),
  c('LT', 'Литва', 'Lithuania', 'до Литви', 'у Литві'),
  c('LV', 'Латвія', 'Latvia', 'до Латвії', 'у Латвії'),
  c('EE', 'Естонія', 'Estonia', 'до Естонії', 'в Естонії'),
  c('SI', 'Словенія', 'Slovenia', 'до Словенії', 'у Словенії'),
  c('DK', 'Данія', 'Denmark', 'до Данії', 'у Данії'),
  c('SE', 'Швеція', 'Sweden', 'до Швеції', 'у Швеції'),
  c('NO', 'Норвегія', 'Norway', 'до Норвегії', 'у Норвегії', true, false),
  c('FI', 'Фінляндія', 'Finland', 'до Фінляндії', 'у Фінляндії'),
  c('IS', 'Ісландія', 'Iceland', 'до Ісландії', 'в Ісландії', true, false),
  c('LU', 'Люксембург', 'Luxembourg', 'до Люксембургу', 'у Люксембурзі'),
  c('MT', 'Мальта', 'Malta', 'на Мальту', 'на Мальті'),
  c('LI', 'Ліхтенштейн', 'Liechtenstein', 'до Ліхтенштейну', 'у Ліхтенштейні', true, false),
  c('MD', 'Молдова', 'Moldova', 'до Молдови', 'у Молдові', false, false),
  c('CY', 'Кіпр', 'Cyprus', 'на Кіпр', 'на Кіпрі', false),
  c('IE', 'Ірландія', 'Ireland', 'до Ірландії', 'в Ірландії', false),
  c('GB', 'Велика Британія', 'United Kingdom', 'до Великої Британії', 'у Великій Британії', false, false),
  c('TR', 'Туреччина', 'Türkiye', 'до Туреччини', 'у Туреччині', false, false),
  c('RS', 'Сербія', 'Serbia', 'до Сербії', 'у Сербії', false, false),
  c('ME', 'Чорногорія', 'Montenegro', 'до Чорногорії', 'у Чорногорії', false, false),
  c('AL', 'Албанія', 'Albania', 'до Албанії', 'в Албанії', false, false),
  c('MK', 'Північна Македонія', 'North Macedonia', 'до Північної Македонії', 'у Північній Македонії', false, false),
  c('BA', 'Боснія і Герцеговина', 'Bosnia and Herzegovina', 'до Боснії і Герцеговини', 'у Боснії і Герцеговині', false, false),
  c('GE', 'Грузія', 'Georgia', 'до Грузії', 'у Грузії', false, false),
];

const byCode = new Map(COUNTRIES.map((x) => [x.code, x]));

export const country = (code: CountryCode): Country => byCode.get(code)!;
export const isSchengen = (code: CountryCode): boolean => country(code).schengen;
export const isCountryCode = (value: unknown): value is CountryCode => byCode.has(value as CountryCode);
export const SCHENGEN = COUNTRIES.filter((x) => x.schengen);
