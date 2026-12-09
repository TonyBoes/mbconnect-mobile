import React from 'react';
import { View } from 'react-native';

import { parseBody, type Inline } from '../domain/bodyFormat';
import { spacing } from '../theme';
import { Text } from '../ui';
import { openSafeUrl } from '../html/openUrl';

type Style = { bold?: boolean; italic?: boolean };

function Runs({ nodes, v, style = {} }: { nodes: Inline[]; v: 'body' | 'headline'; style?: Style }) {
  return (
    <>
      {nodes.map((n, i) => {
        if (n.type === 'break') return <Text key={i} v={v}>{'\n'}</Text>;
        if (n.type === 'text')
          return (
            <Text key={i} v={v} style={{ fontWeight: style.bold ? '700' : undefined, fontStyle: style.italic ? 'italic' : undefined }}>
              {n.text}
            </Text>
          );
        if (n.type === 'link')
          return (
            <Text key={i} v={v} c="primary" accessibilityRole="link" onPress={() => void openSafeUrl(n.href)} style={{ textDecorationLine: 'underline' }}>
              <Runs nodes={n.children} v={v} style={style} />
            </Text>
          );
        return <Runs key={i} nodes={n.children} v={v} style={{ ...style, [n.type]: true }} />;
      })}
    </>
  );
}

/** A story's body, written in the restricted format (see domain/bodyFormat.ts), drawn with the app's own text styles. */
export function NewsBody({ source }: { source: string }) {
  const blocks = React.useMemo(() => parseBody(source), [source]);
  return (
    <View style={{ gap: spacing.m }}>
      {blocks.map((b, i) =>
        b.type === 'list' ? (
          <View key={i} style={{ gap: spacing.xs }}>
            {b.items.map((item, j) => (
              <View key={j} style={{ flexDirection: 'row', gap: spacing.s }}>
                <Text>{b.ordered ? `${b.start + j}.` : '•'}</Text>
                <Text style={{ flex: 1 }}>
                  <Runs nodes={item} v="body" />
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text key={i} v={b.type === 'heading' ? 'headline' : 'body'} accessibilityRole={b.type === 'heading' ? 'header' : undefined}>
            <Runs nodes={b.children} v={b.type === 'heading' ? 'headline' : 'body'} />
          </Text>
        ),
      )}
    </View>
  );
}
