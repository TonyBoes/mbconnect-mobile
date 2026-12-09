import React from 'react';
import { View } from 'react-native';

import { spacing } from '../theme';
import { Text } from '../ui';
import { Block, Inline, parseHtml } from './parseHtml';
import { openSafeUrl } from './openUrl';

function Runs({ inlines, v }: { inlines: Inline[]; v: 'body' | 'headline' }) {
  return (
    <>
      {inlines.map((i, n) =>
        i.t === 'br' ? (
          <Text key={n} v={v}>{'\n'}</Text>
        ) : (
          <Text
            key={n}
            v={v}
            c={i.href ? 'primary' : 'text'}
            accessibilityRole={i.href ? 'link' : undefined}
            onPress={i.href ? () => void openSafeUrl(i.href) : undefined}
            style={{ fontWeight: i.bold ? '700' : undefined, fontStyle: i.italic ? 'italic' : undefined, textDecorationLine: i.href ? 'underline' : undefined }}
          >
            {i.s}
          </Text>
        ),
      )}
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  if (block.k === 'list') {
    return (
      <View style={{ gap: spacing.xs }}>
        {block.items.map((item, n) => (
          <View key={n} style={{ flexDirection: 'row', gap: spacing.s }}>
            <Text>{block.ordered ? `${n + 1}.` : '•'}</Text>
            <Text style={{ flex: 1 }}>
              <Runs inlines={item} v="body" />
            </Text>
          </View>
        ))}
      </View>
    );
  }
  const heading = block.k === 'h3';
  return (
    <Text v={heading ? 'headline' : 'body'} accessibilityRole={heading ? 'header' : undefined}>
      <Runs inlines={block.inlines} v={heading ? 'headline' : 'body'} />
    </Text>
  );
}

/** Alert and news text written as HTML, drawn with the app's own text styles. Nothing here runs or loads anything. */
export function HtmlContent({ html }: { html: string }) {
  const blocks = React.useMemo(() => parseHtml(html), [html]);
  return (
    <View style={{ gap: spacing.s }}>
      {blocks.map((b, n) => (
        <BlockView key={n} block={b} />
      ))}
    </View>
  );
}
