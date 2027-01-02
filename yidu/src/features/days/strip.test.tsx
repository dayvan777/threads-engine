import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Trip } from '@/domain/travel';
import { toDay } from '@/lib/dates';
import { light } from '@/theme';
import { TimeStrip } from './strip';

const today = toDay('2026-12-25');
const onChange = jest.fn();
const trip: Trip = { id: 'a', travelerIds: ['o'], country: 'AT', start: '2027-01-03', end: '2027-01-10' };
const show = (day: number) => (
  <TimeStrip
    day={day}
    today={today}
    trips={[trip]}
    stays={[{ start: toDay(trip.start), end: toDay(trip.end!) }]}
    until={day + 74}
    opensOn={null}
    used={39}
    colors={light.field.go}
    scene={light.scene.go}
    mood="ok"
    sun={1}
    bleed={20}
    onChange={onChange}
    valueText=""
  />
);
const strip = () => screen.getByLabelText(/^Шкала часу/);
const layout = (width: number) => fireEvent(strip(), 'layout', { nativeEvent: { layout: { width, height: 90 } } });
/** Шкала починається за 180 днів до сьогодні, один день це 6 точок. */
const scrollTo = (iso: string, width = 350) =>
  fireEvent.scroll(screen.getByTestId('strip'), {
    nativeEvent: { contentOffset: { x: (toDay(iso) - (today - 180)) * 6, y: 0 }, layoutMeasurement: { width, height: 90 } },
  });

beforeEach(async () => {
  onChange.mockClear();
  await render(show(today));
  await layout(350);
});

it('гортання пальцем змінює день', async () => {
  await scrollTo('2026-12-28');
  expect(onChange).toHaveBeenCalledWith(toDay('2026-12-28'));
});

it('схована вкладка скидає прокрутку, але день лишається', async () => {
  await layout(0);
  await scrollTo('2026-06-28');
  await layout(350);
  expect(onChange).not.toHaveBeenCalled();
});

it('браузер сказав про скинуту прокрутку раніше, ніж про сховану вкладку: день лишається', async () => {
  await scrollTo('2026-06-28', 0);
  await layout(0);
  await layout(350);
  expect(onChange).not.toHaveBeenCalled();
});

it('після повернення на вкладку шкала знову слухає палець', async () => {
  await layout(0);
  await layout(350);
  await scrollTo('2026-12-26');
  expect(onChange).toHaveBeenCalledWith(toDay('2026-12-26'));
});

it('над вказівником дата, а в день поїздки країна; дотик повертає до сьогодні', async () => {
  // Для ока: VoiceOver чує дату від самої шкали.
  expect(screen.getByText('Сьогодні', { includeHiddenElements: true })).toBeTruthy();
  await screen.rerender(show(today + 40));
  expect(screen.getByText('ср, 3 лют')).toBeOnTheScreen();
  await screen.rerender(show(toDay('2027-01-05')));
  expect(screen.getByText('Австрія, 5 січ')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Повернутись до сьогодні' }));
  expect(onChange).toHaveBeenCalledWith(today);
});
