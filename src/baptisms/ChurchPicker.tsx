import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';

import { CITY_MAX, NAME_MAX, normalizeChurchCity, normalizeChurchName, searchChurches, type Church } from '../domain/churches';
import { hairline, layout, minTouch, radii, spacing, type, useTheme } from '../theme';
import { Button, Card, Icon, ListRow, Text } from '../ui';

/** What Confirm hands back. `orgId` is null for anything typed by hand, and is never shown. */
export interface ChurchInfo {
  name: string;
  city: string;
  orgId: string | null;
}
export type ChurchList = { status: 'loading' } | { status: 'error' } | { status: 'ready'; list: Church[] };

const DEBOUNCE_MS = 150;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function Field({ label, value, onChange, max, multiline, autoFocus }: { label: string; value: string; onChange: (v: string) => void; max: number; multiline?: boolean; autoFocus?: boolean }) {
  const { colors, fontScale } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <Text v="footnote" c="textSecondary">{label}</Text>
      <TextInput
        autoFocus={autoFocus}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        maxLength={max}
        multiline={multiline}
        autoCapitalize="words"
        style={{ minHeight: minTouch, color: colors.text, backgroundColor: colors.background, borderWidth: hairline, borderColor: colors.border, borderRadius: radii.m, paddingHorizontal: spacing.m, paddingVertical: spacing.s, fontSize: type.body.fontSize * fontScale }}
      />
    </View>
  );
}

function Body({ churches, initial, onConfirm, onClose }: Omit<Props, 'visible'>) {
  const { colors, fontScale } = useTheme();
  const { height } = useWindowDimensions();
  const [name, setName] = useState(initial?.name ?? '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [orgId, setOrgId] = useState<string | null>(initial?.orgId ?? null);
  const [manual, setManual] = useState(false);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');

  const list = churches.status === 'ready' && churches.list.length > 0 ? churches.list : null;
  const loading = churches.status === 'loading';
  const selected = useMemo(() => {
    if (!list) return null;
    const byId = orgId ? list.find((c) => c.orgId === orgId) : undefined;
    if (byId) return byId;
    if (!name.trim() || !city.trim()) return null;
    return list.find((c) => same(c.name, name) && same(c.city, city)) ?? null;
  }, [list, orgId, name, city]);
  // Typed values that match no listed church can only be edited by hand.
  const manualMode = manual || (list !== null && !selected && !!(name.trim() || city.trim()));
  const searchLayout = !manualMode && (list !== null || loading);
  const results = useMemo(() => (list ? searchChurches(list, query) : []), [list, query]);

  // 150 ms after the last key press, the typed text becomes the search.
  useEffect(() => {
    const t = setTimeout(() => setQuery(text), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [text]);

  const canConfirm = searchLayout ? !!list && !!selected : !!name.trim() && !!city.trim();
  const confirm = () => {
    if (!canConfirm) return;
    if (searchLayout && selected) onConfirm({ name: selected.name, city: selected.city, orgId: selected.orgId });
    else onConfirm({ name: normalizeChurchName(name).trim(), city: normalizeChurchCity(city).trim(), orgId: null });
  };
  const pick = (c: Church) => {
    setName(c.name);
    setCity(c.city);
    setOrgId(c.orgId);
    setText('');
    setQuery('');
  };
  const enterManual = () => {
    setText('');
    setQuery('');
    setOrgId(null); // kept values are now unverified
    setManual(true);
  };
  const backToSearch = () => {
    setName('');
    setCity('');
    setOrgId(null);
    setManual(false);
  };

  return (
    <KeyboardAvoidingView accessibilityViewIsModal behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'center', padding: spacing.l, backgroundColor: colors.scrim }}>
      <Card style={{ maxHeight: layout.dialogMaxHeight, alignSelf: 'center', width: '100%', maxWidth: layout.dialogMaxWidth, gap: spacing.m }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s }}>
          <Text v="title" accessibilityRole="header" style={{ flex: 1 }}>Church Information</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={spacing.s} style={{ minWidth: minTouch, minHeight: minTouch, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" c="textSecondary" />
          </Pressable>
        </View>

        {/* One body height for every state, so the dialog does not change shape: the search box stays put and only the region under it changes.
            The region shrinks (never below two rows) when text is large or the keyboard is open, so the buttons below stay on screen. */}
        {searchLayout ? (
          <View style={{ flexShrink: 1, gap: spacing.m }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.s }}>
              <Icon name="search" size="m" c="textSecondary" />
              <TextInput
                accessibilityLabel="Search for your church"
                placeholder="Search for your church"
                placeholderTextColor={colors.textSecondary}
                value={text}
                onChangeText={setText}
                autoFocus
                autoCorrect={false}
                returnKeyType="search"
                style={{ flex: 1, minWidth: 0, minHeight: minTouch, color: colors.text, backgroundColor: colors.background, borderWidth: hairline, borderColor: colors.border, borderRadius: radii.m, paddingHorizontal: spacing.m, fontSize: type.body.fontSize * fontScale }}
              />
            </View>
            <View style={{ height: Math.round(height * layout.listHeightFraction), flexShrink: 1, minHeight: layout.listMinHeight }}>
              {loading ? (
                <Text c="textSecondary">Loading churches…</Text>
              ) : query.trim() !== '' ? (
                results.length > 0 ? (
                  <ScrollView keyboardShouldPersistTaps="handled">
                    {results.map((c, i) => (
                      <ListRow key={c.orgId} title={c.name} subtitle={c.city} bold last={i === results.length - 1} onPress={() => pick(c)} />
                    ))}
                  </ScrollView>
                ) : (
                  <Text c="textSecondary">No matching churches.</Text>
                )
              ) : name.trim() || city.trim() ? (
                <ScrollView contentContainerStyle={{ gap: spacing.m }}>
                  <View>
                    <Text v="footnote" c="textSecondary">Church name</Text>
                    <Text v="headline">{selected?.name ?? name}</Text>
                  </View>
                  <View>
                    <Text v="footnote" c="textSecondary">City</Text>
                    <Text v="headline">{selected?.city ?? city}</Text>
                  </View>
                </ScrollView>
              ) : (
                <Text c="textSecondary">Start typing to search for your church</Text>
              )}
            </View>
          </View>
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1, minHeight: layout.listMinHeight }} contentContainerStyle={{ gap: spacing.m }}>
            <Field label="Church name" value={name} onChange={(v) => { setName(v.replace(/[\r\n]+/g, ' ')); setOrgId(null); }} max={NAME_MAX} multiline autoFocus />
            <Field label="City" value={city} onChange={(v) => { setCity(v); setOrgId(null); }} max={CITY_MAX} />
          </ScrollView>
        )}

        <View style={{ gap: spacing.s }}>
          {searchLayout ? <Button label="Manual Entry" onPress={enterManual} /> : list ? <Button label="Church Search" onPress={backToSearch} /> : null}
          <Button label="Confirm" filled disabled={!canConfirm} onPress={confirm} />
        </View>
      </Card>
    </KeyboardAvoidingView>
  );
}

type Props = {
  visible: boolean;
  churches: ChurchList;
  /** The current church, if any; it opens as chosen (listed) or in manual entry (typed). */
  initial?: ChurchInfo;
  onConfirm: (info: ChurchInfo) => void;
  onClose: () => void;
};

/** "Church Information": search the church list, or type the church by hand. Closing changes nothing. */
export function ChurchPicker({ visible, onClose, ...rest }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Body {...rest} onClose={onClose} />
    </Modal>
  );
}
