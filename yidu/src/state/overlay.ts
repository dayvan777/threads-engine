import { Alert } from 'react-native';
import { create } from 'zustand';
import type { CountryCode } from '@/data/countries';
import type { Transport } from '@/domain/travel';
import type { Day } from '@/lib/dates';

export type Toast = { id: number; text: string; undo?: () => void };
export type Confirm = { title: string; message: string; action: string; onConfirm: () => void };
/** Поїздка, яку щойно почали або закрили. end: null, коли людина в'їхала. */
export type StampShow = { id: number; country: CountryCode; start: Day; end: Day | null; transport?: Transport };

type Overlay = { toast: Toast | null; confirm: Confirm | null; stamp: StampShow | null };

export const useOverlay = create<Overlay>(() => ({ toast: null, confirm: null, stamp: null }));

let counter = 0;

export const showToast = (text: string, undo?: () => void) =>
  useOverlay.setState({ toast: { id: ++counter, text, undo } });

export const showStamp = (stamp: Omit<StampShow, 'id'>) =>
  useOverlay.setState({ stamp: { id: ++counter, ...stamp } });

/** Перепитує перед незворотною дією. На iOS це системний діалог, на вебі власний. */
export function askConfirm(confirm: Confirm) {
  if (process.env.EXPO_OS === 'web') {
    useOverlay.setState({ confirm });
    return;
  }
  Alert.alert(confirm.title, confirm.message, [
    { text: 'Скасувати', style: 'cancel' },
    { text: confirm.action, style: 'destructive', onPress: confirm.onConfirm },
  ]);
}
