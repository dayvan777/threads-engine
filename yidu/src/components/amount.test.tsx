import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { FONT } from '@/theme';
import { Amount } from './amount';

const fontOf = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).fontFamily;

test('цифри великі, а одиниці тихіші, хоча читається це одним рядком', async () => {
  await render(<Amount v="num">1 год 25 хв</Amount>);
  expect(screen.getByText('1 год 25 хв')).toBeOnTheScreen();
  expect(fontOf('25')).toBe(FONT.display);
  expect(fontOf('хв')).toBe(FONT.strong);
});

test('слова без цифр набрано так само велико, як число', async () => {
  await render(<Amount v="numL">Зачинено</Amount>);
  expect(fontOf('Зачинено')).toBe(FONT.display);
});

test('години роботи не розвалюються на частини', async () => {
  await render(<Amount v="num">06:00 – 20:00</Amount>);
  expect(fontOf('06:00')).toBe(FONT.display);
});
