import { Alert } from 'react-native';
import { create } from 'zustand';
import type { CountryCode } from '@/data/countries';
import type { Transport } from '@/domain/travel';
import type { Day } from '@/lib/dates';

/** `act`: одна дія поруч із повідомленням. Найчастіше це «Скасувати». */
export type Act = { label: string; /** Для VoiceOver, коли з одного слова не ясно. */ spoken?: string; run: () => void };
export type Toast = { id: number; text: string; act?: Act };
export type Confirm = { title: string; message: string; action: string; onConfirm: () => void };
/** Поїздка, яку щойно почали або закрили. end: null, коли людина в'їхала. */
export type StampShow = {
  id: number;
  country: CountryCode;
  start: Day;
  end: Day | null;
  transport?: Transport;
  /** Коли нашивка вже лягла на місце. */ after?: () => void;
};

type Overlay = { toast: Toast | null; confirm: Confirm | null; stamp: StampShow | null };

export const useOverlay = create<Overlay>(() => ({ toast: null, confirm: null, stamp: null }));

let counter = 0;

/** Коротке повідомлення. Функція замість дії це «Скасувати». */
export const showToast = (text: string, act?: Act | (() => void)) =>
  useOverlay.setState({
    toast: { id: ++counter, text, act: typeof act === 'function' ? { label: 'Скасувати', spoken: 'Скасувати дію', run: act } : act },
  });

export const showStamp = (stamp: Omit<StampShow, 'id'>) => useOverlay.setState({ stamp: { id: ++counter, ...stamp } });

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
