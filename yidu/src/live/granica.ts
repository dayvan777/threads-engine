import type { LiveReading } from '@/domain/queues';

/**
 * Офіційний безкоштовний сервіс польської митниці: очікування на виїзд із Польщі.
 * Джерело: granica.gov.pl, Ministerstwo Finansów, CC BY 4.0, години переведено у хвилини.
 * Опис: https://granica.gov.pl/index.php/en/help/webservice
 */
const URL_ = 'https://granica.gov.pl/Services/czasyService/soap_granica.php';

/** Назви підрозділів у сервісі → наші пункти. */
const UNITS: [unit: string, crossingId: string][] = [
  ['dorohusk', 'yahodyn-dorohusk'],
  ['zosin', 'ustyluh-zosin'],
  ['dolhobyczow', 'uhryniv-dolhobyczow'],
  ['hrebenne', 'rava-ruska-hrebenne'],
  ['budomierz', 'hrushiv-budomierz'],
  ['korczowa', 'krakivets-korczowa'],
  ['medyka', 'shehyni-medyka'],
  ['malhowice', 'nyzhankovychi-malhowice'],
  ['kroscienko', 'smilnytsia-kroscienko'],
];
/** Для легкових закрито: сервіс усе одно віддає число, але воно нічого не означає. */
const NO_CARS = new Set(['yahodyn-dorohusk']);

/** «2» або «1:30» → хвилини. Прочерк чи порожнє: даних немає. */
const toMinutes = (text: string): number | null => {
  const m = /^(\d{1,3})(?::([0-5]\d))?$/.exec(text.trim());
  return m ? Number(m[1]) * 60 + Number(m[2] ?? 0) : null;
};

const field = (xml: string, name: string): number | null => {
  for (const m of xml.matchAll(new RegExp(`<(?:\\w+:)?${name}(?:\\s[^>]*)?>([^<]*)<`, 'g'))) {
    const minutes = toMinutes(m[1]);
    if (minutes !== null) return minutes;
  }
  return null;
};

export const parseCzasy = (xml: string): { car: number | null; bus: number | null } => ({
  car: field(xml, 'czas_osobowe_wyjazd'),
  bus: field(xml, 'czas_autokary_wyjazd'),
});

export function warsawHour(at: number): { rok: number; miesiac: number; dzien: number; godzina: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Warsaw',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  return { rok: Number(parts.year), miesiac: Number(parts.month), dzien: Number(parts.day), godzina: Number(parts.hour) % 24 };
}

const request = (unit: string, at: number) => {
  const { rok, miesiac, dzien, godzina } = warsawHour(at);
  return `<?xml version="1.0" encoding="utf-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:g="granicaServiceOriginal"><soapenv:Body><g:getCzasy soapenv:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><dane_in><jednostka>${unit}</jednostka><rok>${rok}</rok><miesiac>${miesiac}</miesiac><dzien>${dzien}</dzien><godzina>${godzina}</godzina></dane_in></g:getCzasy></soapenv:Body></soapenv:Envelope>`;
};

/** Черги з Польщі в Україну. answered: хто відповів, навіть якщо даних немає. Не відповів ніхто: помилка. */
export async function fetchGranica(now: number, fetcher: typeof fetch = fetch): Promise<{ readings: LiveReading[]; answered: string[] }> {
  const results = await Promise.allSettled(
    UNITS.map(async ([unit, crossingId]): Promise<LiveReading[]> => {
      const response = await fetcher(URL_, {
        method: 'POST',
        headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: 'getCzasy' },
        body: request(unit, now),
      });
      if (!response.ok) throw new Error(`granica: ${response.status}`);
      const xml = await response.text();
      // Сторінка «сервіс недоступний» теж приходить зі статусом 200.
      if (!/<(?:\w+:)?czas_/.test(xml)) throw new Error('granica: not an answer');
      const { car, bus } = parseCzasy(xml);
      const base = { crossingId, direction: 'in' as const, at: now, source: 'granica' as const };
      return [
        ...(car !== null && !NO_CARS.has(crossingId) ? [{ ...base, mode: 'car' as const, minutes: car }] : []),
        ...(bus !== null ? [{ ...base, mode: 'bus' as const, minutes: bus }] : []),
      ];
    }),
  );
  const answered = UNITS.flatMap(([, id], i) => (results[i].status === 'fulfilled' ? id : []));
  if (answered.length === 0) throw new Error('granica: no answer');
  return { readings: results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])), answered };
}
