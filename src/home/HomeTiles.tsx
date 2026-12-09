import { useRouter, type Href } from 'expo-router';
import React from 'react';

import { usePassportTile } from '../data/PassportProvider';
import { useMenuButtons } from '../data/MenuButtonsProvider';
import type { Flags } from '../data/flags';
import { menuButtonIcon } from '../domain/menuButtons';
import { usePdfOpener } from '../documents/usePdfOpener';
import { unclampAbove, useTheme } from '../theme';
import { Grid, Tile } from '../ui';
import type { IconName } from '../ui/Icon';
import { openSafeUrl } from '../html/openUrl';
import { playMedia } from '../media/playMedia';

type Entry = { key: string; icon: IconName; label: string; image?: string; disabled?: boolean; note?: string; onPress?: () => void };

const meetingRoutes: { href: Href; icon: IconName; label: string }[] = [
  { href: '/schedule', icon: 'time-outline', label: 'Schedule' },
  { href: '/documents', icon: 'document-text-outline', label: 'Documents' },
  { href: '/maps', icon: 'map-outline', label: 'Maps' },
  { href: '/events', icon: 'ticket-outline', label: 'Events' },
  { href: '/speakers', icon: 'mic-outline', label: 'Speakers' },
];

/**
 * Livestream and MB Baptisms follow the flags, then Media, then the active admin buttons.
 * Meeting mode (mbc-app's order): Schedule, Documents, Maps, Events, Speakers come before Media, and Sponsors comes last.
 * Scavenger Hunts comes after Watch Live in meeting mode when a hunt is listed or a run is saved (mbc-app's rule).
 */
export function HomeTiles({ flags, meeting }: { flags: Pick<Flags, 'livestream' | 'livestreamLink' | 'baptismUpdates'>; meeting?: boolean }) {
  const router = useRouter();
  const { fontScale } = useTheme();
  const buttons = useMenuButtons();
  const pdf = usePdfOpener();
  const hunts = usePassportTile();
  const entries: Entry[] = [];
  if (flags.livestream === true) {
    const link = flags.livestreamLink ?? '';
    entries.push({ key: 'live', icon: 'radio-outline', label: 'Watch Live', onPress: () => playMedia('video', link) });
  }
  if (meeting && hunts) entries.push({ key: 'hunts', icon: 'trophy-outline', label: 'Scavenger Hunts', onPress: () => router.push('/passport') });
  if (flags.baptismUpdates === true) entries.push({ key: 'baptisms', icon: 'water-outline', label: 'MB Baptisms', onPress: () => router.push('/baptisms') });
  if (meeting) for (const r of meetingRoutes) entries.push({ key: r.label, icon: r.icon, label: r.label, onPress: () => router.push(r.href) });
  entries.push({ key: 'media', icon: 'videocam-outline', label: 'Media', onPress: () => router.push('/media') });
  for (const b of buttons) {
    entries.push({
      key: `button:${b.id}`,
      icon: menuButtonIcon(b.icon),
      label: b.label,
      image: b.image,
      onPress: () => void (b.linkType === 'pdf' ? pdf.open({ url: b.link }) : openSafeUrl(b.link)),
    });
  }
  if (meeting) entries.push({ key: 'sponsors', icon: 'ribbon-outline', label: 'Sponsors', onPress: () => router.push('/sponsors') });
  return (
    <>
      {pdf.status}
      <Grid cols={fontScale > unclampAbove ? 1 : 2} spanLast testID="home-tiles">
        {entries.map(({ key, ...tile }) => (
          <Tile key={key} {...tile} />
        ))}
      </Grid>
    </>
  );
}
