import { getStringAsync } from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { copied, dropIncoming, incoming } from './papers';

jest.mock('expo-clipboard', () => ({ getStringAsync: jest.fn() }));

jest.mock('expo-sharing', () => ({ getSharedPayloads: jest.fn(), clearSharedPayloads: jest.fn() }));
const sharing = jest.mocked(Sharing);
const give = (...list: { value: string; shareType: string }[]) =>
  sharing.getSharedPayloads.mockReturnValue(list as ReturnType<typeof Sharing.getSharedPayloads>);

test('текст беремо як є, файл за адресою', () => {
  give({ value: 'Рейс Київ - Краків', shareType: 'text' }, { value: 'file:///group/one/ticket.pdf', shareType: 'file' });
  expect(incoming()).toEqual([{ text: 'Рейс Київ - Краків' }, expect.objectContaining({ uri: 'file:///group/one/ticket.pdf' })]);
});

test('посилання не відкриваємо: для цього треба йти в мережу', () => {
  give({ value: 'https://example.com/booking/1', shareType: 'url' });
  expect(incoming()).toEqual([]);
});

test('збірка без розширення «Поділитись» (Expo Go) не падає', () => {
  const fail = () => {
    throw new Error('Missing ExpoShareIntoAppGroupId');
  };
  sharing.getSharedPayloads.mockImplementation(fail);
  sharing.clearSharedPayloads.mockImplementation(fail);
  expect(incoming()).toEqual([]);
  expect(dropIncoming).not.toThrow();
});

test('скопійований текст, а якщо телефон не дозволив, то порожньо', async () => {
  const clipboard = jest.mocked(getStringAsync);
  clipboard.mockResolvedValueOnce('Київ - Краків');
  expect(await copied()).toBe('Київ - Краків');
  clipboard.mockRejectedValueOnce(new Error('denied'));
  expect(await copied()).toBe('');
});
