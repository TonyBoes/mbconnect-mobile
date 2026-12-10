import React, { useState } from 'react';
import { View } from 'react-native';

import { ChurchBox } from '../baptisms/ChurchBox';
import { ChurchPicker, type ChurchInfo, type ChurchList } from '../baptisms/ChurchPicker';
import { normalizeChurchCity, normalizeChurchName } from '../domain/churches';
import { MAX_EMAIL, MAX_NAME, type Attendee, type Hunt } from '../domain/passport';
import { CONSENT_LABEL, EMAIL_MESSAGE, isValidEmail, PRIVACY_POLICY_URL, startErrorKind, type StartErrorKind } from '../domain/passportSignUp';
import { openSafeUrl } from '../html/openUrl';
import { spacing } from '../theme';
import { Banner, Button, Checkbox, Text, TextField } from '../ui';

export type StartHunt = (attendee: Attendee, shareConsent: boolean) => Promise<void>;

const START_ERRORS: Record<StartErrorKind, string> = {
  gone: 'This hunt is no longer available.',
  connection: "We couldn't reach the server. Check your connection and try again.",
  other: 'Something went wrong. Please try again.',
};

/** "Sign Up for This Hunt": church, full name, email, and (hunts that share with booths) the consent box. */
export function SignUpForm({ hunt, initial, churches, onStart, onBackToHunts }: {
  hunt: Hunt;
  initial: Attendee | null;
  churches: ChurchList;
  onStart: StartHunt;
  onBackToHunts: () => void;
}) {
  const [church, setChurch] = useState<ChurchInfo | null>(initial?.churchName ? { name: initial.churchName, city: initial.churchCity, orgId: initial.churchOrgId ?? null } : null);
  const [picking, setPicking] = useState(false);
  const [name, setName] = useState(initial?.name ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [emailLeft, setEmailLeft] = useState(false);
  const [consent, setConsent] = useState(false); // per hunt, never carried over
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<StartErrorKind | null>(null);
  const shares = hunt.sharingMode === 'booths';

  const canStart = !!church && church.name.trim() !== '' && church.city.trim() !== '' && name.trim() !== '' && isValidEmail(email) && (!shares || consent) && !starting;

  const submit = async () => {
    if (!canStart || !church) return;
    setStarting(true);
    setError(null);
    try {
      await onStart(
        { name: name.trim(), email: email.trim(), churchName: normalizeChurchName(church.name).trim(), churchCity: normalizeChurchCity(church.city).trim(), churchOrgId: church.orgId },
        shares && consent,
      );
    } catch (err) {
      console.warn('[passport] could not start hunt', hunt.id, err);
      setError(startErrorKind(err));
    } finally {
      setStarting(false);
    }
  };

  return (
    <View style={{ gap: spacing.m }}>
      <Text v="title" accessibilityRole="header">Sign Up for This Hunt</Text>
      <Text c="textSecondary">All fields are required.</Text>
      <ChurchBox church={church} onOpen={() => setPicking(true)} />
      <TextField label="Full name" value={name} onChange={setName} max={MAX_NAME} />
      <TextField label="Email" value={email} onChange={setEmail} max={MAX_EMAIL} email onBlur={() => setEmailLeft(true)} error={emailLeft && email.trim() !== '' && !isValidEmail(email) ? EMAIL_MESSAGE : null} />
      {shares ? (
        <>
          <Text v="footnote" c="textSecondary">{hunt.disclaimerBooths}</Text>
          <Checkbox label={CONSENT_LABEL} checked={consent} onChange={setConsent} />
          <Text v="footnote" c="textSecondary">Required to join this hunt.</Text>
        </>
      ) : (
        <Text v="footnote" c="textSecondary">{hunt.disclaimerInternal}</Text>
      )}
      <Button label="Privacy policy" onPress={() => void openSafeUrl(PRIVACY_POLICY_URL, { httpsOnly: true })} />
      {error ? <Banner tone="danger" icon="alert-circle" text={START_ERRORS[error]} /> : null}
      {error === 'gone' ? <Button label="Back to hunts" onPress={onBackToHunts} /> : null}
      <Button label={starting ? 'Starting…' : 'Start'} filled disabled={!canStart} onPress={submit} />
      <ChurchPicker visible={picking} churches={churches} initial={church ?? undefined} onClose={() => setPicking(false)} onConfirm={(c) => { setChurch(c); setPicking(false); }} />
    </View>
  );
}
