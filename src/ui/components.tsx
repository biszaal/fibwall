import type { ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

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
        { opacity: disabled ? 0.4 : pressed ? 0.82 : 1 },
      ]}
    >
      <Text
        style={[
          ui.buttonLabel,
          { color: kind === 'primary' ? theme.card : theme.ink },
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[ui.chip, selected ? ui.chipOn : null]}
    >
      <Text style={{ color: selected ? theme.card : theme.ink, fontWeight: '700' }}>{label}</Text>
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
