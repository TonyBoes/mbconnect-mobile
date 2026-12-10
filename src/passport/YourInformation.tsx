import React, { useState } from 'react';
import { View } from 'react-native';

import { ChurchBox } from '../baptisms/ChurchBox';
import { ChurchPicker, type ChurchInfo, type ChurchList } from '../baptisms/ChurchPicker';
import { normalizeChurchCity, normalizeChurchName } from '../domain/churches';
import { MAX_EMAIL, MAX_NAME, type Attendee } from '../domain/passport';
import { EMAIL_MESSAGE, isValidEmail } from '../domain/passportSignUp';
import { spacing } from '../theme';
import { Banner, Button, Card, Text, TextField } from '../ui';

const SAVE_ERROR = "Your details weren't saved because the app lost track of your hunt. Close and reopen the app, then try again.";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text v="footnote" c="textSecondary">{label}</Text>
      <Text v="headline">{value}</Text>
    </View>
  );
}

/** The attendee record every hunt shares: a summary with Edit, or the edit form with Cancel / Save. */
export function YourInformation({ attendee, churches, consentLine, onSave }: { attendee: Attendee; churches: ChurchList; consentLine?: string; onSave: (attendee: Attendee) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [church, setChurch] = useState<ChurchInfo | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const edit = () => {
    setName(attendee.name);
    setEmail(attendee.email);
    setChurch({ name: attendee.churchName, city: attendee.churchCity, orgId: attendee.churchOrgId ?? null });
    setFailed(false);
    setEditing(true);
  };
  const canSave = name.trim() !== '' && isValidEmail(email) && !!church && church.name.trim() !== '' && church.city.trim() !== '' && !saving;
  const save = async () => {
    if (!canSave || !church) return;
    setSaving(true);
    setFailed(false);
    try {
      await onSave({ name: name.trim(), email: email.trim(), churchName: normalizeChurchName(church.name).trim(), churchCity: normalizeChurchCity(church.city).trim(), churchOrgId: church.orgId });
      setEditing(false);
    } catch (err) {
      // Saving only queues a write, so the reachable errors are 'Not signed in.' and 'No hunt in progress.' Raw text stays out of the UI.
      console.error('[passport] could not save attendee details', err);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: spacing.m }}>
      <Text v="title" accessibilityRole="header">Your information</Text>
      <Card style={{ gap: spacing.m }}>
        {editing ? (
          <>
            <Text c="textSecondary">All fields are required.</Text>
            <ChurchBox church={church} onOpen={() => setPicking(true)} />
            <TextField label="Full name" value={name} onChange={setName} max={MAX_NAME} />
            <TextField label="Email" value={email} onChange={setEmail} max={MAX_EMAIL} email error={email.trim() !== '' && !isValidEmail(email) ? EMAIL_MESSAGE : null} />
            {failed ? <Banner tone="danger" icon="alert-circle" text={SAVE_ERROR} /> : null}
            <Button label="Cancel" onPress={() => { setEditing(false); setFailed(false); }} />
            <Button label={saving ? 'Saving…' : 'Save'} accessibilityLabel="Save" filled disabled={!canSave} onPress={save} />
            <ChurchPicker visible={picking} churches={churches} initial={church ?? undefined} onClose={() => setPicking(false)} onConfirm={(c) => { setChurch(c); setPicking(false); }} />
          </>
        ) : (
          <>
            <Row label="Full name" value={attendee.name} />
            <Row label="Email" value={attendee.email} />
            <Row label="Church name" value={attendee.churchName} />
            <Row label="City" value={attendee.churchCity} />
            <Button label="Edit" accessibilityLabel="Edit your information" onPress={edit} />
          </>
        )}
        {consentLine ? <Text v="footnote" c="textSecondary">{consentLine}</Text> : null}
      </Card>
    </View>
  );
}
