import React from 'react';
import { View } from 'react-native';

import { huntWindowState, type Hunt } from '../domain/passport';
import { formatHuntDate } from '../domain/passportSignUp';
import { spacing } from '../theme';
import { Text } from '../ui';

const booths = (n: number) => (n === 1 ? 'booth' : 'booths');

/** What the hunt is: description, how it works, prizes and tiers, where to redeem, and the scanning window. */
export function HuntDetails({ hunt, now }: { hunt: Hunt; now: Date }) {
  const window = huntWindowState(hunt, now);
  return (
    <View style={{ gap: spacing.s }}>
      <Text>{hunt.description}</Text>
      {hunt.instructions ? <Text><Text v="headline">How it works:</Text> {hunt.instructions}</Text> : null}
      {hunt.prizeDescription ? <Text><Text v="headline">Prizes:</Text> {hunt.prizeDescription}</Text> : null}
      {(hunt.prizeTiers ?? []).map((t) => (
        <Text key={t.name}>{`${t.threshold} ${booths(t.threshold)} → ${t.name}: ${t.prize}`}</Text>
      ))}
      {hunt.redemptionLocation ? <Text><Text v="headline">Redeem at:</Text> {hunt.redemptionLocation}</Text> : null}
      {window === 'upcoming' && hunt.startDate ? <Text><Text v="headline">Scanning opens:</Text> {formatHuntDate(hunt.startDate)}</Text> : null}
      {window === 'ended' ? <Text v="headline">This hunt has closed.</Text> : null}
    </View>
  );
}
