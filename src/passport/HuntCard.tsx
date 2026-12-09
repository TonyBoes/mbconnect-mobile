import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import { hairline, minTouch, radii, sizes, spacing, useTheme } from '../theme';
import { Icon, ProgressBar, Text } from '../ui';

/** One hunt in the hub: picture (or the map icon), name, a progress bar when there is progress to show, and a status line. */
export function HuntCard({ name, image, done, total, status, complete, onPress }: { name: string; image?: string; done?: number; total?: number; status: string; complete?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const showImage = !!image && !failed;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${status}`}
      onPress={onPress}
      style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.m, backgroundColor: colors.surface, borderRadius: radii.m, borderWidth: hairline, borderColor: colors.border, padding: spacing.m }}
    >
      {showImage ? (
        <Image accessibilityIgnoresInvertColors source={{ uri: image }} onError={() => setFailed(true)} style={{ width: sizes.thumb, height: sizes.thumb, borderRadius: radii.s, backgroundColor: colors.border }} resizeMode="cover" />
      ) : (
        <View style={{ width: sizes.thumb, height: sizes.thumb, borderRadius: radii.s, backgroundColor: colors.brandNavy, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="trophy-outline" size="xl" c="onBrand" />
        </View>
      )}
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text v="headline">{name}</Text>
        {total !== undefined ? <ProgressBar done={done ?? 0} total={total} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          {complete ? <Icon name="checkmark-circle" size="s" c="success" /> : null}
          <Text v="footnote" c={complete ? 'success' : 'textSecondary'}>{status}</Text>
        </View>
      </View>
      <Icon name="chevron-forward" size="m" c="textSecondary" />
    </Pressable>
  );
}
