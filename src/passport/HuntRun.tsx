import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { ChurchList } from '../baptisms/ChurchPicker';
import type { Attendee, HuntView, PassportLocalState } from '../domain/passport';
import { PRIVACY_POLICY_URL } from '../domain/passportSignUp';
import { openSafeUrl } from '../html/openUrl';
import { hairline, minTouch, spacing, useTheme } from '../theme';
import { Banner, Button, Card, Dialog, Icon, Text } from '../ui';
import { BoothGrid } from './BoothGrid';
import { HuntDetails } from './HuntDetails';
import { YourInformation } from './YourInformation';

const CONSENT_LINE = 'You agreed to share your name, email and church with the booths you visit.';
const boothsTo = (n: number) => `${n} more ${n === 1 ? 'booth' : 'booths'}`;

/** The hunt's description, kept one tap away once the attendee has signed up. */
function About({ view, now }: { view: HuntView; now: Date }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card flush>
      <Pressable accessibilityRole="button" accessibilityLabel="About this hunt" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.l }}>
        <Text v="headline">About this hunt</Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size="m" c="textSecondary" />
      </Pressable>
      {open ? (
        <View style={{ padding: spacing.l, paddingTop: spacing.m, borderTopWidth: hairline, borderTopColor: colors.border }}>
          <HuntDetails hunt={view.hunt} now={now} />
        </View>
      ) : null}
    </Card>
  );
}

export interface HuntRunProps {
  view: HuntView;
  state: PassportLocalState;
  churches: ChurchList;
  now: Date;
  onOpenBooth: (boothId: string) => void;
  onScan: () => void;
  onShowCode: () => void;
  /** The attendee confirmed ending the hunt to claim the tier reached. */
  onClaim: () => void | Promise<void>;
  saveAttendee: (attendee: Attendee) => Promise<void>;
}

/** A hunt the attendee has started: progress, the booth grids, Scan, their details and the disclaimer. */
export function HuntRun({ view, state, churches, now, onOpenBooth, onScan, onShowCode, onClaim, saveAttendee }: HuntRunProps) {
  const [confirming, setConfirming] = useState(false);
  const [claimFailed, setClaimFailed] = useState(false);
  const claim = async () => {
    setClaimFailed(false);
    try { await onClaim(); } catch { setClaimFailed(true); }
  };
  const visited = view.booths.filter((b) => view.progress.visits[b.id]);
  const toVisit = view.booths.filter((b) => !view.progress.visits[b.id]);
  const shares = view.hunt.sharingMode === 'booths';
  return (
    <>
      <About view={view} now={now} />
      {view.isComplete ? (
        <Card style={{ gap: spacing.m }}>
          <Banner tone="success" icon="checkmark-circle" text={view.visitedCount >= view.totalBooths ? "You've visited every booth!" : 'Your hunt is finished.'} />
          <Button label="Show my completion code" filled onPress={onShowCode} />
        </Card>
      ) : null}
      {view.currentTier ? (
        <Card style={{ gap: spacing.xs }}>
          <Text v="title" accessibilityRole="header">{`You've reached ${view.currentTier.name}!`}</Text>
          {view.nextTier ? <Text>{`${boothsTo(view.nextTier.threshold - view.visitedCount)} to reach ${view.nextTier.name}.`}</Text> : null}
        </Card>
      ) : null}
      {view.canClaim && view.currentTier ? (
        <>
          {claimFailed ? <Banner tone="danger" icon="alert-circle" text="Couldn't claim your prize. Try again." /> : null}
          <Button label={`Claim my ${view.currentTier.name} prize`} onPress={() => setConfirming(true)} />
          <Dialog
            visible={confirming}
            title={`Claim the ${view.currentTier.name} prize?`}
            message={[
              "Your hunt ends here. Booths you visit later won't count.",
              view.nextTier ? `${boothsTo(view.nextTier.threshold - view.visitedCount)} would reach ${view.nextTier.name}.` : '',
            ].filter(Boolean).join(' ')}
            actions={[
              { label: 'Claim prize', filled: true, onPress: () => { setConfirming(false); void claim(); } },
              { label: 'Keep going', onPress: () => setConfirming(false) },
            ]}
          />
        </>
      ) : null}
      {!view.isComplete && view.scanningOpen ? <Button label="Scan" filled onPress={onScan} /> : null}
      {toVisit.length > 0 ? (
        <View style={{ gap: spacing.m }}>
          <Text v="title" accessibilityRole="header">{`Still to Visit (${toVisit.length}/${view.totalBooths})`}</Text>
          <BoothGrid booths={toVisit} onOpen={onOpenBooth} />
        </View>
      ) : null}
      {visited.length > 0 ? (
        <View style={{ gap: spacing.m }}>
          <Text v="title" accessibilityRole="header">{`Visited (${visited.length})`}</Text>
          <BoothGrid booths={visited} visited onOpen={onOpenBooth} />
        </View>
      ) : null}
      {state.outbox.length > 0 ? <Text v="footnote" c="textSecondary">Changes waiting to sync</Text> : null}
      {state.attendee ? <YourInformation attendee={state.attendee} churches={churches} consentLine={shares && view.shareConsent ? CONSENT_LINE : undefined} onSave={saveAttendee} /> : null}
      <View style={{ gap: spacing.s }}>
        <Text v="footnote" c="textSecondary">{shares ? view.hunt.disclaimerBooths : view.hunt.disclaimerInternal}</Text>
        <Button label="Privacy policy" onPress={() => void openSafeUrl(PRIVACY_POLICY_URL, { httpsOnly: true })} />
      </View>
    </>
  );
}
