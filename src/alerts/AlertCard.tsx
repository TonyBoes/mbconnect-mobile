import React from 'react';
import { Linking, Pressable, View } from 'react-native';

import type { Alert } from '../domain/alerts';
import { isSafeUrl } from '../html/parseHtml';
import { HtmlContent } from '../html/HtmlContent';
import { hairline, minTouch, radii, spacing, useTheme } from '../theme';
import { Card, Icon, Photo, Text } from '../ui';

const tones = ['success', 'warning', 'danger'] as const;

function LinkButton({ label, icon, disabled, onPress }: { label: string; icon: 'open-outline' | 'document-text-outline'; disabled?: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.s, borderWidth: hairline, borderColor: colors.border, borderRadius: radii.m, paddingHorizontal: spacing.l, opacity: disabled ? 0.5 : 1 }}
    >
      <Icon name={icon} size="m" c="primary" />
      <Text v="headline" c="primary" style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

/** One alert. The dashboard's colour (danger, warning, success) tints the card; any other colour name is plain. */
export function AlertCard({ alert }: { alert: Alert }) {
  const { colors } = useTheme();
  const tone = tones.find((t) => t === alert.color);
  return (
    <Card flush style={tone ? { backgroundColor: colors[tone].tint } : undefined}>
      {alert.thumb && isSafeUrl(alert.thumb) ? <Photo src={{ uri: alert.thumb }} label="" /> : null}
      <View style={{ padding: spacing.l, gap: spacing.m }}>
        <View style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', gap: spacing.s, alignItems: 'center' }}>
            {tone ? <Icon name={tone === 'success' ? 'checkmark-circle' : tone === 'warning' ? 'time' : 'alert-circle'} c={tone} /> : null}
            <Text v="title" accessibilityRole="header" style={{ flex: 1 }}>{alert.title}</Text>
          </View>
          {alert.subtitle ? <Text v="subhead" c="textSecondary">{alert.subtitle}</Text> : null}
        </View>
        <HtmlContent html={alert.content} />
        {alert.webLink && isSafeUrl(alert.webLink) ? (
          <LinkButton label={alert.webLabel || 'Open link'} icon="open-outline" onPress={() => void Linking.openURL(alert.webLink!)} />
        ) : null}
        {alert.pdfLink ? (
          <View style={{ gap: spacing.xs }}>
            <LinkButton label={alert.pdfLabel || 'Open PDF'} icon="document-text-outline" disabled />
            <Text v="footnote" c="textSecondary">Opening PDFs is not available in this version of the app yet.</Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
