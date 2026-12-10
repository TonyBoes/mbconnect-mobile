import React from 'react';
import { View } from 'react-native';

import type { Alert } from '../domain/alerts';
import { altText } from '../domain/altText';
import { isSafeUrl } from '../html/parseHtml';
import { HtmlContent } from '../html/HtmlContent';
import { spacing, useTheme } from '../theme';
import { Card, Icon, LinkButton, Photo, Text } from '../ui';
import { usePdfOpener } from '../documents/usePdfOpener';
import { openSafeUrl } from '../html/openUrl';

const tones = ['success', 'warning', 'danger'] as const;

/** One alert. The dashboard's colour (danger, warning, success) tints the card; any other colour name is plain. */
export function AlertCard({ alert }: { alert: Alert }) {
  const { colors } = useTheme();
  const pdf = usePdfOpener();
  const tone = tones.find((t) => t === alert.color);
  return (
    <Card flush style={tone ? { backgroundColor: colors[tone].tint } : undefined}>
      {alert.thumb && isSafeUrl(alert.thumb) ? <Photo src={{ uri: alert.thumb }} label="" alt={altText(alert.thumbAlt)} /> : null}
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
          <LinkButton label={alert.webLabel || 'Open link'} icon="open-outline" onPress={() => void openSafeUrl(alert.webLink)} />
        ) : null}
        {alert.pdfLink ? (
          <View style={{ gap: spacing.s }}>
            <LinkButton label={alert.pdfLabel || 'Open PDF'} icon="document-text-outline" disabled={pdf.busy} onPress={() => void pdf.open({ url: alert.pdfLink! })} />
            {pdf.status}
          </View>
        ) : null}
      </View>
    </Card>
  );
}
