import React from 'react';
import { View } from 'react-native';

import { speakers } from '../data/speakers';
import { HtmlContent } from '../html/HtmlContent';
import { spacing } from '../theme';
import { Card, Photo, Text } from '../ui';

export function SpeakersView() {
  return (
    <>
      {speakers.map((s) => (
        <Card key={s.name} flush>
          <Photo src={s.image} label={s.name} />
          <View style={{ padding: spacing.l, gap: spacing.s }}>
            <Text v="title" accessibilityRole="header">{s.name}</Text>
            <Text v="footnote" c="textSecondary">{[s.title, s.company, s.location].filter(Boolean).join(', ')}</Text>
            <HtmlContent html={s.bio} />
          </View>
        </Card>
      ))}
    </>
  );
}
