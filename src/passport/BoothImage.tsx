import React, { useState } from 'react';
import { Image, View } from 'react-native';

import { radii, useTheme } from '../theme';
import { Icon } from '../ui';

/** A booth's picture, or the storefront icon when it has none or it fails to load. `height` is fixed; the width fills the box. */
export function BoothImage({ uri, label, alt, height, radius = radii.s }: { uri?: string; label: string; alt?: string; height: number; radius?: number }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <View style={{ height, borderRadius: radius, backgroundColor: colors.border, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      {uri && !failed ? (
        <Image accessibilityIgnoresInvertColors accessibilityLabel={alt ?? label} accessibilityRole={alt ? 'image' : undefined} accessible={alt ? true : undefined} source={{ uri }} onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      ) : (
        <Icon name="storefront-outline" size="xl" c="textSecondary" />
      )}
    </View>
  );
}
