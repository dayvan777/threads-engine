import { useColorScheme } from 'react-native';
import type { Theme } from './tokens';

export const useSystemScheme = (): 'light' | 'dark' => (useColorScheme() === 'dark' ? 'dark' : 'light');

/** На iPhone тло і смугу стану малює система. */
export const paintShell = (_theme: Theme): void => {};
