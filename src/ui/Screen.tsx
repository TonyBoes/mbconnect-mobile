import React from 'react';
import { FlatList, Pressable, ScrollView, View, type ListRenderItem } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hairline, minTouch, scaleCaps, spacing, useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

// Screen: safe-area gap, then EITHER a large title (tab roots) OR a nav header with a back chevron (pushed screens).
// `headerExtra` sits under the header and does not scroll (segment tabs).
// `list`: long lists render in a virtualised FlatList (only the rows near the screen exist). `children` then scroll
// as the list's header, above the rows, and `list.footer` below them. `itemGap` is the space between rows.
export type ScreenList<T> = { data: T[]; renderItem: ListRenderItem<T>; keyExtractor: (item: T) => string; footer?: React.ReactNode; itemGap?: number };

export function Screen<T = never>({ title, large, onBack, backLabel, children, padded = true, headerExtra, list }: { title?: string; large?: boolean; onBack?: () => void; backLabel?: string; children?: React.ReactNode; padded?: boolean; headerExtra?: React.ReactNode; list?: ScreenList<T> }) {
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
          <Text v="headline" align="center" max={cap} clamp={1} accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
          <View style={{ minWidth: minTouch * 2 }} />
        </View>
      ) : null}
      {headerExtra}
      {list ? (
        <FlatList
          testID="screen-list"
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: padded ? spacing.l : 0, gap: list.itemGap ?? spacing.l }}
          data={list.data}
          renderItem={list.renderItem}
          keyExtractor={list.keyExtractor}
          // A short first screenful and a window of a few screens either side: the archive and calendar can hold hundreds of rows.
          initialNumToRender={12}
          windowSize={7}
          // The header holds everything above the rows; a row-less gap of one step separates it from the first row.
          ListHeaderComponent={
            <View style={{ gap: spacing.l, marginBottom: list.itemGap === 0 ? spacing.l : 0 }}>
              {title && large ? <Text v="largeTitle" accessibilityRole="header">{title}</Text> : null}
              {children}
            </View>
          }
          ListFooterComponent={list.footer ? <View style={{ gap: spacing.l }}>{list.footer}</View> : undefined}
        />
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: padded ? spacing.l : 0, gap: spacing.l }}>
          {title && large ? <Text v="largeTitle" accessibilityRole="header">{title}</Text> : null}
          {children}
        </ScrollView>
      )}
    </View>
  );
}
