import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hairline, minTouch, scaleCaps, spacing, useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

// Screen: safe-area gap, then EITHER a large title (tab roots) OR a nav header with a back chevron (pushed screens).
// `headerExtra` sits under the header and does not scroll (segment tabs).
export function Screen({ title, large, onBack, backLabel, children, padded = true, headerExtra }: { title?: string; large?: boolean; onBack?: () => void; backLabel?: string; children: React.ReactNode; padded?: boolean; headerExtra?: React.ReactNode }) {
  const { colors } = useTheme();
  const top = useSafeAreaInsets().top;
  const nav = title && !large;
  const cap = scaleCaps.header;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ height: top, backgroundColor: nav ? colors.surface : colors.background }} />
      {nav ? (
        <View style={{ backgroundColor: colors.surface, borderBottomWidth: hairline, borderBottomColor: colors.border, minHeight: minTouch, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.s }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', minWidth: minTouch * 2 }}>
            <Icon name="chevron-back" c="primary" max={cap} />
            {backLabel ? <Text c="primary" max={cap}>{backLabel}</Text> : null}
          </Pressable>
          <Text v="headline" align="center" max={cap} numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
          <View style={{ minWidth: minTouch * 2 }} />
        </View>
      ) : null}
      {headerExtra}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: padded ? spacing.l : 0, gap: spacing.l }}>
        {title && large ? <Text v="largeTitle" accessibilityRole="header">{title}</Text> : null}
        {children}
      </ScrollView>
    </View>
  );
}
