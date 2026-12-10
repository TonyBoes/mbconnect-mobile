import React from 'react';
import { Image, ImageSourcePropType, View } from 'react-native';

import { radii, ratio, sizes, useTheme } from '../theme';

// Wide photo: height measured from the laid-out width (aspectRatio alone is ignored by react-native-web here).
function Wide({ src, label, role }: { src: ImageSourcePropType; label?: string; role?: 'image' }) {
  const { colors } = useTheme();
  const [w, setW] = React.useState(0);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ width: '100%', height: w / ratio.wide, backgroundColor: colors.border, overflow: 'hidden' }}>
      <Image accessibilityIgnoresInvertColors accessibilityLabel={label} accessibilityRole={role} accessible={role ? true : undefined} source={src} style={{ width: w, height: w / ratio.wide }} resizeMode="cover" />
    </View>
  );
}

// kind: wide = full-width 16:9; thumb = square thumbnail; logo = contained logo on a white tile (both schemes).
// alt: the dashboard's description of a picture that stands on its own; it is announced as an image. Without it, `label` as before.
export function Photo({ src, kind = 'wide', round, label, alt }: { src: ImageSourcePropType; kind?: 'wide' | 'thumb' | 'logo'; round?: boolean; label?: string; alt?: string }) {
  const { colors } = useTheme();
  const role = alt ? ('image' as const) : undefined;
  if (alt) label = alt;
  if (kind === 'wide') return <Wide src={src} label={label} role={role} />;
  if (kind === 'thumb') {
    return <Image accessibilityLabel={label} accessibilityRole={role} accessible={role ? true : undefined} source={src} style={{ width: sizes.thumb, height: sizes.thumb, borderRadius: radii.s, backgroundColor: colors.border }} resizeMode="cover" />;
  }
  return (
    <View style={{ width: sizes.logo, height: sizes.logo, borderRadius: round ? radii.pill : radii.s, backgroundColor: colors.logoBg }}>
      <Image accessibilityLabel={label} accessibilityRole={role} accessible={role ? true : undefined} source={src} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
    </View>
  );
}
