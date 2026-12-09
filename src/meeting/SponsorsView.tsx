import React from 'react';
import { Pressable, View } from 'react-native';

import { sortSponsors, sponsors, type SponsorLevel } from '../data/sponsors';
import { spacing } from '../theme';
import { Card, Chip, Photo, Text } from '../ui';
import type { Tone } from '../ui/Chip';
import { openSafeUrl } from '../html/openUrl';

// Each level gets a tone, but the label always says the level too.
const TONE: Record<SponsorLevel, Tone> = { Platinum: 'neutral', Gold: 'warning', Silver: 'neutral', Emerald: 'success' };

export function SponsorsView() {
  return (
    <>
      {sortSponsors(sponsors).map((s) => (
        <Card key={s.name} flush>
          <Pressable accessibilityRole="link" accessibilityLabel={`${s.name}, ${s.level} level sponsor. Opens website`} onPress={() => void openSafeUrl(s.link)} style={{ padding: spacing.l, gap: spacing.m }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.m }}>
              <Photo src={s.logo} kind="logo" label={s.name} />
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text v="headline">{s.name}</Text>
                <Chip label={`${s.level} Level Sponsor`} tone={TONE[s.level]} icon="ribbon" />
              </View>
            </View>
            {s.description ? <Text c="textSecondary">{s.description}</Text> : null}
          </Pressable>
        </Card>
      ))}
    </>
  );
}
