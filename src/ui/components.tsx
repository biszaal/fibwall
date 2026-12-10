import type { ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { MIN_TOUCH, useLayout } from './layout';
import { useScale } from './frame';
import { theme, ui } from './theme';

export function WallMark({ height = 84 }: { height?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height, width: 42, flexDirection: 'row', gap: 4 }}
    >
      <View style={{ flex: 1, backgroundColor: theme.wall, borderRadius: 3 }} />
      <View style={{ flex: 1, backgroundColor: theme.fib, borderRadius: 3 }} />
      <View style={{ flex: 1, backgroundColor: theme.truth, borderRadius: 3 }} />
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const { minTouch } = useLayout();
  const scale = useScale();
  const minHeight = Math.max(56, minTouch);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        kind === 'primary' ? ui.buttonPrimary : kind === 'secondary' ? ui.buttonSecondary : null,
        { minHeight, opacity: disabled ? 0.4 : pressed ? 0.82 : 1 },
      ]}
    >
      <Text
        style={[
          ui.buttonLabel,
          { color: kind === 'primary' ? theme.card : theme.ink, fontSize: Math.round(17 * scale) },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { minTouch } = useLayout();
  const scale = useScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[ui.chip, selected ? ui.chipOn : null, { minHeight: Math.max(MIN_TOUCH, minTouch) }]}
    >
      <Text style={{ color: selected ? theme.card : theme.ink, fontWeight: '700', fontSize: Math.round(16 * scale) }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Stack({
  children,
  gap = 12,
  style,
}: {
  children: ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[{ gap }, style]}>{children}</View>;
}
