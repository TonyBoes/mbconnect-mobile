import React from 'react';
import { Pressable, View } from 'react-native';

import { hairline, minTouch, spacing, unclampAbove, useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

type Props = {
  title: string;
  subtitle?: string;
  meta?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  chevron?: boolean;
  last?: boolean;
  bold?: boolean;
  lines?: number;
  stack?: boolean; // above 1.3x text size: leading goes on its own line, trailing sits after the meta
  onPress?: () => void;
  disabled?: boolean; // shown but not available: announced as dimmed
};

export function ListRow({ title, subtitle, meta, leading, trailing, chevron, last, bold, lines, stack, onPress, disabled }: Props) {
  const { colors, fontScale } = useTheme();
  const divider = { borderBottomWidth: last ? 0 : hairline, borderBottomColor: colors.border };
  const role = onPress || disabled ? ('button' as const) : undefined;
  if (stack && fontScale > unclampAbove) {
    return (
      <Pressable testID="list-row" accessibilityRole={role} accessibilityState={disabled ? { disabled: true } : undefined} disabled={disabled} onPress={onPress} style={{ minHeight: minTouch, gap: spacing.s, paddingVertical: spacing.m, ...divider }}>
        {leading ? <View style={{ alignSelf: 'flex-start' }}>{leading}</View> : null}
        {meta || trailing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
            {meta ? <Text v="caption" c="textSecondary">{meta}</Text> : null}
            {trailing}
          </View>
        ) : null}
        <Text v={bold ? 'headline' : 'body'}>{title}</Text>
        {subtitle ? <Text v="footnote" c="textSecondary">{subtitle}</Text> : null}
      </Pressable>
    );
  }
  return (
    <Pressable testID="list-row" accessibilityRole={role} accessibilityState={disabled ? { disabled: true } : undefined} disabled={disabled} onPress={onPress} style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.m, paddingVertical: spacing.m, ...divider }}>
      {leading}
      <View style={{ flex: 1, gap: spacing.xs }}>
        {meta ? <Text v="caption" c="textSecondary">{meta}</Text> : null}
        <Text v={bold ? 'headline' : 'body'} clamp={lines}>{title}</Text>
        {subtitle ? <Text v="footnote" c="textSecondary" numberOfLines={lines}>{subtitle}</Text> : null}
      </View>
      {trailing}
      {chevron ? <Icon name="chevron-forward" size="m" c="textSecondary" /> : null}
    </Pressable>
  );
}
