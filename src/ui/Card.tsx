import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

import { hairline, radii, spacing, useTheme } from '../theme';

// Flat surface: hairline border, no shadow. `flush` = no inner padding (for image-led cards).
export function Card({ children, flush, style }: { children: React.ReactNode; flush?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radii.m, borderWidth: hairline, borderColor: colors.border, overflow: 'hidden', padding: flush ? 0 : spacing.l }, style]}>
      {children}
    </View>
  );
}
