import { render, screen } from '@testing-library/react-native';
import { toDay } from '@/lib/dates';
import { Barcode } from './barcode';

const day = toDay('2027-02-10');
const shape = { stays: [], day, now: day, color: '#000000' };

it('з підписом штрихкод читається як малюнок', async () => {
  await render(<Barcode {...shape} label="Використано 0 з 90 днів" />);
  expect(screen.getByRole('image', { name: 'Використано 0 з 90 днів' })).toBeTruthy();
});

it('без підпису це прикраса, і VoiceOver її не бачить', async () => {
  await render(<Barcode {...shape} testID="bars" />);
  expect(screen.queryByRole('image')).toBeNull();
  expect(screen.queryByTestId('bars')).toBeNull();
  expect(screen.getByTestId('bars', { includeHiddenElements: true })).toBeTruthy();
});
