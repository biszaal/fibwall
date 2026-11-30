import * as Haptics from 'expo-haptics';

export async function buzz(
  kind: 'light' | 'medium' | 'success' | 'selection',
  enabled: boolean,
): Promise<void> {
  if (!enabled) return;
  try {
    if (kind === 'light') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (kind === 'medium') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else await Haptics.selectionAsync();
  } catch {
    // Some phones have no haptic motor.
  }
}
