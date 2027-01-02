import { type Land, LAND_NAMES, type Town, TOWNS } from '@/data/towns';
import type { Day } from '@/lib/dates';
import { flat, WORD, wordKey } from '@/lib/fold';
import { findDates } from './ticket-dates';
import type { Transport } from './travel';

/**
 * Перший крок читання квитка: дістаємо з тексту дати, години, місця, підписи полів і перевізника.
 * Що з чим пов'язане, вирішує `ticket.ts`. Тут нічого не вгадуємо: слово або впізнане, або пропущене.
 */

/**
 * Підпис поля. `skip`: дата чи місце поруч не про дорогу (народження, покупка, паспорт), `gate`: так само година посадки,
 * `way`: «напрямок Вроцлав», куди їде автобус, а не людина.
 */
export type Role = 'dep' | 'arr' | 'in' | 'out' | 'back' | 'skip' | 'gate' | 'way';
type At = { at: number; end: number; line: number };
export type PlaceToken = At & {
  kind: 'place';
  land: Land;
  town?: Town;
  /** Прийменник одразу перед назвою: «з Києва», «до Праги». */
  side?: 'dep' | 'arr';
  /** Через тире або стрілку після попереднього місця: «Київ - Краків». */
  joined?: true;
  /** Поруч назва фірми, тож це може бути її адреса. */
  office?: true;
};
export type DateToken = At & { kind: 'date'; day: Day; guessed: boolean };
export type TimeToken = At & { kind: 'time'; /** Хвилин від півночі. */ min: number; /** «+1»: приїзд наступного дня. */ plus: number };
export type LabelToken = At & { kind: 'label'; role: Role };
export type Token = PlaceToken | DateToken | TimeToken | LabelToken;

export type Scan = {
  /** У порядку читання. */
  tokens: Token[];
  carrier?: string;
  transport?: Transport;
  /** Схоже на бронювання житла. */
  stay: boolean;
};

/** Один вигляд пробілів, тире й перенесень. Далі довжина тексту не змінюється. */
export const prepare = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ')
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-');

const ABC = 'a-zа-я';
/** «народж* | date of birth»: зірочка це будь-яке закінчення, пробіл це пробіл або дефіс. */
const phrases = (list: string) =>
  new RegExp(
    `(?<![${ABC}])(?:${list
      .trim()
      .split(/\s*\|\s*/)
      .map((p) => p.replace(/\./g, '\\.').replace(/\*/g, `[${ABC}]*`).replace(/ /g, '[\\s-]{0,2}'))
      .join('|')})(?![${ABC}])`,
    'g',
  );

// ── Підписи ───────────────────────────────────────────────────────────────

/** Слова записано так, як їх бачить `flat`: «і», «ї», «й», «ы» це «и», а «є», «э» це «е». Перше, що впізнали, перемагає. */
const LABELS: [Role, RegExp][] = [
  [
    'skip',
    phrases(`
      народж* | рожден* | birth* | dob | urodz* | geburt* | geb. | naroz* | naroden* | szulet* | naster* | nascit* | nacim* | naissance |
      продаж* | продан* | придбан* | куплен* | покупк* | оформлен* | видан* | видач* | роздрук* | надрук* | распечат* | створен* |
      замовлен* | заказ* | оплат* | оплачен* | платеж* | виставлен* | надислан* | видправлено | отправлено |
      issue* | date of issue | purchas* | booked on | booking date | date of booking | order* | printed* | print date | paid | payment* |
      invoice* | receipt* | transaction* | created on | sent on | sent |
      zakup* | kupion* | wystaw* | sprzeda* | platnos* | zaplac* | wydruk* | wydan* | utworz* | zamowien* |
      gekauft* | kauf* | buchungsdatum | bestell* | rechnung* | ausgestellt* | gedruckt* | bezahlt* | zahlung* |
      zakoup* | platb* | vystav* | zaplacen* | objednan* | objednav* | prodej* | predaj* | uhrad* | vytisk* |
      vasarl* | kiallit* | fizet* | nyomtat* | cumpar* | emis | emisa | emitere* | emiterii | platit* | vandut* | vanzar* | tiparit* |
      термин ди* | дийсн* до | действител* до | expir* | valid until | valid to | valid thru | wazn* do | gultig bis | platn* do | ervenyes* | valabil* |
      скасув* | скасован* | отмен* | cancel* | anulow* | anulov* | storn* | zrus* | lemond* | anular* | anulat* | refund* |
      повернення квит* | повернення кошт* | повернення оплат* | возврат* | zwrot* |
      паспорт* | passport* | paszport* | reisepass* | utlevel* | pasaport* |
      online check in | web check in | check in online | check in open* | check in clos* | реестрац* | регистрац* | odpraw* |
      тривалист* | у дороз* | в дороз* | в пути | duration | travel time | journey time | czas podrozy | czas przejazdu | czas trwania |
      fahrzeit | fahrtdauer | flugzeit | flugdauer | reisezeit | dauer | doba jizdy | doba cesty | menetido* | durata |
      перевизник* | перевозчик* | carrier | operator | operated by | przewoznik* | beforderer | dopravce | dopravca | fuvarozo | transportator |
      громадян* | гражданств* | nationality | citizenship | obywatelstw* | staatsang* | prislusnost | allampolgar* | cetaten*
    `),
  ],
  ['way', phrases(`напрям* | направлен* | direction | kierun* | richtung | smer | irany* | directi* | towards`)],
  [
    'gate',
    phrases(`boarding time | boarding starts | boarding closes | boarding | gate closes | gate opens | bag drop* | закинченн* посадк* | початок посадк* |
      посадка | wejscie na poklad | einsteigezeit | boardingzeit | imbarcare`),
  ],
  [
    'back',
    phrases(`зворотн* | обратн* | назад | поверн* | поверта* | возвращ* | вернус* | return | return trip | return flight | return journey | powrot* |
      wracam* | ruckfahrt* | ruckflug* | ruckreise* | zpatecni* | zpet | spiatocn* | spat | vissza* | retur | inbound | coming back`),
  ],
  ['in', phrases(`заизд* | заезд* | check in | zameldowan* | anreise* | bejelentkez* | поселення | nastup`)],
  ['out', phrases(`check out | wymeldowan* | abreise* | kijelentkez* | tavoz* | виселення | отъезд*`)],
  [
    'arr',
    phrases(`прибуття | приб. | приб | приизд* | прилит* | прибитие | прилет* | приезд* | arriv* | arr. | arr | przyjazd* | przylot* | prijezd* | prilet* |
      prichod* | ankunft* | erkez* | sosir* | llegada* | призначення | назначения | назначение | destination | destinatie | cel podrozy |
      куди | куда | dokad | kam | hova`),
  ],
  [
    'dep',
    phrases(`видправлення | видправка | видправл. | видпр. | видпр | виизд* | вид'изд* | видизд* | вилит* | отправление | отправл. | отпр. | отпр | вилет* |
      виезд* | departure* | departs | departing | depart | dep. | dep | odjazd* | wyjazd* | wylot* | odlot* | odlet* | odjezd* | odchod* | abfahrt* |
      abflug* | indul* | plecar* | partenz* | salida* | звидки | откуда | skad | odkud | odkial | honnan`),
  ],
];

/** Так називають увесь квиток, а не дорогу назад. */
const ROUND =
  phrases(`туди и назад | туди та назад | туда и обратно | туда обратно | return ticket | round trip | there and back | tam i z powrotem | w obie strony |
  hin und ruckfahrt | hin und ruckflug | hin und zuruck | tam a zpet | tam i spat | zpatecni jizdenka | oda vissza | dus intors`);

// ── Перевізники ───────────────────────────────────────────────────────────

type Seller = [name: string, transport: Transport | 'stay' | undefined, words: string];
const SELLERS: [string, Seller[1], RegExp][] = (
  [
    ['FlixTrain', 'train', 'flixtrain'],
    ['FlixBus', 'bus', 'flixbus* | flix bus | flix se | flixmobility | flixbus.*'],
    ['Ecolines', 'bus', 'ecolines'],
    ['INFOBUS', 'bus', 'infobus | infobus.*'],
    ['BUSFOR', 'bus', 'busfor | busfor.*'],
    ['Eurolines', 'bus', 'eurolines'],
    ['Gunsel', 'bus', 'gunsel | гюнсел | гунсел'],
    ['Autolux', 'bus', 'autolux | автолюкс'],
    ['KLR Bus', 'bus', 'klr bus'],
    ['Sindbad', 'bus', 'sindbad'],
    ['Likebus', 'bus', 'likebus | лаикбас'],
    ['RegioJet', undefined, 'regiojet | student agency'],
    ['Leo Express', undefined, 'leo express'],
    ['Укрзалізниця', 'train', 'укрзализниц* | ukrzaliznyts* | ukrainian railways | booking.uz.*'],
    ['PKP Intercity', 'train', 'pkp intercity | pkp'],
    ['Deutsche Bahn', 'train', 'deutsche bahn | bahn.de'],
    ['ÖBB', 'train', 'obb'],
    ['České dráhy', 'train', 'ceske drahy'],
    ['MÁV', 'train', 'mav'],
    ['CFR Călători', 'train', 'cfr calatori'],
    ['Trenitalia', 'train', 'trenitalia'],
    ['Ryanair', 'plane', 'ryanair* | lauda europe'],
    ['Wizz Air', 'plane', 'wizz air | wizzair* | wizz'],
    ['LOT', 'plane', 'lot polish airlines | polish airlines | polskie linie lotnicze | pll lot | lot.com'],
    ['easyJet', 'plane', 'easyjet*'],
    ['Lufthansa', 'plane', 'lufthansa'],
    ['Austrian', 'plane', 'austrian airlines | austrian.com'],
    ['Turkish Airlines', 'plane', 'turkish airlines'],
    ['Pegasus', 'plane', 'pegasus airlines | flypgs*'],
    ['SkyUp', 'plane', 'skyup*'],
    ['МАУ', 'plane', 'ukraine international airlines | ukraine international'],
    ['FlyOne', 'plane', 'flyone*'],
    ['HiSky', 'plane', 'hisky*'],
    ['TAROM', 'plane', 'tarom'],
    ['airBaltic', 'plane', 'air baltic | airbaltic*'],
    ['KLM', 'plane', 'klm'],
    ['Air France', 'plane', 'air france'],
    ['SWISS', 'plane', 'swiss international air lines'],
    ['Brussels Airlines', 'plane', 'brussels airlines'],
    ['British Airways', 'plane', 'british airways'],
    ['Norwegian', 'plane', 'norwegian air*'],
    ['SAS', 'plane', 'scandinavian airlines'],
    ['Finnair', 'plane', 'finnair'],
    ['Vueling', 'plane', 'vueling'],
    ['Iberia', 'plane', 'iberia'],
    ['TAP', 'plane', 'tap air portugal | tap portugal'],
    ['Aegean', 'plane', 'aegean airlines | aegean'],
    ['Eurowings', 'plane', 'eurowings'],
    ['Transavia', 'plane', 'transavia'],
    ['Volotea', 'plane', 'volotea'],
    ['ITA Airways', 'plane', 'ita airways'],
    ['Air Serbia', 'plane', 'air serbia'],
    ['Croatia Airlines', 'plane', 'croatia airlines'],
    ['Aer Lingus', 'plane', 'aer lingus'],
    ['Booking.com', 'stay', 'booking.com'],
    ['Airbnb', 'stay', 'airbnb*'],
    ['Hotels.com', 'stay', 'hotels.com'],
    ['Agoda', 'stay', 'agoda*'],
    ['Hostelworld', 'stay', 'hostelworld*'],
  ] satisfies Seller[]
).map(([name, transport, words]) => [name, transport, phrases(words)]);

const MOVES: [Transport, RegExp][] = [
  [
    'bus',
    phrases(
      `автобус* | автовокзал* | автостанци* | bus | coach station | autobus* | autokar* | bussteig | busbahnhof | autogara | autocar* | zob`,
    ),
  ],
  [
    'train',
    phrases(
      `поизд* | потяг* | вагон* | train | pociag* | wagon* | zug | vlak* | vonat* | tren | trenul* | hbf | залізничн* | зализничн* | railway*`,
    ),
  ],
  [
    'plane',
    phrases(`авиа* | аеропорт* | летовищ* | вилит | вилет | прилит | прилет | wylot* | przylot* | abflug* | odlet* | prilet* | airport* | flight* | boarding pass | airline* | lotnisk* | flughafen | flug* | letist* | letisk* |
      repul* | jarat* | zbor* | aeroport* | gate | terminal*`),
  ],
];
const STAY =
  phrases(`готел* | отел* | гостиниц* | гостел* | hotel* | hostel* | апартамент* | помешкан* | проживан* | житл* | apartment* | apartament* |
  night | nights | ночи | ночеи | нич | nocleg* | noce | nocy | nachte | ubernachtung* | noci | ejszaka | nopti | guest* | гост*`);

// ── Місця ─────────────────────────────────────────────────────────────────

type Entry = { words: string[]; land: Land; town?: Town; soft: boolean };

/** Відмінки, яких досить, щоб упізнати місто в листі: «до Праги», «з Берліна», «у Варшаві». */
function inflect(key: string, land: Land): string[] {
  if (key.includes(' ')) return [];
  const stem = key.slice(0, -1);
  const add = (base: string, ends: string) => ends.split(' ').map((e) => base + e);
  if (/[а-я]$/.test(key)) {
    if (key.endsWith('ия')) return add(stem, 'и ю ею');
    if (key.endsWith('а'))
      return [
        ...add(stem, 'и у ою е ои'),
        ...(/[гкх]$/.test(stem) ? [`${stem.slice(0, -1)}${{ г: 'з', к: 'ц', х: 'с' }[stem.at(-1)!]}и`] : []),
      ];
    if (key.endsWith('я')) return add(stem, 'и ю ею');
    if (key.endsWith('о')) return add(stem, 'а у и ом');
    if (key.endsWith('и')) return [stem, ...add(stem, 'ив ев ах ам')];
    if (key.endsWith('е')) return [];
    return [...add(key, 'а у и ом е я ю'), ...(key.endsWith('ив') ? add(`${key.slice(0, -2)}ов`, 'а и у') : [])];
  }
  // Польські листи: «z Krakowa do Lwowa», «w Warszawie».
  if (land !== 'PL' && land !== 'UA') return [];
  return key.endsWith('a') ? add(stem, 'y i ie') : /[bcdfghjklmnprstwz]$/.test(key) ? add(key, 'a u ie') : [];
}

let index: Map<string, Entry[]> | undefined;
let airports: Map<string, Town> | undefined;
function places(): { index: Map<string, Entry[]>; airports: Map<string, Town> } {
  if (index && airports) return { index, airports };
  const map = new Map<string, Entry[]>();
  const put = (key: string, entry: Omit<Entry, 'words'>) => {
    const words = key.split(' ');
    const list = map.get(words[0]) ?? [];
    if (list.some((e) => e.words.join(' ') === key)) return;
    map.set(
      words[0],
      [...list, { ...entry, words }].sort((a, b) => b.words.length - a.words.length),
    );
  };
  for (const town of TOWNS) for (const { key, soft } of town.names) put(key, { land: town.land, town, soft });
  for (const [key, land] of LAND_NAMES) put(key, { land, soft: false });
  for (const [key, land] of LAND_NAMES) for (const form of inflect(key, land)) put(form, { land, soft: false });
  for (const town of TOWNS)
    for (const { key, soft } of town.names) for (const form of inflect(key, town.land)) put(form, { land: town.land, town, soft });
  index = map;
  airports = new Map(TOWNS.flatMap((town) => town.codes.map((code) => [code, town] as const)));
  return { index, airports };
}

/** Коди летовищ, які на квитках частіше означають щось інше: «MRS», «BUS», «MAN». Їм потрібне місто поруч. */
const COMMON = new Set(
  'MRS BUS REG CIA PAD INN STR TER BAY SOU MAN LIN EMA BOO POW LIL ACE FUE KUN KIR AES HAU TOS LUG KRS EAS SPC'.split(' '),
);
const words = (list: string) => new Set(list.split(' '));
const STREET = words(
  'вул вулиця ул улица ul ulica str strasse пл площа plac просп проспект al aleja via viale rue corso piazza largo calle plaza strada bd',
);
/** «Hanover Quay», «London Road»: вулиця, а не місто. */
const STREET_AFTER = words('quay street road square avenue lane drive place ulica utca ut strasse platz');
const HOTEL = words('готел отел hotel hostel apartments апартаменти residence willa villa вилла');
const FROM = words('з из зи с from von z ze od');
const TO = words('до to nach do');
/** «в Прагу», «у Польщу» це куди, а «у Празі» це де. */
const IN = words('в у на во');
/** Що стоїть між двома містами одного маршруту. */
const LINKED = /^[^\S\n]?[)\]]?[^\S\n]{0,3}(?:-{1,2}>?|=>|[>→⟶➔➝➜➡✈⇄↔|]|(?:to|до|do|nach|в)(?=\s))[^\S\n]{0,3}[([]?$/;
/** Рядки з назвою фірми: там юридична адреса. Великі літери важливі, бо «SE» і «AS» бувають і словами. */
const FIRM =
  /GmbH|\bLtd\b|\bLimited\b|B\.V\.|\bDAC\b|\bPLC\b|S\.A\.|[Ss]p\. ?z ?o\. ?o|(?:^|[^А-Яа-яІЇЄҐіїєґ])(?:ТОВ|ПрАТ|ФОП|ООО|ЄДРПОУ)(?![А-Яа-яІЇЄҐіїєґ])|s\.r\.o\.|\bKft\b|\bZrt\b|S\.?R\.?L\.?\b|\bLLC\b|\bInc\.|\bUAB\b|\bSIA\b|\bSE,|\bNIP\b|\bVAT (?:ID|No|number)/;

type Found = { at: number; end: number; land: Land; town?: Town; soft: boolean; code?: true; side?: 'dep' | 'arr' };

function findPlaces(
  source: string,
  text: string,
  labels: { at: number; end: number; role: Role }[],
  times: { at: number; end: number }[],
): Found[] {
  const { index, airports } = places();
  const list = [...text.matchAll(WORD)].map((m) => ({ key: wordKey(m[0]), at: m.index, end: m.index + m[0].length }));
  const capital = (at: number) => source[at] !== source[at].toLowerCase();
  const close = (a: number, b: number) => /^[\s\-'.,]{1,3}$/.test(text.slice(a, b)) && !text.slice(a, b).includes('\n');
  const found: Found[] = [];
  for (let i = 0; i < list.length; i++) {
    const { key, at, end } = list[i];
    const entry = index
      .get(key)
      ?.find((e) => e.words.every((w, n) => list[i + n]?.key === w && (n === 0 || close(list[i + n - 1].end, list[i + n].at))));
    const code = end - at === 3 && /^[A-Z]{3}$/.test(source.slice(at, end)) ? airports.get(source.slice(at, end)) : undefined;
    const prev = list[i - 1];
    const before = prev && /^(?:[^\S\n.]|\.|[^\S\n]?:){1,4}$/.test(text.slice(prev.end, at)) ? prev.key : '';
    const tail = list[i + (entry?.words.length ?? 1) - 1];
    const next = list[i + (entry?.words.length ?? 1)];
    const side = FROM.has(before) ? 'dep' : TO.has(before) || (entry && IN.has(before) && /[ую]$/.test(tail.key)) ? 'arr' : undefined;
    if (STREET.has(before) || (next && STREET_AFTER.has(next.key) && /^ {1,2}$/.test(text.slice(tail.end, next.at)))) continue;
    if (entry) {
      // Назва з малої це або місто, написане нашвидку, або звичайне слово: «прага», «радом».
      const soft = entry.soft || !capital(at) || HOTEL.has(before);
      const same = found.at(-1);
      // «Milan Bergamo», «Paris Beauvais»: летовище з назвою великого міста, а не дві зупинки.
      if (
        same &&
        !same.code &&
        same.town &&
        entry.town &&
        same.town !== entry.town &&
        same.land === entry.land &&
        source.slice(same.end, at) === ' '
      )
        Object.assign(same, { end: tail.end, town: entry.town, soft: false });
      else found.push({ at, end: tail.end, land: entry.land, town: entry.town, soft, side });
      i += entry.words.length - 1;
    } else if (code) found.push({ at, end, land: code.land, town: code, soft: true, code: true, side });
  }
  const gap = (a: Found, b: Found) => text.slice(a.end, b.at);
  const named = (f: Found) =>
    f.side !== undefined ||
    labels.some((l) => (l.role === 'dep' || l.role === 'arr') && l.end <= f.at && /^[\s:.(-]{0,4}$/.test(text.slice(l.end, f.at)));
  const timed = (f: Found) =>
    times.some((t) => /^[\s,(-]{0,3}$/.test(t.end <= f.at ? text.slice(t.end, f.at) : t.at >= f.end ? text.slice(f.end, t.at) : 'x'));
  const line = (f: Found) =>
    source.slice(source.lastIndexOf('\n', f.at) + 1, (source.indexOf('\n', f.end) + 1 || source.length + 1) - 1).trim();
  const alone = found.filter((f) => f.code && line(f).length === 3 && !COMMON.has(source.slice(f.at, f.end)));
  return found.filter((f, i) => {
    if (!f.soft) return true;
    const around = [found[i - 1], found[i + 1]].filter((o): o is Found => o !== undefined);
    const same = around.some(
      (o) =>
        o.land === f.land &&
        (o.town === undefined || o.town === f.town || !o.soft) &&
        gap(...(o.at < f.at ? ([o, f] as const) : ([f, o] as const))).length <= 24,
    );
    const common = f.code && COMMON.has(source.slice(f.at, f.end));
    if (f.code) {
      const pair = around.some((o) => o.code && LINKED.test(gap(...(o.at < f.at ? ([o, f] as const) : ([f, o] as const)))));
      const bracket = source[f.at - 1] === '(' && source[f.end] === ')' && /[a-zа-я]\s?\($/.test(text.slice(Math.max(0, f.at - 3), f.at));
      return same || (!common && (pair || named(f) || timed(f) || bracket || (alone.length > 1 && alone.includes(f))));
    }
    return (
      same ||
      named(f) ||
      (capital(f.at) && timed(f)) ||
      around.some((o) => LINKED.test(gap(...(o.at < f.at ? ([o, f] as const) : ([f, o] as const)))))
    );
  });
}

// ── Години ────────────────────────────────────────────────────────────────

function findTimes(text: string): { at: number; end: number; min: number; plus: number }[] {
  return [
    ...text.matchAll(/(?<![\d:.+])([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?(?![\d:])(\s?[ap]\.?m\b\.?)?(\s{0,2}\(?\+\s?([1-3])(?!\d)\)?)?/g),
  ].flatMap((m) => {
    if (/(?:utc|gmt)\s?[+-]?\s?$/.test(text.slice(Math.max(0, m.index - 6), m.index))) return [];
    const half = m[3]?.trim()[0];
    const hour = half === undefined ? +m[1] : (+m[1] % 12) + (half === 'p' ? 12 : 0);
    return [{ at: m.index, end: m.index + m[0].length, min: hour * 60 + +m[2], plus: +(m[5] ?? 0) }];
  });
}

/** Посилку теж везуть «з Варшави до Києва». */
const PARCEL = phrases(
  `посилк* | посылк* | доставк* | нова пошта | новая почта | nova poshta | parcel | shipment | tracking number | delivery | paczk* | przesylk* | zasilk*`,
);
/** Годинник телефона вгорі знімка екрана: «14:20  5G  87%». */
const CLOCK = /^\s*\d{1,2}:\d{2}(?:[^\na-zа-яіїєґ]|\b(?:lte|[345]g|wi-?fi)\b)*(?=\n)/i;

/** `today`: потрібно для дат без року. */
export function scan(raw: string, today: Day): Scan {
  const source = prepare(raw).replace(CLOCK, (bar: string, _: number, whole: string) =>
    (whole.match(/\d:\d{2}/g)?.length ?? 0) > 2 ? ' '.repeat(bar.length) : bar,
  );
  let text = flat(source);
  if (PARCEL.test(text)) {
    PARCEL.lastIndex = 0;
    if (SELLERS.every(([, , pattern]) => !text.match(pattern))) return { tokens: [], stay: false };
  }
  const blank = (at: number, end: number) => {
    text = text.slice(0, at) + ' '.repeat(end - at) + text.slice(end);
  };

  for (const m of text.matchAll(ROUND)) blank(m.index, m.index + m[0].length);

  let carrier: string | undefined;
  let transport: Transport | undefined;
  let stay = false;
  for (const [name, kind, pattern] of SELLERS) {
    for (const m of text.matchAll(pattern)) {
      // Місто в назві перевізника («Brussels Airlines») це не зупинка.
      blank(m.index, m.index + m[0].length);
      if (carrier && carrier !== name) continue;
      carrier = name;
      if (kind === 'stay') stay = true;
      else transport = kind;
    }
  }
  if (!transport && !stay) {
    const count = MOVES.map(([kind, pattern]) => [kind, [...text.matchAll(pattern)].length] as const).sort((a, b) => b[1] - a[1]);
    if (count[0][1] > 0) transport = count[0][0];
  }
  stay ||= carrier === undefined && [...text.matchAll(STAY)].length > 1;

  const starts = [...source.matchAll(/\n/g)].map((m) => m.index);
  const lineOf = (at: number) => starts.filter((s) => s < at).length;
  const labels: { at: number; end: number; role: Role }[] = [];
  for (const [role, pattern] of LABELS)
    for (const m of text.matchAll(pattern)) {
      const [at, end] = [m.index, m.index + m[0].length];
      if (labels.every((l) => end <= l.at || at >= l.end)) labels.push({ at, end, role });
    }
  const dates = findDates(source, today);
  const times = findTimes(text).filter((t) => dates.every((d) => t.end <= d.at || t.at >= d.end));
  const firms = source.split('\n').flatMap((line, i) => (FIRM.test(line) ? [i] : []));
  const found = findPlaces(source, text, labels, times).filter((p) => labels.every((l) => p.end <= l.at || p.at >= l.end));

  const tokens: Token[] = [
    ...labels.map((l) => ({ kind: 'label' as const, ...l, line: lineOf(l.at) })),
    ...dates.map((d) => ({ kind: 'date' as const, ...d, line: lineOf(d.at) })),
    ...times.map((t) => ({ kind: 'time' as const, ...t, line: lineOf(t.at) })),
    ...found.map(({ at, end, land, town, side }) => {
      const line = lineOf(at);
      const office = firms.some((n) => line >= n && line <= n + 2);
      return { kind: 'place' as const, at, end, line, land, town, ...(side && { side }), ...(office && { office }) };
    }),
  ].sort((a, b) => a.at - b.at);
  return { tokens: dropEchoes(tokens, text), carrier, transport, stay };
}

/** «Kraków (KRK)», «Dublin, Ireland», вокзал і його адреса: одне місце, назване двічі поспіль. */
function dropEchoes(tokens: Token[], text: string): Token[] {
  const out: Token[] = [];
  for (const t of tokens) {
    const last = out.at(-1);
    if (t.kind !== 'place' || last?.kind !== 'place') {
      out.push({ ...t });
      continue;
    }
    const gap = text.slice(last.end, t.at);
    if (last.land === t.land && (!t.town || !last.town || t.town === last.town) && gap.length <= 90) {
      last.town ??= t.town;
      last.end = t.end;
      if (t.side) last.side ??= t.side;
      continue;
    }
    out.push({ ...t, ...(LINKED.test(gap) && { joined: true as const }) });
  }
  return out;
}
