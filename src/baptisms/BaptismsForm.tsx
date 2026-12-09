import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, TextInput, View } from 'react-native';

import { BAPTISM_EMAIL, buildBaptismEmailUrl } from '../domain/baptismSend';
import { openSafeUrl } from '../html/openUrl';
import { baptismYear, countError, formatUpdateDate, isCountValid, isNameValid, needsConfirm, NAME_MAX, totalsSentence, type Totals } from '../domain/baptisms';
import { hairline, minTouch, radii, spacing, type, useTheme } from '../theme';
import { Button, Card, Icon, Text } from '../ui';
import { ChurchPicker, type ChurchInfo, type ChurchList } from './ChurchPicker';

export type LoadTotals = (orgId: string, year: number) => Promise<Totals | null>;
export interface BaptismInput {
  church: ChurchInfo;
  submitterName: string;
  count: number;
  year: number;
}
/** Sends one update; rejects with the message to show the user. */
export type BaptismSend = (input: BaptismInput) => Promise<void>;
const SENT_MESSAGE = 'Thank you! Your update has been received.';
type TotalsState = { status: 'none' } | { status: 'loading' } | { status: 'error' } | { status: 'ready'; totals: Totals | null };

function Input({ label, value, onChange, max, numeric, error }: { label: string; value: string; onChange: (v: string) => void; max?: number; numeric?: boolean; error?: string | null }) {
  const { colors, fontScale } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <Text v="footnote" c="textSecondary">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        maxLength={max}
        keyboardType={numeric ? 'number-pad' : 'default'}
        autoCapitalize={numeric ? 'none' : 'words'}
        autoCorrect={false}
        style={{ minHeight: minTouch, color: colors.text, backgroundColor: colors.background, borderWidth: hairline, borderColor: error ? colors.danger.text : colors.border, borderRadius: radii.m, paddingHorizontal: spacing.m, paddingVertical: spacing.s, fontSize: type.body.fontSize * fontScale }}
      />
      {error ? <Text v="footnote" c="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

function ChurchBox({ church, onOpen }: { church: ChurchInfo | null; onOpen: () => void }) {
  const { colors } = useTheme();
  if (!church) {
    return (
      <Pressable accessibilityRole="button" onPress={onOpen} style={{ minHeight: minTouch, justifyContent: 'center', borderWidth: hairline, borderColor: colors.border, borderStyle: 'dashed', borderRadius: radii.m, paddingHorizontal: spacing.m, paddingVertical: spacing.s }}>
        <Text c="primary" align="center">Tap to provide church information</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ gap: spacing.m }}>
      <View>
        <Text v="footnote" c="textSecondary">Church name</Text>
        <Text v="headline">{church.name}</Text>
      </View>
      <View>
        <Text v="footnote" c="textSecondary">City</Text>
        <Text v="headline">{church.city}</Text>
      </View>
      <Button label="Change" accessibilityLabel="Change church" onPress={onOpen} />
    </View>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.m }}>
      <Icon name={checked ? 'checkbox' : 'square-outline'} c={checked ? 'primary' : 'textSecondary'} />
      <Text style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

/** "Share your baptisms": church box (popup picks the church), totals for a listed church, name and count. */
export function BaptismsForm({ churches, loadTotals, send, now = Date.now, onDone }: { churches: ChurchList; loadTotals: LoadTotals; send: BaptismSend; now?: () => number; onDone?: () => void }) {
  const { colors } = useTheme();
  const [church, setChurch] = useState<ChurchInfo | null>(null);
  const [picking, setPicking] = useState(false);
  const [totals, setTotals] = useState<TotalsState>({ status: 'none' });
  const [confirmed, setConfirmed] = useState(false);
  const [name, setName] = useState('');
  const [count, setCount] = useState('');
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  const [emailUrl, setEmailUrl] = useState<string | null>(null);
  const latest = useRef<string | null>(null);
  const year = baptismYear(now());

  // One read per church pick; a late answer for a church the user already left is ignored.
  const choose = (c: ChurchInfo) => {
    setChurch(c);
    setPicking(false);
    setConfirmed(false);
    latest.current = c.orgId;
    if (!c.orgId) return setTotals({ status: 'none' });
    const orgId = c.orgId;
    setTotals({ status: 'loading' });
    loadTotals(orgId, year).then(
      (t) => latest.current === orgId && setTotals({ status: 'ready', totals: t }),
      () => latest.current === orgId && setTotals({ status: 'error' }),
    );
  };

  const last = totals.status === 'ready' ? totals.totals?.lastUpdatedAt ?? null : null;
  const recent = needsConfirm(last, now());
  const valid = !!church && isNameValid(name) && isCountValid(count) && (!recent || confirmed);

  const submit = async () => {
    if (!valid || sending || !church) return;
    setSending(true);
    setFailure('');
    try {
      await send({ church, submitterName: name.trim(), count: Number(count.trim()), year });
      setEmailUrl(buildBaptismEmailUrl(church.name, church.city, name.trim()));
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "We couldn't send your update. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const sent = emailUrl !== null;
  useEffect(() => {
    if (sent) AccessibilityInfo.announceForAccessibility(SENT_MESSAGE);
  }, [sent]);

  if (emailUrl) {
    return (
      <Card style={{ gap: spacing.m }}>
        <Text v="title" accessibilityRole="header" accessibilityLiveRegion="polite">{SENT_MESSAGE}</Text>
        <Text>If you have photos or videos of recent baptisms, we would love to see them.</Text>
        <Button label="Email photos & videos" filled onPress={() => openSafeUrl(emailUrl)} />
        <Button label="Done" onPress={() => onDone?.()} />
        <Text v="footnote" c="textSecondary">The email button opens your email app with a message addressed to {BAPTISM_EMAIL}.</Text>
      </Card>
    );
  }

  return (
    <>
      <Card style={{ gap: spacing.m }}>
        <Text v="title" accessibilityRole="header">Share your baptisms</Text>
        <Text>Share how many people your church has baptized since your last update.</Text>
        <ChurchBox church={church} onOpen={() => setPicking(true)} />
        {church && !church.orgId ? <Text v="footnote" c="textSecondary">Your submission will be reviewed. We&apos;ll check why your church isn&apos;t in our database yet.</Text> : null}
      </Card>

      {totals.status !== 'none' ? (
        <Card style={{ gap: spacing.xs }}>
          {totals.status === 'loading' ? <Text c="textSecondary">Loading this church&apos;s numbers…</Text> : null}
          {totals.status === 'error' ? <Text>We couldn&apos;t load this church&apos;s numbers.</Text> : null}
          {totals.status === 'ready' && totals.totals ? <Text>{totalsSentence(totals.totals.total, year)}</Text> : null}
          {last ? <Text>Last update received: {formatUpdateDate(last)}.</Text> : null}
          {totals.status === 'ready' && !totals.totals ? <Text>No baptisms have been shared for this church yet in {year}.</Text> : null}
        </Card>
      ) : null}

      {recent && last ? (
        <View accessibilityRole="alert" style={{ backgroundColor: colors.warning.tint, borderRadius: radii.m, padding: spacing.l, gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
            <Icon name="warning" c="warning" />
            <Text v="headline" c="warning" style={{ flex: 1 }}>Recent update received</Text>
          </View>
          <Text c="warning">An update for this church was received on {formatUpdateDate(last)}. Please include only baptisms since then, so they aren&apos;t counted twice.</Text>
        </View>
      ) : null}

      <Card style={{ gap: spacing.m }}>
        <Text v="title" accessibilityRole="header">Your update</Text>
        <Input label="Your name" value={name} onChange={setName} max={NAME_MAX} />
        <Input label="Baptism Amount" value={count} onChange={setCount} numeric error={countError(count)} />
        <Text v="footnote" c="textSecondary">Only include baptisms since your church&apos;s last update.</Text>
        {recent && last ? <Checkbox label="These baptisms are new." checked={confirmed} onChange={setConfirmed} /> : null}
        {failure ? <Text c="danger" accessibilityRole="alert">{failure}</Text> : null}
        <Button label={sending ? 'Sending…' : 'Send update'} filled disabled={!valid || sending} onPress={submit} />
      </Card>

      <ChurchPicker visible={picking} churches={churches} initial={church ?? undefined} onClose={() => setPicking(false)} onConfirm={choose} />
    </>
  );
}
