import React, { useEffect } from 'react';
import { View } from 'react-native';

import { altText } from '../domain/altText';
import { viewOf, type PassportLocalState } from '../domain/passport';
import { formatVisitTime } from '../domain/passportSignUp';
import { sizes, spacing } from '../theme';
import { Button, Card, Chip, Icon, Text } from '../ui';
import { BoothImage } from './BoothImage';

export interface BoothPageProps {
  huntId: string;
  boothId: string;
  state: PassportLocalState;
  /** False until the saved record has been read. */
  loaded: boolean;
  onScan: () => void;
  onBackToHunt: () => void;
  /** Called once when the booth is not on the phone: the screen goes back to the hunt. */
  onNotFound: () => void;
  now?: Date;
}

export function boothTitle(state: PassportLocalState, huntId: string, boothId: string): string {
  return state.hunts[huntId]?.booths.find((b) => b.id === boothId)?.name ?? 'Booth';
}

/** One booth of a hunt: picture, place, description, and whether it has been visited. */
export function BoothPage({ huntId, boothId, state, loaded, onScan, onBackToHunt, onNotFound, now = new Date() }: BoothPageProps) {
  const booth = state.hunts[huntId]?.booths.find((b) => b.id === boothId);
  useEffect(() => {
    if (loaded && !booth) onNotFound();
  }, [loaded, booth, onNotFound]);
  if (!loaded) return <Text c="textSecondary">Loading…</Text>;
  if (!booth) {
    return (
      <Card style={{ gap: spacing.s }}>
        <Text v="title" accessibilityRole="header">Booth Not Found</Text>
        <Text>{"This booth isn't saved on your device, so we can't show it."}</Text>
        <Button label="Back to hunt" onPress={onBackToHunt} />
      </Card>
    );
  }
  const visitedAt = state.hunts[huntId].visits[boothId];
  const view = viewOf(state, huntId, now);
  const scanningOpen = view?.scanningOpen;
  return (
    <>
      <BoothImage uri={booth.image} label={booth.name} alt={altText(booth.imageAlt)} height={sizes.thumb * 3} />
      <Text v="title" accessibilityRole="header">{booth.name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <Icon name="location-outline" size="s" c="textSecondary" />
        <Text c="textSecondary" style={{ flex: 1 }}>{booth.location}</Text>
      </View>
      {booth.description ? <Text>{booth.description}</Text> : null}
      {visitedAt ? (
        <View style={{ gap: spacing.xs }}>
          <Chip label="Visited" tone="success" icon="checkmark-circle" />
          <Text v="footnote" c="textSecondary">{formatVisitTime(visitedAt)}</Text>
        </View>
      ) : (
        <View style={{ gap: spacing.m }}>
          <Text>Not visited yet</Text>
          {view?.isComplete ? <Text v="footnote" c="textSecondary">Your hunt has ended.</Text> : scanningOpen ? <Button label="Scan this booth" filled onPress={onScan} /> : <Text v="footnote" c="textSecondary">{"Scanning isn't open right now."}</Text>}
        </View>
      )}
    </>
  );
}
