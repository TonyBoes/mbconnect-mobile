import React from 'react';
import { View } from 'react-native';

import { huntWindowState, listedHuntIds, viewOf, type PassportLocalState } from '../domain/passport';
import { spacing } from '../theme';
import { Card, Text } from '../ui';
import { HuntCard } from './HuntCard';

/** The hunt list: Your Hunts (in progress), Available (not joined), Completed, and whether changes still wait to sync. */
export function HuntHub({ state, onOpen, now = new Date() }: { state: PassportLocalState; onOpen: (huntId: string) => void; now?: Date }) {
  const ids = listedHuntIds(state);
  const views = Object.keys(state.hunts).map((id) => viewOf(state, id, now)!).sort((a, b) => b.progress.startedAt.localeCompare(a.progress.startedAt));
  const inProgress = views.filter((v) => !v.isComplete);
  const completed = views.filter((v) => v.isComplete);
  const available = state.availableHunts.filter((h) => !state.hunts[h.id]);

  if (ids.length === 0) {
    return (
      <Card style={{ gap: spacing.s }}>
        <Text v="title" accessibilityRole="header">Scavenger Hunt Coming Soon</Text>
        <Text>Booth Passport runs during the Annual Meeting. Check back once it&apos;s underway.</Text>
        <Text v="footnote" c="textSecondary">The first time you open this page, you&apos;ll need an internet connection to check whether a hunt is running.</Text>
      </Card>
    );
  }
  return (
    <>
      <View style={{ gap: spacing.xs }}>
        <Text v="title" accessibilityRole="header">Join a hunt, win prizes</Text>
        <Text c="textSecondary">Registered messengers and guests can take part in a scavenger hunt. Open one to see its booths and where to find each of them.</Text>
      </View>
      {inProgress.length > 0 ? (
        <Section title="Your Hunts">
          {inProgress.map((v) => (
            <HuntCard key={v.hunt.id} name={v.hunt.name} image={v.hunt.image} done={v.visitedCount} total={v.totalBooths} status={`${v.visitedCount} / ${v.totalBooths}`} onPress={() => onOpen(v.hunt.id)} />
          ))}
        </Section>
      ) : null}
      {available.length > 0 ? (
        <Section title="Available">
          {available.map((h) => {
            const w = huntWindowState(h, now);
            return w === 'open' ? (
              <HuntCard key={h.id} name={h.name} image={h.image} done={0} total={1} status="Not started" onPress={() => onOpen(h.id)} />
            ) : (
              <HuntCard key={h.id} name={h.name} image={h.image} status={w === 'upcoming' ? 'Upcoming' : 'Ended'} onPress={() => onOpen(h.id)} />
            );
          })}
        </Section>
      ) : null}
      {completed.length > 0 ? (
        <Section title="Completed">
          {completed.map((v) => (
            <HuntCard key={v.hunt.id} name={v.hunt.name} image={v.hunt.image} done={v.totalBooths} total={v.totalBooths} complete status={`${v.visitedCount} / ${v.totalBooths}`} onPress={() => onOpen(v.hunt.id)} />
          ))}
        </Section>
      ) : null}
      {state.outbox.length > 0 ? <Text v="footnote" c="textSecondary" align="center">Changes waiting to sync</Text> : null}
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.m }}>
      <Text v="headline" accessibilityRole="header">{title}</Text>
      {children}
    </View>
  );
}
