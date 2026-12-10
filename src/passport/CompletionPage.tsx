import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Text as RNText, View } from 'react-native';

import { altText } from '../domain/altText';
import { completionCode, completionPayload, runIdFor, viewOf, type PassportLocalState } from '../domain/passport';
import { sizes, spacing } from '../theme';
import { Button, Card, Icon, Text } from '../ui';
import { QrCode, qrMatrix } from './QrCode';

export interface CompletionPageProps {
  huntId: string;
  state: PassportLocalState;
  /** False until the saved record has been read: nothing shows and nothing redirects before then. */
  loaded: boolean;
  /** Called once when the run is missing or not complete: the screen sends the attendee back to the hunt. */
  onRedirect: () => void;
  onBackToHunt: () => void;
  now?: Date;
  /** One read of the attendee's own prize record; null when none. Rejects when refused or offline (shown as not collected). */
  readRedemption?: (runId: string) => Promise<{ tier: string | null } | null>;
}

/** The prize-desk screen for a finished hunt: who, what they won, the code, and where to take it. */
export function CompletionPage({ huntId, state, loaded, onRedirect, onBackToHunt, now = new Date(), readRedemption }: CompletionPageProps) {
  const view = viewOf(state, huntId, now);
  const complete = !!view?.isComplete;
  const titleRef = useRef<React.ComponentRef<typeof RNText>>(null);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    if (loaded && !complete) onRedirect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redirect once the record is known to lack a finished run
  }, [loaded, complete]);
  const [collected, setCollected] = useState<{ tier: string | null } | null>(null);
  const runId = state.uid ? runIdFor(huntId, state.uid) : null;
  // Kept in a ref so a new function from the parent does not repeat the read: it runs once per finished run.
  const readRef = useRef(readRedemption);
  useEffect(() => { readRef.current = readRedemption; });
  useEffect(() => {
    const read = readRef.current;
    if (!complete || !runId || !read) return;
    let cancelled = false;
    read(runId).then(
      (r) => { if (!cancelled) setCollected(r); },
      // The "Prize collected" record is optional. If the read fails the page simply shows no such line: it must
      // neither break nor nag the attendee about something they cannot fix.
      () => { if (!cancelled) setCollected(null); },
    );
    return () => { cancelled = true; };
  }, [complete, runId]);
  // Arriving on the page moves the screen reader to its title, once the finished run is showing.
  useEffect(() => {
    if (!loaded || !complete) return;
    // react-native-web has no sendAccessibilityEvent: there, focus the title element itself (a no-op where it can't).
    if (!titleRef.current) return;
    if (typeof AccessibilityInfo.sendAccessibilityEvent === 'function') AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
    else (titleRef.current as unknown as { focus?: () => void }).focus?.();
  }, [loaded, complete]);
  // "Prize collected" arrives after the read; announced once, as the line appears.
  const isCollected = !!collected;
  useEffect(() => {
    if (isCollected && typeof AccessibilityInfo.announceForAccessibility === 'function') AccessibilityInfo.announceForAccessibility('Prize collected');
  }, [isCollected]);
  // Built once per change of record, not on every render. A code too long for a QR (the library throws) must not take
  // the page down: the short code still works at the desk.
  const { payload, qrFailed } = useMemo(() => {
    const text = completionPayload(state, huntId);
    let failed = false;
    if (text) {
      try { qrMatrix(text); } catch { failed = true; }
    }
    return { payload: text, qrFailed: failed };
  }, [state, huntId]);
  if (!loaded) return <Text c="textSecondary">Loading…</Text>;
  if (!view || !complete) {
    return (
      <Card style={{ gap: spacing.s }}>
        <Text v="title" accessibilityRole="header">Completion Not Found</Text>
        <Text>{"We can't find a finished run for this hunt on your device."}</Text>
        <Button label="Back to hunt" onPress={onBackToHunt} />
      </Card>
    );
  }
  const { hunt, tiers } = view;
  // The tier latched when the run finished (the one the QR carries), not the one today's booth list would give.
  const tier = tiers.find((t) => t.name === state.hunts[huntId]?.tier) ?? null;
  const code = completionCode(state, huntId);
  return (
    <Card style={{ gap: spacing.m, alignItems: 'center' }}>
      {hunt.image && !imageFailed ? (
        <Image accessibilityIgnoresInvertColors accessibilityLabel={altText(hunt.imageAlt) ?? hunt.name} accessibilityRole={altText(hunt.imageAlt) ? 'image' : undefined} accessible={altText(hunt.imageAlt) ? true : undefined} source={{ uri: hunt.image }} onError={() => setImageFailed(true)} style={sizes.huntImage} resizeMode="contain" />
      ) : null}
      <Icon name="trophy-outline" size="xl" c="success" />
      <Text ref={titleRef} v="title" align="center" accessibilityRole="header">{"You've completed the hunt!"}</Text>
      <View style={{ gap: spacing.xs, alignItems: 'center' }}>
        <Text v="headline" align="center">{hunt.name}</Text>
        {state.attendee ? <Text align="center">{state.attendee.name}</Text> : null}
      </View>
      {tier ? (
        <View style={{ gap: spacing.xs, alignItems: 'center' }}>
          <Text v="headline" align="center">{tier.name}</Text>
          <Text align="center">{tier.prize}</Text>
        </View>
      ) : (
        <Text align="center">{hunt.prizeDescription}</Text>
      )}
      {collected ? (
        <View style={{ gap: spacing.xs, alignItems: 'center' }}>
          <Text v="headline" align="center" c="success">Prize collected</Text>
          {collected.tier ? <Text align="center">{`Tier given: ${collected.tier}`}</Text> : null}
        </View>
      ) : null}
      {payload && !qrFailed ? <QrCode payload={payload} /> : null}
      {qrFailed ? <Text align="center">{"The QR code couldn't be drawn. Show the short code below to the desk."}</Text> : null}
      {payload && !qrFailed ? <Text c="textSecondary" align="center">{"If the desk can't read the code, turn your screen brightness up."}</Text> : null}
      {code ? <Text v="title" align="center">{`Code: ${code}`}</Text> : null}
      <Text align="center">{`Take this screen to: ${hunt.redemptionLocation}`}</Text>
      <Text c="textSecondary" align="center">Staff may check the code above.</Text>
    </Card>
  );
}
