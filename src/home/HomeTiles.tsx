import { useRouter } from 'expo-router';
import React from 'react';
import { Linking } from 'react-native';

import { useMenuButtons } from '../data/MenuButtonsProvider';
import type { Flags } from '../data/flags';
import { menuButtonIcon } from '../domain/menuButtons';
import { isSafeUrl } from '../html/parseHtml';
import { PDF_UNAVAILABLE_NOTE } from '../news/openStory';
import { Grid, Tile } from '../ui';
import type { IconName } from '../ui/Icon';

type Entry = { key: string; icon: IconName; label: string; image?: string; disabled?: boolean; note?: string; onPress?: () => void };

/** Livestream and MB Baptisms follow the flags, then Media, then the active admin buttons. */
export function HomeTiles({ flags }: { flags: Pick<Flags, 'livestream' | 'livestreamLink' | 'baptismUpdates'> }) {
  const router = useRouter();
  const buttons = useMenuButtons();
  const entries: Entry[] = [];
  if (flags.livestream === true) {
    const link = flags.livestreamLink ?? '';
    entries.push({ key: 'live', icon: 'radio-outline', label: 'Watch Live', onPress: () => isSafeUrl(link) && void Linking.openURL(link) });
  }
  if (flags.baptismUpdates === true) entries.push({ key: 'baptisms', icon: 'water-outline', label: 'MB Baptisms', onPress: () => router.push('/baptisms') });
  entries.push({ key: 'media', icon: 'videocam-outline', label: 'Media', onPress: () => router.push('/media') });
  for (const b of buttons) {
    const pdf = b.linkType === 'pdf';
    entries.push({
      key: `button:${b.id}`,
      icon: menuButtonIcon(b.icon),
      label: b.label,
      image: b.image,
      disabled: pdf,
      note: pdf ? PDF_UNAVAILABLE_NOTE : undefined,
      onPress: () => isSafeUrl(b.link) && void Linking.openURL(b.link),
    });
  }
  return (
    <Grid cols={2} spanLast testID="home-tiles">
      {entries.map(({ key, ...tile }) => (
        <Tile key={key} {...tile} />
      ))}
    </Grid>
  );
}
