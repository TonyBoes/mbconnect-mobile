import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

import { hairline, radii, spacing, useTheme } from '../theme';

// A card cut into rows of a virtualised list: each row draws its own slice (side borders; top border and rounded
// corners on the first; bottom border and rounded corners on the last) so the rows join up as one card.
export type CardSlice = { first: boolean; last: boolean };

// Flat surface: hairline border, no shadow. `flush` = no inner padding (for image-led cards).
export function Card({ children, flush, slice, style }: { children: React.ReactNode; flush?: boolean; slice?: CardSlice; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const base: ViewStyle = { backgroundColor: colors.surface, borderRadius: radii.m, borderWidth: hairline, borderColor: colors.border, overflow: 'hidden', padding: flush ? 0 : spacing.l };
  const sliced: ViewStyle | null = slice
    ? {
        borderTopWidth: slice.first ? hairline : 0,
        borderBottomWidth: slice.last ? hairline : 0,
        borderTopLeftRadius: slice.first ? radii.m : 0,
        borderTopRightRadius: slice.first ? radii.m : 0,
        borderBottomLeftRadius: slice.last ? radii.m : 0,
        borderBottomRightRadius: slice.last ? radii.m : 0,
        // Rows carry their own vertical rhythm; the card's padding sits only at its two ends.
        paddingVertical: 0,
        paddingTop: !flush && slice.first ? spacing.l : 0,
        paddingBottom: !flush && slice.last ? spacing.l : 0,
      }
    : null;
  return <View style={[base, sliced, style]}>{children}</View>;
}
