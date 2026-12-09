import React from 'react';
import { Pressable } from 'react-native';

import { hairline, minTouch, radii, spacing, useTheme } from '../theme';
import { Text } from './Text';

// A full-width outlined button with a centred label, for in-app actions (go to a list).
export function Button({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={{ minHeight: minTouch, alignItems: 'center', justifyContent: 'center', borderWidth: hairline, borderColor: colors.border, borderRadius: radii.m, backgroundColor: colors.surface, paddingHorizontal: spacing.l, paddingVertical: spacing.s }}>
      <Text v="headline" c="primary" align="center">{label}</Text>
    </Pressable>
  );
}
