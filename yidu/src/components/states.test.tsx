import { fireEvent, render, screen } from '@testing-library/react-native';
import { toDay } from '@/lib/dates';
import { Chip } from './button';
import { Calendar } from './calendar';
import { List, Row } from './card';
import { Segmented, Stepper, Toggle } from './controls';

const nothing = () => {};

it('фішка каже, чи її вибрано', async () => {
  await render(<Chip label="Польща" selected onPress={nothing} />);
  expect(screen.getByRole('radio', { name: 'Польща' })).toBeChecked();
});

it('перемикач із кількох частин каже, яка вибрана', async () => {
  await render(
    <Segmented
      label="Чим їдеш"
      value="bus"
      options={[
        { value: 'bus', label: 'Автобус' },
        { value: 'car', label: 'Авто' },
      ]}
      onChange={nothing}
    />,
  );
  expect(screen.getByRole('radio', { name: 'Автобус' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Авто' })).not.toBeChecked();
});

it('рядок, відкритий поруч, позначено як вибраний', async () => {
  await render(
    <List>
      <Row title="Польща" selected onPress={nothing} />
      <Row title="Чехія" selected={false} onPress={nothing} />
    </List>,
  );
  expect(screen.getByRole('button', { name: 'Польща' })).toBeSelected();
  expect(screen.getByRole('button', { name: 'Чехія' })).not.toBeSelected();
});

it('краї вибраних дат у календарі позначено', async () => {
  const today = toDay('2026-12-25');
  await render(<Calendar value={{ start: toDay('2026-12-28'), end: null }} onPick={nothing} today={today} min={today} max={today + 60} />);
  expect(screen.getByRole('button', { name: /^28 грудня 2026/ })).toBeSelected();
  expect(screen.getByRole('button', { name: /^29 грудня 2026/ })).not.toBeSelected();
  expect(screen.getByRole('button', { name: /^24 грудня 2026/ })).toBeDisabled();
});

it('лічильник каже значення словами і рухається змахом', async () => {
  const onChange = jest.fn();
  await render(<Stepper label="На скільки днів" value={7} min={1} max={90} onChange={onChange} format={(n) => `${n} днів`} />);
  const stepper = screen.getByRole('adjustable', { name: 'На скільки днів' });
  expect(stepper).toHaveAccessibilityValue({ text: '7 днів' });
  await fireEvent(stepper, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(onChange).toHaveBeenCalledWith(8);
});

it('системний перемикач має назву і стан', async () => {
  await render(<Toggle title="Дитина до 18 років" value onChange={nothing} />);
  expect(screen.getByRole('switch', { name: 'Дитина до 18 років' })).toBeChecked();
});
