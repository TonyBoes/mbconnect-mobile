import React from 'react';
import { Pressable, View } from 'react-native';

import { hairline, minTouch, radii, spacing, useTheme } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

export type Tone = 'neutral' | 'selected' | 'success' | 'warning' | 'danger';

// Status chips carry text AND (optionally) an icon, never colour alone. When tappable, the hit box is
// minTouch tall and the visible pill is centred in it.
export function Chip({ label, tone = 'neutral', icon, onPress }: { label: string; tone?: Tone; icon?: IconName; onPress?: () => void }) {
  const { colors } = useTheme();
  const bg = tone === 'selected' ? colors.primary : tone === 'neutral' ? colors.surface : colors[tone].tint;
  const fg = tone === 'selected' ? 'onPrimary' : tone === 'neutral' ? 'text' : tone;
  const pill = (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: bg, borderRadius: radii.pill, paddingHorizontal: spacing.m, paddingVertical: spacing.xs, borderWidth: tone === 'neutral' ? hairline : 0, borderColor: onPress ? colors.controlBorder : colors.border }}>
      {icon ? <Icon name={icon} size="s" c={fg} testID="chip-icon" /> : null}
      <Text v="caption" c={fg} style={{ fontWeight: tone === 'selected' ? '700' : '400' }}>{label}</Text>
    </View>
  );
  if (!onPress) return pill;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: tone === 'selected' }} onPress={onPress} style={{ alignSelf: 'flex-start', minHeight: minTouch, justifyContent: 'center' }}>
      {pill}
    </Pressable>
  );
}
