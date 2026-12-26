import { formatDateInput, isoToInput, parseDateInput } from './date-input';

it('сама ставить крапки, коли людина друкує цифри', () => {
  expect(formatDateInput('2')).toBe('2');
  expect(formatDateInput('251')).toBe('25.1');
  expect(formatDateInput('25122026')).toBe('25.12.2026');
  expect(formatDateInput('25122026999')).toBe('25.12.2026');
  expect(formatDateInput('25.12.2026')).toBe('25.12.2026');
});

it('читає лише дати, які існують', () => {
  expect(parseDateInput('25.12.2026')).toBe('2026-12-25');
  expect(parseDateInput('5.1.2027')).toBe('2027-01-05');
  expect(parseDateInput('31.02.2026')).toBeNull();
  expect(parseDateInput('25.12.26')).toBeNull();
  expect(parseDateInput('')).toBeNull();
});

it('показує збережену дату так, як її друкують', () => {
  expect(isoToInput('2027-01-05')).toBe('05.01.2027');
  expect(isoToInput(undefined)).toBe('');
});
