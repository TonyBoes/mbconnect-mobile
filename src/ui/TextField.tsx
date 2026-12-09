import React from 'react';
import { TextInput, View } from 'react-native';

import { hairline, minTouch, radii, spacing, type, useTheme } from '../theme';
import { Text } from './Text';

/** A labelled text box. `numeric` and `email` pick the keyboard; `error` shows under the box. */
export function TextField({ label, value, onChange, max, numeric, email, error, onBlur, onSubmit, placeholder, capitalize }: { label: string; value: string; onChange: (v: string) => void; max?: number; numeric?: boolean; email?: boolean; error?: string | null; onBlur?: () => void; onSubmit?: () => void; placeholder?: string; capitalize?: 'none' | 'words' | 'characters' }) {
  const { colors, fontScale } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <Text v="footnote" c="textSecondary">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        maxLength={max}
        keyboardType={numeric ? 'number-pad' : email ? 'email-address' : 'default'}
        autoCapitalize={capitalize ?? (numeric || email ? 'none' : 'words')}
        autoCorrect={false}
        style={{ minHeight: minTouch, color: colors.text, backgroundColor: colors.background, borderWidth: hairline, borderColor: error ? colors.danger.text : colors.border, borderRadius: radii.m, paddingHorizontal: spacing.m, paddingVertical: spacing.s, fontSize: type.body.fontSize * fontScale }}
      />
      {error ? <Text v="footnote" c="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}
