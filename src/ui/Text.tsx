import React from 'react';
import { StyleSheet, Text as RNText, TextProps } from 'react-native';

import { Colors, familyFor, type, TypeVariant, unclampAbove, useTheme } from '../theme';

export type ColorName = Exclude<keyof Colors, 'success' | 'warning' | 'danger'> | 'success' | 'warning' | 'danger';

export function resolveColor(colors: Colors, c: ColorName): string {
  return c === 'success' || c === 'warning' || c === 'danger' ? colors[c].text : colors[c];
}

type Props = TextProps & {
  v?: TypeVariant;
  c?: ColorName;
  align?: 'center' | 'left';
  fixed?: boolean; // ignore the phone's text size (tab bar)
  max?: number; // cap on the text-scale multiplier, like a native nav bar
  clamp?: number; // line limit, dropped above unclampAbove so titles never end in an ellipsis
};

export function Text({ v = 'body', c = 'text', align, fixed, max, clamp, style, numberOfLines, ...rest }: Props) {
  const { colors, fontScale } = useTheme();
  const t = type[v];
  const k = fixed ? 1 : Math.min(fontScale, max ?? Infinity);
  const lines = clamp === undefined ? numberOfLines : fontScale > unclampAbove ? undefined : clamp;
  const { fontWeight, fontStyle, ...extra } = StyleSheet.flatten(style) ?? {};
  return (
    <RNText
      {...rest}
      allowFontScaling={false} // scaling is done here, by the theme
      numberOfLines={lines}
      style={[{ fontFamily: familyFor(fontWeight ?? t.fontWeight, fontStyle === 'italic'), fontSize: t.fontSize * k, lineHeight: t.lineHeight * k, color: resolveColor(colors, c), textAlign: align }, extra]}
    />
  );
}
