import React from 'react';
import { View } from 'react-native';

import { formatSyncedAt, type Freshness } from '../domain/alerts';
import { Banner } from './Banner';

// One notice for every data screen: nothing when fresh or still checking, a warning when showing saved data,
// an error when there is nothing to show. The wrapper is always there so screen readers announce changes.
// `empty`: the screen has nothing to list, so a stale notice says what was last known, and the screen adds no empty line.
export function FreshnessNotice({ state, syncedAt, noun, empty }: { state: Freshness; syncedAt: number | null; noun: string; empty?: boolean }) {
  let text: string | null = null;
  if (state === 'stale') {
    const when = syncedAt === null ? '' : ` ${formatSyncedAt(syncedAt)}`;
    text = empty
      ? `No ${noun} had been posted when last checked${when}. Reconnect to check for new ones.`
      : syncedAt === null
        ? `Showing saved ${noun}. Reconnect to check for updates.`
        : `Showing ${noun} saved${when}. Reconnect to check for updates.`;
  } else if (state === 'unavailable') {
    text = `Can't load ${noun}. Check your connection and try again.`;
  }
  return (
    <View accessibilityLiveRegion="polite">
      {text ? <Banner tone={state === 'unavailable' ? 'danger' : 'warning'} icon="cloud-offline" text={text} /> : null}
    </View>
  );
}
