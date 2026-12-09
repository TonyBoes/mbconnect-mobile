import React from 'react';

import type { ChurchList } from '../baptisms/ChurchPicker';
import { viewOf, type Attendee, type PassportLocalState } from '../domain/passport';
import { spacing } from '../theme';
import { Button, Card, Chip, ProgressBar, Text } from '../ui';
import { HuntDetails } from './HuntDetails';
import { SignUpForm } from './SignUpForm';

export interface HuntPageProps {
  huntId: string;
  state: PassportLocalState;
  /** False until the saved record has been read. */
  loaded: boolean;
  startHunt: (huntId: string, attendee: Attendee, shareConsent: boolean) => Promise<void>;
  churches: ChurchList;
  onBackToHunts: () => void;
  now?: Date;
}

/** The page's title: the hunt's name once known. */
export function huntTitle(state: PassportLocalState, huntId: string): string {
  return (state.hunts[huntId]?.hunt ?? state.availableHunts.find((h) => h.id === huntId))?.name ?? 'Scavenger Hunt';
}

/** One hunt: the details and sign-up form until a run exists, then that run (ticket 04 builds the in-progress page). */
export function HuntPage({ huntId, state, loaded, startHunt, churches, onBackToHunts, now = new Date() }: HuntPageProps) {
  if (!loaded) return <Text c="textSecondary">Loading…</Text>;
  const view = viewOf(state, huntId, now);
  if (view) {
    return (
      <>
        <Card style={{ gap: spacing.s }}>
          <Text v="title" accessibilityRole="header">{view.hunt.name}</Text>
          <HuntDetails hunt={view.hunt} now={now} />
        </Card>
        <ProgressBar done={view.visitedCount} total={view.totalBooths} />
        <Chip label={`${view.visitedCount} / ${view.totalBooths}`} />
      </>
    );
  }
  const hunt = state.availableHunts.find((h) => h.id === huntId);
  if (!hunt) {
    const notLoaded = state.availableHunts.length === 0;
    return (
      <Card style={{ gap: spacing.s }}>
        <Text v="title" accessibilityRole="header">{notLoaded ? 'Hunt Not Loaded' : 'Hunt Not Available'}</Text>
        <Text>{notLoaded ? "We haven't loaded the hunt list yet, so we can't open this hunt. Connect to the internet and go back to the list to try again." : 'This hunt is no longer available.'}</Text>
        <Button label="Back to hunts" onPress={onBackToHunts} />
      </Card>
    );
  }
  return (
    <>
      <Card style={{ gap: spacing.s }}>
        <Text v="title" accessibilityRole="header">{hunt.name}</Text>
        <HuntDetails hunt={hunt} now={now} />
      </Card>
      <SignUpForm
        key={hunt.id}
        hunt={hunt}
        initial={state.attendee}
        churches={churches}
        onStart={(attendee, consent) => startHunt(hunt.id, attendee, consent)}
        onBackToHunts={onBackToHunts}
      />
    </>
  );
}
