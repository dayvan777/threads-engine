import * as Haptics from 'expo-haptics';
import { useStore } from '@/state/store';

const native = process.env.EXPO_OS === 'ios' || process.env.EXPO_OS === 'android';
const run = (action: () => Promise<void>) => {
  if (native && useStore.getState().settings.haptics) action().catch(() => {});
};

/** Тактильні відповіді. На вебі мовчать. */
export const haptic = {
  /** Крок стрічки часу, перемикач. */
  tick: () => run(() => Haptics.selectionAsync()),
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Удар штампа. */
  stamp: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
