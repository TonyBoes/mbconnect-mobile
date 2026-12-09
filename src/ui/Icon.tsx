import { Ionicons } from '@expo/vector-icons';
import React from 'react';

import { sizes, useTheme } from '../theme';
import { ColorName, resolveColor } from './Text';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

// Icons beside text scale with the text size. max = cap on that multiplier; fixed = never scale (tab bar).
export function Icon({ name, size = 'l', c = 'text', max, fixed, testID }: { name: IconName; size?: keyof typeof sizes.icon; c?: ColorName; max?: number; fixed?: boolean; testID?: string }) {
  const { colors, fontScale } = useTheme();
  const k = fixed ? 1 : Math.min(fontScale, max ?? Infinity);
  return <Ionicons name={name} size={sizes.icon[size] * k} color={resolveColor(colors, c)} testID={testID} accessible={false} />;
}
