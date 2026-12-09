import React from 'react';
import { Pressable } from 'react-native';

import { minTouch, spacing } from '../theme';
import { Icon } from './Icon';
import { Text } from './Text';

export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.m }}>
      <Icon name={checked ? 'checkbox' : 'square-outline'} c={checked ? 'primary' : 'textSecondary'} />
      <Text style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}
