const preset = require('jest-expo/web/jest-preset.js');
const ios = require('./jest.config.js');

/** Те, що існує лише в браузері: вікна, фокус, клавіатура. */
module.exports = {
  preset: 'jest-expo/web',
  resolver: ios.resolver,
  setupFiles: ['<rootDir>/jest.web.setup.ts', ...(preset.setupFiles ?? []), '<rootDir>/jest.setup.ts'],
  setupFilesAfterEnv: ios.setupFilesAfterEnv,
  testMatch: ['<rootDir>/src/**/*.webtest.ts', '<rootDir>/src/**/*.webtest.tsx'],
  moduleNameMapper: {
    // Свої шляхи йдуть першими: загальне «@/» з пресета перехопило б «@/assets».
    ...ios.moduleNameMapper,
    ...preset.moduleNameMapper,
    // Так само цей модуль підміняє Metro, коли збирає веб.
    '^@react-native/assets-registry/registry$': 'react-native-web/dist/modules/AssetRegistry',
  },
  transformIgnorePatterns: ios.transformIgnorePatterns,
};
