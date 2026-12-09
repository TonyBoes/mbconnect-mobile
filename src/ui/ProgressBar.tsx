import React from 'react';
import { View } from 'react-native';

import { radii, sizes, useTheme } from '../theme';

/** A thin bar showing `done` of `total` (nothing filled when total is 0). Decorative: say the numbers in text beside it. */
export function ProgressBar({ done, total }: { done: number; total: number }) {
  const { colors } = useTheme();
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <View accessible={false} style={{ height: sizes.progress, borderRadius: radii.pill, backgroundColor: colors.border, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: colors.primary }} />
    </View>
  );
}
