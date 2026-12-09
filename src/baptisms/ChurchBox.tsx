import React from 'react';
import { Pressable, View } from 'react-native';

import { hairline, minTouch, radii, spacing, useTheme } from '../theme';
import { Button, Text } from '../ui';
import type { ChurchInfo } from './ChurchPicker';

/** The church field: a dashed prompt that opens the picker, then the chosen church with Change. */
export function ChurchBox({ church, onOpen }: { church: ChurchInfo | null; onOpen: () => void }) {
  const { colors } = useTheme();
  if (!church) {
    return (
      <Pressable accessibilityRole="button" onPress={onOpen} style={{ minHeight: minTouch, justifyContent: 'center', borderWidth: hairline, borderColor: colors.controlBorder, borderStyle: 'dashed', borderRadius: radii.m, paddingHorizontal: spacing.m, paddingVertical: spacing.s }}>
        <Text c="primary" align="center">Tap to provide church information</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ gap: spacing.m }}>
      <View>
        <Text v="footnote" c="textSecondary">Church name</Text>
        <Text v="headline">{church.name}</Text>
      </View>
      <View>
        <Text v="footnote" c="textSecondary">City</Text>
        <Text v="headline">{church.city}</Text>
      </View>
      <Button label="Change" accessibilityLabel="Change church" onPress={onOpen} />
    </View>
  );
}
