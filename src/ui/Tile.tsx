import React from 'react';
import { Pressable, View } from 'react-native';

import { radii, sizes, spacing, useTheme } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

// Navy tile: icon + label. The parent (Grid) decides the column width.
export function Tile({ icon, label, onPress }: { icon: IconName; label: string; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ flex: 1, backgroundColor: colors.brandNavy, borderRadius: radii.m, minHeight: sizes.tileMin, alignItems: 'center', justifyContent: 'center', gap: spacing.s, padding: spacing.m }}>
      <Icon name={icon} size="xl" c="onBrand" />
      <Text v="headline" c="onBrand" align="center">{label}</Text>
    </Pressable>
  );
}

export function Grid({ cols, children }: { cols: number; children: React.ReactNode }) {
  const kids = React.Children.toArray(children);
  const rows: React.ReactNode[][] = [];
  for (let i = 0; i < kids.length; i += cols) rows.push(kids.slice(i, i + cols));
  return (
    <View style={{ gap: spacing.m }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: spacing.m }}>
          {r}
          {Array.from({ length: cols - r.length }).map((_, k) => <View key={`pad${k}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}
