import { styleOf } from '@/data/embroidery';
import { whoseDays, widgetFit, widgetTimeline } from '@/domain/widget';
import { toDay } from '@/lib/dates';
import { offerPeople, showDays } from '.';
import { clothOf } from './skins';

/** Спільна пам'ять віджетів у iOS: що в неї записано. Порожніх значень вона не приймає: застосунок одразу падає. */
const mockStored: Record<string, { kind: string; value: unknown }> = {};
const mockStore = (key: string, kind: string, value: unknown) => {
  mockOnlyFull(value, key);
  mockStored[key] = { kind, value };
};
const mockOnlyFull = (value: unknown, path: string): void => {
  if (value === null || value === undefined) throw new Error(`iOS не збереже ${path}`);
  if (typeof value === 'object') for (const [key, one] of Object.entries(value)) mockOnlyFull(one, `${path}.${key}`);
};
const mockWidget = (name: string) => ({
  updateTimeline: (value: unknown) => mockStore(name, 'timeline', value),
  updateSnapshot: (value: unknown) => mockStore(name, 'snapshot', value),
  setConfigurationParameterEnum: (parameter: string, value: unknown) => mockStore(parameter, 'options', value),
});
jest.mock('expo', () => ({ ...jest.requireActual('expo'), requireOptionalNativeModule: () => ({}) }));
jest.mock('expo-widgets', () => ({
  createWidget: (name: string, _: string, initial: unknown) => {
    mockStore(`${name}.initial`, 'initial', initial);
    return mockWidget(name);
  },
  createLiveActivity: () => ({ getInstances: () => [] }),
}));

const olena = { id: 'a', name: 'Олена', child: false, status: { kind: 'visaFree' as const }, passport: {} };
const looks = { plus: true, style: styleOf('kosmach') };

test('обидва віджети знають ті самі дні: перший запис зараз, решта опівночі', () => {
  const today = toDay('2027-02-10');
  showDays(widgetTimeline({ trips: [], travelers: [olena], activeId: 'a' }, today, 3), looks);
  const { kind, value } = mockStored.DaysWidget;
  const entries = value as { date: Date; props: object }[];
  expect(kind).toBe('timeline');
  expect(Math.abs(entries[0].date.getTime() - Date.now())).toBeLessThan(5000);
  expect(entries.slice(1).map((e) => e.date.toString().slice(4, 21))).toEqual([
    'Feb 11 2027 00:00',
    'Feb 12 2027 00:00',
    'Feb 13 2027 00:00',
  ]);
  // Розмір екрана в тестах 750 на 1334.
  for (const e of entries)
    expect(e.props).toMatchObject({ plus: true, cloth: clothOf(looks.style), ...widgetFit({ width: 750, height: 1334 }) });
  expect((mockStored.PersonWidget.value as { props: object }[]).map((e) => e.props)).toEqual(entries.map((e) => e.props));
});

test('без людей лишається запрошення', () => {
  showDays([], looks);
  for (const name of ['DaysWidget', 'PersonWidget'])
    expect(mockStored[name]).toMatchObject({ kind: 'snapshot', value: { active: 0, people: [{ line: 'Відкрий Їду' }] } });
});

test('кого можна вибрати, пише в налаштування другого віджета', () => {
  const options = whoseDays([olena, { ...olena, id: 'b', name: 'Андрій' }]);
  offerPeople(options);
  expect(mockStored.who.value).toEqual(options);
});
