import { fireEvent, screen, within } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import type { Trip } from '@/domain/travel';
import { today } from '@/lib/dates';
import { demoData } from '@/state/demo';
import { useStore } from '@/state/store';

jest.mock('expo-notifications', () => require('@/testing/notifications').module);

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 25, 12) });
  useStore.setState({ ...demoData(today()), drafts: {}, onboarded: true, ready: true });
});

const open = (path: string) => renderRouter('./src/app', { initialUrl: path });
/** Під шторкою лишаються вкладки, і в «Плану» теж є календар. Дивимось лише на шторку. */
const sheet = () => {
  let node = screen.getByRole('button', { name: 'Зберегти поїздку' });
  while (!within(node).queryByRole('header', { name: /^(Нова поїздка|Змінити поїздку)$/ })) node = node.parent!;
  return within(node);
};
const tap = (name: RegExp | string) => fireEvent.press(sheet().getByRole('button', { name }));
const chosen = (role: 'radio' | 'checkbox', name: string) => expect(sheet().getByRole(role, { name }));

describe('нова поїздка', () => {
  it('випадково закрита шторка нічого не губить', async () => {
    await open('/trip');
    await fireEvent.press(sheet().getByRole('radio', { name: 'Чехія' }));
    await fireEvent.press(sheet().getByRole('checkbox', { name: 'Андрій' }));
    await tap(/^27 грудня 2026/);
    await screen.unmount();
    await open('/trip');
    expect(screen.getByText(/ще не збережено/)).toBeTruthy();
    chosen('radio', 'Чехія').toBeChecked();
    chosen('checkbox', 'Андрій').toBeChecked();
    await tap(/^29 грудня 2026/);
    await tap('Зберегти поїздку');
    expect(useStore.getState().trips.at(-1)).toMatchObject({
      country: 'CZ',
      start: '2026-12-27',
      end: '2026-12-29',
      travelerIds: ['olena', 'andrii'],
    });
    expect(useStore.getState().drafts.trip).toBeUndefined();
  });

  it('дати щойно знайшлись у фото: це не «минулий раз»', async () => {
    useStore.getState().keepDraft('trip', { country: 'CZ', who: ['olena'], start: '2026-12-20', end: '2026-12-22', open: false });
    await open('/trip?from=photos');
    chosen('radio', 'Чехія').toBeChecked();
    expect(screen.queryByText(/ще не збережено/)).toBeNull();
  });

  it('дати можна позначити приблизними, а згодом уточнити', async () => {
    useStore.getState().keepDraft('trip', { country: 'CZ', who: ['olena'], start: '2026-12-20', end: '2026-12-22', open: false });
    await open('/trip?from=photos');
    await fireEvent(sheet().getByRole('switch', { name: /^Дати приблизні/ }), 'press');
    await tap('Зберегти поїздку');
    const saved = useStore.getState().trips.at(-1)!;
    expect(saved).toMatchObject({ country: 'CZ', rough: true });
    await screen.unmount();
    await open(`/trip?id=${saved.id}`);
    await fireEvent.press(screen.getByRole('button', { name: 'Уточнити дати' }));
    await fireEvent(sheet().getByRole('switch', { name: /^Дати приблизні/ }), 'press');
    await tap('Зберегти поїздку');
    expect(useStore.getState().trips.find((t) => t.id === saved.id)).not.toHaveProperty('rough');
  });

  it('людини з чернетки вже немає: поїздка лишається за тим, чий лічильник відкрито', async () => {
    useStore.getState().keepDraft('trip', { country: 'CZ', who: ['gone'], start: null, end: null, open: false });
    await open('/trip');
    chosen('checkbox', 'Олена').toBeChecked();
  });

  it('почати можна з чистого аркуша', async () => {
    useStore.getState().keepDraft('trip', { country: 'CZ', who: ['olena'], start: null, end: null, open: false });
    await open('/trip');
    await tap('Почати заново');
    chosen('radio', 'Польща').toBeChecked();
    expect(screen.queryByText(/ще не збережено/)).toBeNull();
  });
});

describe('збережена поїздка', () => {
  it('у редакторі ті самі дати, що й у відповіді, навіть якщо їх щойно посунули', async () => {
    await open('/trip?id=d9');
    await fireEvent.press(screen.getByRole('button', { name: 'Виїхати на день раніше' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Змінити поїздку' }));
    expect(sheet().getAllByText(/^3\u2060?–\u2060?9\sсічня,\s7\sднів$/)[0]).toBeTruthy();
    expect(sheet().queryByText(/8\sднів/)).toBeNull();
  });

  it('того, кому заважає паспорт, можна прибрати, і це скасовується', async () => {
    const who = () => useStore.getState().trips.find((t) => t.id === 'd9')?.travelerIds;
    await open('/trip?id=d9');
    await fireEvent.press(screen.getByRole('button', { name: 'Прибрати з поїздки: Софійка' }));
    expect(who()).toEqual(['olena', 'andrii']);
    expect(screen.getByText('Можна їхати')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Скасувати дію' }));
    expect(who()).toEqual(['olena', 'andrii', 'sofiia']);
  });

  it('її правки в чернетку нової не потрапляють', async () => {
    await open('/trip?id=d9');
    await fireEvent.press(screen.getByRole('button', { name: 'Змінити поїздку' }));
    await fireEvent.press(sheet().getByRole('radio', { name: 'Чехія' }));
    expect(useStore.getState().drafts.trip).toBeUndefined();
    await tap('Зберегти поїздку');
    expect(useStore.getState().trips.find((t) => t.id === 'd9')?.country).toBe('CZ');
  });
});

describe('поїздка без дати виїзду', () => {
  const saved = (id: string) => useStore.getState().trips.find((t) => t.id === id);
  const there = (start: string, travelerIds = ['olena']): Trip => ({ id: 'x', travelerIds, country: 'PL', start, end: null });
  const edit = async (id: string) => {
    await open(`/trip?id=${id}`);
    await fireEvent.press(screen.getByRole('button', { name: 'Змінити поїздку' }));
  };
  const still = async (on: boolean) => {
    await fireEvent.press(sheet().getByRole('switch', { name: 'Ще там' }));
    if (on) expect(sheet().getByRole('switch', { name: 'Ще там' })).toBeChecked();
    else expect(sheet().getByRole('switch', { name: 'Ще там' })).not.toBeChecked();
  };

  it('«Ще там» прибирає дату виїзду, яка вже стояла', async () => {
    await edit('d8');
    await still(true);
    await tap('Зберегти поїздку');
    expect(saved('d8')).toMatchObject({ start: '2026-12-06', end: null });
  });

  it('вимкнений перемикач знову питає про день виїзду', async () => {
    await edit('d8');
    await still(true);
    await still(false);
    await tap('Зберегти поїздку');
    expect(sheet().getByText(/Вибери день виїзду/)).toBeTruthy();
    expect(saved('d8')).toMatchObject({ end: '2026-12-09' });
  });

  it('дотик до пізнішого дня ставить виїзд, а не починає все спочатку', async () => {
    useStore.setState({ trips: [there('2026-12-06')] });
    await edit('x');
    await tap(/^20 грудня 2026/);
    await tap('Зберегти поїздку');
    expect(saved('x')).toMatchObject({ start: '2026-12-06', end: '2026-12-20' });
  });

  it("дотик до ранішого дня виправляє в'їзд, і поїздка лишається незавершеною", async () => {
    useStore.setState({ trips: [there('2026-12-06')] });
    await edit('x');
    await tap(/^4 грудня 2026/);
    await tap('Зберегти поїздку');
    expect(saved('x')).toMatchObject({ start: '2026-12-04', end: null });
  });

  it("в'їзд сьогодні вже відмітили: паспорт попереджає, але «не пустять» не каже", async () => {
    useStore.setState((s) => ({
      travelers: s.travelers.map((t) => (t.id === 'olena' ? { ...t, passport: { expires: '2027-02-10' } } : t)),
      trips: [there('2026-12-25')],
    }));
    await open('/trip?id=x');
    expect(screen.getByText('Можна, але перевір паспорт')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Змінити поїздку' }));
    expect(sheet().queryByText('Паспорт не підходить')).toBeNull();
  });
});

it('захист діяв лише частину поїздки: повертаються тільки дні після нього', async () => {
  useStore.setState((s) => ({
    travelers: [{ ...s.travelers[0], status: { kind: 'protection', country: 'PL', until: '2026-12-07' } }],
    trips: [{ id: 'x', travelerIds: ['olena'], country: 'PL', start: '2026-12-06', end: '2026-12-09' }],
  }));
  await open('/trip?id=x');
  expect(screen.getByText(/^6\u2060?–\u2060?7\sчервня(\s2027)?, по одному щодня\.$/)).toBeTruthy();
});
