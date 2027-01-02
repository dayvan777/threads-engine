import { COUNTRIES, type CountryCode } from './countries';
import { fold, LAND_NAMES, type Land, TOWNS } from './towns';

const of = (land: Land) => TOWNS.filter((t) => t.land === land);
const names = (land: Land) => of(land).flatMap((t) => t.names);
const codes = (land: Land) => of(land).flatMap((t) => t.codes);

/** Столиця місцевою або англійською і летовища, якими найчастіше літають. У Ліхтенштейні летовища немає. */
const MAIN: Record<Land, [capital: string, ...airports: string[]]> = {
  UA: ['Kyiv', 'KBP', 'LWO', 'ODS'],
  PL: ['Warszawa', 'WAW', 'WMI', 'KRK', 'KTW', 'WRO', 'GDN', 'POZ', 'RZE', 'LUZ'],
  RO: ['Bucuresti', 'OTP', 'IAS', 'SCV', 'CLJ'],
  HU: ['Budapest', 'BUD', 'DEB'],
  SK: ['Bratislava', 'BTS', 'KSC'],
  DE: ['Berlin', 'BER', 'MUC', 'FMM', 'FRA', 'HHN', 'HAM', 'DUS', 'CGN', 'DTM', 'STR', 'NUE'],
  CZ: ['Praha', 'PRG', 'BRQ'],
  AT: ['Wien', 'VIE', 'SZG'],
  IT: ['Roma', 'FCO', 'CIA', 'MXP', 'LIN', 'BGY', 'VCE', 'TSF', 'NAP', 'BLQ', 'BRI'],
  ES: ['Madrid', 'MAD', 'BCN', 'GRO', 'ALC', 'VLC', 'AGP', 'PMI', 'TFS'],
  FR: ['Paris', 'CDG', 'ORY', 'BVA', 'NCE', 'LYS', 'MRS'],
  BG: ['Sofia', 'SOF', 'VAR', 'BOJ'],
  GR: ['Athens', 'ATH', 'SKG', 'HER', 'RHO', 'CFU'],
  HR: ['Zagreb', 'ZAG', 'SPU', 'DBV', 'ZAD'],
  NL: ['Amsterdam', 'AMS', 'EIN', 'RTM'],
  BE: ['Brussels', 'BRU', 'CRL'],
  PT: ['Lisboa', 'LIS', 'OPO', 'FAO'],
  CH: ['Bern', 'ZRH', 'GVA', 'BSL'],
  LT: ['Vilnius', 'VNO', 'KUN'],
  LV: ['Riga', 'RIX'],
  EE: ['Tallinn', 'TLL'],
  SI: ['Ljubljana', 'LJU'],
  DK: ['Copenhagen', 'CPH', 'BLL'],
  SE: ['Stockholm', 'ARN', 'NYO', 'GOT'],
  NO: ['Oslo', 'OSL', 'TRF', 'BGO'],
  FI: ['Helsinki', 'HEL', 'TKU'],
  IS: ['Reykjavik', 'KEF'],
  LU: ['Luxembourg', 'LUX'],
  MT: ['Valletta', 'MLA'],
  LI: ['Vaduz'],
  MD: ['Chisinau', 'RMO'],
  CY: ['Nicosia', 'LCA', 'PFO'],
  IE: ['Dublin', 'DUB', 'ORK'],
  GB: ['London', 'LHR', 'LGW', 'STN', 'LTN', 'MAN', 'EDI'],
  TR: ['Ankara', 'IST', 'SAW', 'AYT', 'DLM', 'BJV'],
  RS: ['Beograd', 'BEG'],
  ME: ['Podgorica', 'TGD', 'TIV'],
  AL: ['Tirana', 'TIA'],
  MK: ['Skopje', 'SKP'],
  BA: ['Sarajevo', 'SJJ'],
  GE: ['Tbilisi', 'TBS', 'BUS', 'KUT'],
};

test.each<Land>(['UA', ...COUNTRIES.map((c): CountryCode => c.code)])('%s: є столиця і головні летовища', (land) => {
  const [capital, ...airports] = MAIN[land];
  expect(names(land).map((n) => n.key)).toContain(fold(capital));
  expect(codes(land)).toEqual(expect.arrayContaining(airports));
  expect(of(land)[0].name).toMatch(/^[А-ЯІЇЄҐ]/);
});

test('коди летовищ не повторюються і складаються з трьох великих літер', () => {
  const all = TOWNS.flatMap((t) => t.codes);
  expect(all.filter((c) => !/^[A-Z]{3}$/.test(c))).toEqual([]);
  expect(all.filter((c, i) => all.indexOf(c) !== i)).toEqual([]);
});

test('однакова назва не веде у дві різні країни', () => {
  const met = new Map<string, Land>();
  const clash: string[] = [];
  for (const t of TOWNS)
    for (const n of t.names) {
      const was = met.get(n.key);
      if (was && was !== t.land) clash.push(`${n.key}: ${was} і ${t.land}`);
      met.set(n.key, t.land);
    }
  expect(clash).toEqual([]);
});

test("назви, що збігаються зі звичайним словом чи ім'ям, позначено", () => {
  const soft = new Set(TOWNS.flatMap((t) => t.names.filter((n) => n.soft).map((n) => n.key)));
  for (const word of ['Nice', 'Split', 'Bar', 'Essen', 'Cork', 'Софія', 'Суми', 'Jarosław', 'Milan']) expect(soft).toContain(fold(word));
});

test('кожну країну впізнаємо за назвою українською, англійською і тією, що на місцевих квитках', () => {
  const find = (word: string) => LAND_NAMES.get(fold(word));
  for (const c of COUNTRIES) expect([find(c.name), find(c.en)]).toEqual([c.code, c.code]);
  expect(['Україна', 'Ukraine', 'Ukraina', 'Ukrajina'].map(find)).toEqual(['UA', 'UA', 'UA', 'UA']);
  expect(
    ['Polska', 'Польша', 'Polen', 'Deutschland', 'Niemcy', 'Česká republika', 'Magyarország', 'România', 'Österreich'].map(find),
  ).toEqual(['PL', 'PL', 'PL', 'DE', 'DE', 'CZ', 'HU', 'RO', 'AT']);
});

test('однакове написання зводиться до одного', () => {
  expect(fold('Kraków')).toBe(fold('KRAKOW'));
  expect(fold('Łódź')).toBe('lodz');
  expect(fold('København')).toBe('kobenhavn');
  expect(fold('İstanbul')).toBe('istanbul');
  expect(fold('Кошиці')).toBe(fold('КОШИЦI')); // остання літера латинська, як на квитках Укрзалізниці
  expect(fold('Тернопіль')).toBe(fold('Тернопіл'));
  expect(fold("Кам'янець")).toBe(fold('Кам’янець'));
});
