import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
const run = (f: () => Promise<void>) => { if (Platform.OS !== "web") void f().catch(() => undefined); };
/** Every vibration means one thing, so drivers can learn them without looking. */
export const feel = {
  tap: () => run(() => Haptics.selectionAsync()),
  notch: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  tear: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)),
  stamp: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  ok: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  no: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
