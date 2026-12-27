import * as Haptics from 'expo-haptics';
import { useStore } from '@/state/store';
import { play } from './sounds';

const native = process.env.EXPO_OS === 'ios' || process.env.EXPO_OS === 'android';
const run = (action: () => Promise<void>) => {
  if (native && useStore.getState().settings.haptics) action().catch(() => {});
};

const tick = () => run(() => Haptics.selectionAsync());
const tap = () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
const good = () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));

/** Відповіді на дотик. Вібрації на вебі немає, звук є. Звучать лише події, а не кожен дотик. */
export const haptic = {
  /** Крок стрічки часу, вибір із кількох. */
  tick,
  tap,
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  /** Перемикач «так» чи «ні». */
  flip: () => {
    tick();
    play('tick');
  },
  /** Удар штампа. */
  stamp: () => {
    run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
    play('stamp');
  },
  success: () => {
    good();
    play('success');
  },
  /** Щось пришито: вишивка, іконка, смужка на рушнику. */
  sew: () => {
    good();
    play('stitch');
  },
  /** Склянка чаю в черзі. */
  tea: () => {
    tap();
    play('tea');
  },
  /** Клек клекоче. */
  clack: () => {
    tap();
    play('clack');
  },
};
