import React from 'react';
import { Image, ImageSourcePropType, View } from 'react-native';

import { radii, ratio, sizes, useTheme } from '../theme';

// Wide photo: height measured from the laid-out width (aspectRatio alone is ignored by react-native-web here).
function Wide({ src, label }: { src: ImageSourcePropType; label?: string }) {
  const { colors } = useTheme();
  const [w, setW] = React.useState(0);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ width: '100%', height: w / ratio.wide, backgroundColor: colors.border, overflow: 'hidden' }}>
      <Image accessibilityIgnoresInvertColors accessibilityLabel={label} source={src} style={{ width: w, height: w / ratio.wide }} resizeMode="cover" />
    </View>
  );
}

// kind: wide = full-width 16:9; thumb = square thumbnail; logo = contained logo on a white tile (both schemes).
export function Photo({ src, kind = 'wide', round, label }: { src: ImageSourcePropType; kind?: 'wide' | 'thumb' | 'logo'; round?: boolean; label?: string }) {
  const { colors } = useTheme();
  if (kind === 'wide') return <Wide src={src} label={label} />;
  if (kind === 'thumb') {
    return <Image accessibilityLabel={label} source={src} style={{ width: sizes.thumb, height: sizes.thumb, borderRadius: radii.s, backgroundColor: colors.border }} resizeMode="cover" />;
  }
  return (
    <View style={{ width: sizes.logo, height: sizes.logo, borderRadius: round ? radii.pill : radii.s, backgroundColor: colors.logoBg }}>
      <Image accessibilityLabel={label} source={src} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
    </View>
  );
}
