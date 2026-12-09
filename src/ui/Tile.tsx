import React from 'react';
import { Image, Pressable, View } from 'react-native';

import { opacity, radii, sizes, spacing, useTheme } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

// Navy tile: icon + label. The parent (Grid) decides the column width.
// `image` fills the tile instead (the label then only names it for screen readers); a failed load drops back to the icon.
// `disabled` shows a tile that cannot be used yet, with `note` saying why.
export function Tile({ icon, label, image, disabled, note, onPress }: { icon: IconName; label: string; image?: string; disabled?: boolean; note?: string; onPress?: () => void }) {
  const { colors } = useTheme();
  const [failed, setFailed] = React.useState<string | null>(null);
  const showImage = !!image && failed !== image;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showImage ? label : undefined}
      accessibilityState={disabled ? { disabled: true } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={{ flex: 1, backgroundColor: colors.brandNavy, borderRadius: radii.m, minHeight: sizes.tileMin, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: disabled ? opacity.tileDisabled : 1 }}
    >
      {showImage ? (
        <Image testID="tile-image" accessibilityIgnoresInvertColors source={{ uri: image }} onError={() => setFailed(image)} style={{ width: '100%', height: sizes.tileMin }} resizeMode="cover" />
      ) : (
        <View style={{ alignItems: 'center', gap: spacing.s, padding: spacing.m }}>
          <Icon name={icon} size="xl" c="onBrand" />
          <Text v="headline" c="onBrand" align="center">{label}</Text>
          {note ? <Text v="footnote" c="onBrand" align="center">{note}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

/** `spanLast`: a last tile alone on its row takes the whole row instead of leaving a gap. */
export function Grid({ cols, spanLast, testID, children }: { cols: number; spanLast?: boolean; testID?: string; children: React.ReactNode }) {
  const kids = React.Children.toArray(children);
  const rows: React.ReactNode[][] = [];
  for (let i = 0; i < kids.length; i += cols) rows.push(kids.slice(i, i + cols));
  return (
    <View testID={testID} style={{ gap: spacing.m }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: spacing.m }}>
          {r}
          {spanLast ? null : Array.from({ length: cols - r.length }).map((_, k) => <View key={`pad${k}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}
