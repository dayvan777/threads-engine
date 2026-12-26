/**
 * Будь-яка помилка в консолі валить тест: так React каже про пропущені ключі, зайві оновлення і зламану розмітку.
 * Мовчить лише одне службове повідомлення expo-router, якого немає в справжньому застосунку.
 */
const HARMLESS = "The action 'PRELOAD'";
let spy: jest.SpyInstance;

beforeEach(() => {
  spy = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  const said = spy.mock.calls.map((args) => args.map(String).join(' ')).filter((text) => !text.startsWith(HARMLESS));
  spy.mockRestore();
  expect(said).toEqual([]);
});
