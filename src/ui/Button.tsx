import React from 'react';
import { Pressable } from 'react-native';

import { hairline, minTouch, opacity, radii, spacing, useTheme } from '../theme';
import { Text } from './Text';

// A full-width outlined button (filled = the main action of a dialog) with a centred label, for in-app actions (go to a list).
export function Button({ label, onPress, accessibilityLabel, disabled, filled }: { label: string; onPress: () => void; accessibilityLabel?: string; disabled?: boolean; filled?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={{ opacity: disabled ? opacity.disabled : 1, minHeight: minTouch, alignItems: 'center', justifyContent: 'center', borderWidth: hairline, borderColor: filled ? colors.primary : colors.controlBorder, borderRadius: radii.m, backgroundColor: filled ? colors.primary : colors.surface, paddingHorizontal: spacing.l, paddingVertical: spacing.s }}>
      <Text v="headline" style={{ fontWeight: '500' }} c={filled ? 'onPrimary' : 'primary'} align="center">{label}</Text>
    </Pressable>
  );
}
