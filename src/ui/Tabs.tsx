import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { hairline, minTouch, scaleCaps, spacing, useTheme } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

// Scrollable segment tabs. 48-point targets. Selected = bold label + check icon + underline + primary colour (never colour alone).
export function Tabs({ items, active, onChange }: { items: string[]; active: number; onChange?: (i: number) => void }) {
  const { colors } = useTheme();
  const cap = scaleCaps.header;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" style={{ flexGrow: 0, backgroundColor: colors.surface, borderBottomWidth: hairline, borderBottomColor: colors.border }} contentContainerStyle={{ paddingHorizontal: spacing.s }}>
      {items.map((s, i) => {
        const on = i === active;
        return (
          <Pressable key={s} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange?.(i)} style={{ minHeight: minTouch, minWidth: minTouch, paddingHorizontal: spacing.m, justifyContent: 'flex-end' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.m }}>
              {on ? <Icon name="checkmark" size="s" c="primary" max={cap} /> : null}
              <Text v="subhead" c={on ? 'primary' : 'textSecondary'} max={cap} style={{ fontWeight: on ? '700' : '500' }}>{s}</Text>
            </View>
            <View style={{ height: spacing.xs, borderRadius: spacing.xs, backgroundColor: on ? colors.primary : 'transparent' }} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
