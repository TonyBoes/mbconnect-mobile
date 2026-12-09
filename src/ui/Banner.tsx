import React from 'react';
import { Pressable } from 'react-native';

import { minTouch, radii, spacing, useTheme } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

export function Banner({ tone, icon, text, chevron, onPress }: { tone: 'success' | 'warning' | 'danger'; icon: IconName; text: string; chevron?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.m, backgroundColor: colors[tone].tint, borderRadius: radii.m, paddingHorizontal: spacing.l, paddingVertical: spacing.m }}>
      <Icon name={icon} size="l" c={tone} testID="banner-icon" />
      <Text v="headline" c={tone} style={{ flex: 1 }}>{text}</Text>
      {chevron ? <Icon name="chevron-forward" size="m" c={tone} /> : null}
    </Pressable>
  );
}
