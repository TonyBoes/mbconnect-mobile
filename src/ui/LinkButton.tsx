import React from 'react';
import { Pressable } from 'react-native';

import { hairline, minTouch, opacity, radii, spacing, useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

// A full-width outlined button for opening a link or document; `disabled` while it is busy.
export function LinkButton({ label, icon, disabled, onPress }: { label: string; icon: 'open-outline' | 'document-text-outline'; disabled?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.s, borderWidth: hairline, borderColor: colors.controlBorder, borderRadius: radii.m, paddingHorizontal: spacing.l, opacity: disabled ? opacity.disabled : 1 }}
    >
      <Icon name={icon} size="m" c="primary" />
      <Text v="headline" c="primary" style={{ flex: 1, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
}
