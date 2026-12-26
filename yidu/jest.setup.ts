/** Нативних модулів у тестах немає: сховище живе в пам'яті. */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
