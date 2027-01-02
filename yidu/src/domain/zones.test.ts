import { CROSSINGS, crossing } from '@/data/crossings';
import { toDay } from '@/lib/dates';
import type { Place } from './scan';
import type { Traveler, Trip } from './travel';
import { MAX_ZONES, pickZones, sideOf } from './zones';

const today = toDay('2026-12-25');
const me: Traveler = { id: 'me', name: 'Марта', child: false, status: { kind: 'visaFree' }, passport: {} };
const trip = (more: Partial<Trip>): Trip => ({ id: 't1', travelerIds: ['me'], country: 'PL', start: '2026-12-10', end: null, ...more });

const LVIV = { lat: 49.84, lon: 24.03 };
const CHERNIVTSI = { lat: 48.29, lon: 25.94 };
const ODESA = { lat: 46.48, lon: 30.73 };

describe('за якими пунктами стежити', () => {
  const pick = (at: Place | null, trips: Trip[] = [], used: string[] = []) => pickZones({ at, trips, me, today, used });

  it("дев'ятнадцять, і всі справжні: двадцяте коло ходить за телефоном", () => {
    for (const at of [LVIV, CHERNIVTSI, ODESA, null]) {
      const ids = pick(at);
      expect(ids).toHaveLength(MAX_ZONES);
      expect(new Set(ids).size).toBe(MAX_ZONES);
      expect(ids.every((id) => crossing(id))).toBe(true);
    }
  });

  it('найближчі до людини є завжди', () => {
    expect(pick(LVIV)).toEqual(
      expect.arrayContaining([
        'krakivets-korczowa',
        'shehyni-medyka',
        'rava-ruska-hrebenne',
        'hrushiv-budomierz',
        'nyzhankovychi-malhowice',
        'smilnytsia-kroscienko',
      ]),
    );
    expect(pick(CHERNIVTSI)).toEqual(expect.arrayContaining(['porubne-siret', 'diakivtsi-racovat', 'krasnoilsk-vicovu-de-sus']));
  });

  it('пункт із запланованої поїздки не губиться, хоч би де була людина', () => {
    const quiet = 'mali-selmentsi-velke-slemence';
    expect(pick(ODESA)).not.toContain(quiet);
    expect(pick(ODESA, [trip({ country: 'SK', start: '2027-01-03', end: '2027-01-09', crossingId: quiet })])).toContain(quiet);
  });

  it('де людина вже їздила, там стежимо теж', () => {
    const quiet = 'dzvinkove-lonya';
    expect(pick(ODESA)).not.toContain(quiet);
    expect(pick(ODESA, [trip({ country: 'HU', start: '2026-10-01', end: '2026-10-05', crossingId: quiet })])).toContain(quiet);
    expect(pick(ODESA, [], [quiet])).toContain(quiet);
  });

  it('за тих самих умов вибір той самий: зони не треба переставляти', () => {
    expect(pick(LVIV)).toEqual(pick({ lat: 49.8401, lon: 24.0301 }));
  });
});

describe('з якого боку кордону людина', () => {
  // Міста й села обабіч пунктів. Мапа тут помиляється на кілька кілометрів, тому питаємо не її, а напрямок від пункту.
  it.each<[string, Place, Place]>([
    ['krakivets-korczowa', { lat: 49.966, lon: 23.16 }, { lat: 49.945, lon: 23.07 }],
    ['shehyni-medyka', { lat: 49.797, lon: 22.99 }, { lat: 49.804, lon: 22.93 }],
    ['rava-ruska-hrebenne', { lat: 50.233, lon: 23.628 }, { lat: 50.287, lon: 23.567 }],
    ['yahodyn-dorohusk', { lat: 51.21, lon: 23.94 }, { lat: 51.165, lon: 23.785 }],
    ['uzhhorod-vysne-nemecke', { lat: 48.624, lon: 22.295 }, { lat: 48.667, lon: 22.245 }],
    ['chop-tysa-zahony', { lat: 48.432, lon: 22.206 }, { lat: 48.401, lon: 22.17 }],
    ['luzhanka-beregsurany', { lat: 48.19, lon: 22.62 }, { lat: 48.155, lon: 22.545 }],
    ['porubne-siret', { lat: 48.03, lon: 26.05 }, { lat: 47.95, lon: 26.067 }],
    ['solotvyno-sighetu', { lat: 47.962, lon: 23.87 }, { lat: 47.922, lon: 23.893 }],
  ])('%s', (id, home, away) => {
    expect(sideOf(crossing(id)!, home)).toBe('home');
    expect(sideOf(crossing(id)!, away)).toBe('away');
  });

  it('для кожного пункту знає, куди веде дорога з України', () => {
    for (const c of CROSSINGS) {
      const around = Array.from({ length: 8 }, (_, i) =>
        sideOf(c, { lat: c.lat + 0.03 * Math.cos((i * Math.PI) / 4), lon: c.lon + 0.045 * Math.sin((i * Math.PI) / 4) }),
      );
      expect([c.id, around.includes('home'), around.includes('away')]).toEqual([c.id, true, true]);
    }
  });

  it('далеко від пункту вірить уже мапі', () => {
    const krakivets = crossing('krakivets-korczowa')!;
    expect(sideOf(krakivets, LVIV)).toBe('home');
    expect(sideOf(krakivets, { lat: 50.04, lon: 22.0 })).toBe('away');
  });

  it('на самій лінії не вгадує', () => {
    const c = crossing('krakivets-korczowa')!;
    expect(sideOf(c, { lat: c.lat, lon: c.lon })).toBeNull();
  });
});
