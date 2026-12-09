import React from 'react';
import { Pressable, View } from 'react-native';

import type { Booth } from '../domain/passport';
import { hairline, minTouch, radii, sizes, spacing, unclampAbove, useTheme } from '../theme';
import { Icon, Text } from '../ui';
import { BoothImage } from './BoothImage';

/** Booths in two columns (one when the text is very large). A visited booth carries a check badge and says so to screen readers. */
export function BoothGrid({ booths, visited, onOpen }: { booths: Booth[]; visited?: boolean; onOpen: (boothId: string) => void }) {
  const { colors, fontScale } = useTheme();
  const wide = fontScale > unclampAbove;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.m }}>
      {booths.map((b) => (
        <Pressable
          key={b.id}
          accessibilityRole="button"
          accessibilityLabel={`${b.name}, ${b.location}${visited ? ', visited' : ''}`}
          onPress={() => onOpen(b.id)}
          style={{ flexBasis: wide ? '100%' : '47%', flexGrow: 1, minHeight: minTouch, backgroundColor: colors.surface, borderRadius: radii.m, borderWidth: hairline, borderColor: colors.border, overflow: 'hidden' }}
        >
          <BoothImage uri={b.image} label="" height={sizes.thumb * 1.5} radius={0} />
          {visited ? (
            <View style={{ position: 'absolute', top: spacing.s, right: spacing.s, backgroundColor: colors.surface, borderRadius: radii.pill }}>
              <Icon name="checkmark-circle" size="l" c="success" />
            </View>
          ) : null}
          <View style={{ padding: spacing.m, gap: spacing.xs }}>
            <Text v="headline">{b.name}</Text>
            <Text v="footnote" c="textSecondary">{b.location}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
