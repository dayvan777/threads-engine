import * as Haptics from "expo-haptics";

/** Light feedback on the stepper, a firmer one for scan start/stop and a success note on save. */
export const haptics = {
  tick: () => void Haptics.selectionAsync().catch(() => {}),
  impact: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  success: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
};
