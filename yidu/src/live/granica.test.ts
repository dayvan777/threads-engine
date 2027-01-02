import { fetchGranica, parseCzasy, warsawHour } from './granica';

const NOW = Date.UTC(2026, 11, 25, 12, 30); // 13:30 у Варшаві
const page = (text: string) => ({ ok: true, text: async () => text }) as Response;
const envelope = (inner: string) =>
  `<?xml version="1.0"?><SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/"><SOAP-ENV:Body><ns1:getCzasyResponse xmlns:ns1="granicaServiceOriginal"><dane_out>${inner}</dane_out></ns1:getCzasyResponse></SOAP-ENV:Body></SOAP-ENV:Envelope>`;

it('години з сервісу стають хвилинами, прочерк лишається «немає даних»', () => {
  const xml = envelope(
    '<czas_osobowe_wyjazd xsi:type="xsd:string">2</czas_osobowe_wyjazd><czas_autokary_wyjazd xsi:type="xsd:string">1:30</czas_autokary_wyjazd>',
  );
  expect(parseCzasy(xml)).toEqual({ car: 120, bus: 90 });
  expect(parseCzasy(envelope('<czas_osobowe_wyjazd>-</czas_osobowe_wyjazd><czas_autokary_wyjazd/>'))).toEqual({ car: null, bus: null });
  expect(parseCzasy(envelope('<czas_osobowe_wyjazd>0</czas_osobowe_wyjazd>'))).toEqual({ car: 0, bus: null });
  expect(parseCzasy('<html>Service unavailable</html>')).toEqual({ car: null, bus: null });
});

it('поле, яке приходить двічі, не затирається порожнім', () => {
  expect(parseCzasy(envelope('<czas_autokary_wyjazd>3</czas_autokary_wyjazd><czas_autokary_wyjazd></czas_autokary_wyjazd>')).bus).toBe(180);
});

it('питає поточну годину за Варшавою', () => {
  expect(warsawHour(NOW)).toEqual({ rok: 2026, miesiac: 12, dzien: 25, godzina: 13 });
  expect(warsawHour(Date.UTC(2026, 6, 1, 22, 30))).toEqual({ rok: 2026, miesiac: 7, dzien: 2, godzina: 0 });
});

it('збирає показання лише для дороги в Україну і терпить відмови окремих пунктів', async () => {
  const asked: string[] = [];
  const fetcher = (async (_: string, init: RequestInit) => {
    const unit = /<jednostka>(.*?)<\/jednostka>/.exec(String(init.body))![1];
    asked.push(unit);
    if (unit === 'zosin') throw new Error('network');
    if (unit === 'medyka' || unit === 'dorohusk')
      return page(envelope('<czas_osobowe_wyjazd>1</czas_osobowe_wyjazd><czas_autokary_wyjazd>2</czas_autokary_wyjazd>'));
    return page(unit === 'korczowa' ? '<html>Service unavailable</html>' : envelope('<czas_osobowe_wyjazd/><czas_autokary_wyjazd/>'));
  }) as typeof fetch;
  const { readings, answered } = await fetchGranica(NOW, fetcher);
  expect(asked).toHaveLength(9);
  // Порожні поля це відповідь «даних немає», а сторінка помилки не відповідь.
  expect(answered).toHaveLength(7);
  expect(answered).not.toContain('ustyluh-zosin');
  expect(answered).not.toContain('krakivets-korczowa');
  expect(readings).toEqual([
    // Дорогуськ закритий для легкових: число звідти хибне, його ховаємо.
    { crossingId: 'yahodyn-dorohusk', mode: 'bus', direction: 'in', minutes: 120, at: NOW, source: 'granica' },
    { crossingId: 'shehyni-medyka', mode: 'car', direction: 'in', minutes: 60, at: NOW, source: 'granica' },
    { crossingId: 'shehyni-medyka', mode: 'bus', direction: 'in', minutes: 120, at: NOW, source: 'granica' },
  ]);
});

it.each([
  [
    'немає мережі',
    async () => {
      throw new Error('network');
    },
  ],
  ['замість відповіді сторінка помилки', async () => page('<html>Service unavailable</html>')],
])('%s: це помилка, а не «черг немає»', async (_, fetcher) => {
  await expect(fetchGranica(NOW, fetcher as unknown as typeof fetch)).rejects.toThrow();
});
