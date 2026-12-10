import React from 'react';
import { View } from 'react-native';

import { altText } from '../domain/altText';
import { mediaEventLabel, type Media } from '../domain/media';
import { spacing } from '../theme';
import { Button, Card, Chip, Photo, Text } from '../ui';
import { playMedia } from './playMedia';
import { useThumbnail } from './useThumbnail';

// Bundled last resort: no thumb, no Vimeo default (audio only, offline, or Vimeo refused).
const placeholder = require('../../assets/images/news-placeholder.jpg');

export const MediaCard = React.memo(function MediaCard({ item }: { item: Media }) {
  const thumb = useThumbnail(item);
  const { videoLink, audioLink } = item;
  return (
    <Card flush>
      <Photo src={thumb ? { uri: thumb } : placeholder} label="" alt={thumb && thumb === item.thumb ? altText(item.thumbAlt) : undefined} />
      <View style={{ padding: spacing.l, gap: spacing.s }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s, rowGap: spacing.xs }}>
          <Chip label={mediaEventLabel(item.event)} tone="selected" />
          <Chip label={String(item.year)} />
        </View>
        {item.speakerName ? <Text v="headline">{item.speakerName}</Text> : null}
        <Text testID="media-title" c="textSecondary">{item.title}</Text>
        {videoLink || audioLink ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s }}>
            {videoLink ? <View style={{ flexGrow: 1, flexBasis: '40%' }}><Button label="Video" accessibilityLabel={`Play video: ${item.title}`} onPress={() => playMedia('video', videoLink)} /></View> : null}
            {audioLink ? <View style={{ flexGrow: 1, flexBasis: '40%' }}><Button label="Audio" accessibilityLabel={`Play audio: ${item.title}`} onPress={() => playMedia('audio', audioLink)} /></View> : null}
          </View>
        ) : null}
      </View>
    </Card>
  );
});
