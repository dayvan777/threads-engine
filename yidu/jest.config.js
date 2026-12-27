const preset = require('jest-expo/ios/jest-preset.js');

/** Логіка і екрани перевіряються в iOS-режимі (Platform.OS === 'ios'). */
module.exports = {
  preset: 'jest-expo/ios',
  // Анімації в тестах працюють без нативного модуля.
  resolver: 'react-native-reanimated/jest/resolver.js',
  setupFiles: [...preset.setupFiles, '<rootDir>/jest.setup.ts'],
  setupFilesAfterEnv: ['<rootDir>/jest.strict.ts'],
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
  moduleNameMapper: {
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // fast-check, pure-rand і @noble приходять як ESM, їх треба перетворити.
  // Перший екран у холодному кеші збирається довше за типові п'ять секунд.
  testTimeout: 30000,
  transformIgnorePatterns: preset.transformIgnorePatterns.map((p) =>
    p.replace('node_modules/(?!', 'node_modules/(?!(fast-check|pure-rand|@noble)|'),
  ),
};
