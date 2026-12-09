import React from 'react';
import { Modal, View } from 'react-native';

import { layout, spacing, useTheme } from '../theme';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export interface DialogAction {
  label: string;
  onPress: () => void;
  /** The main action: drawn filled. */
  filled?: boolean;
}

const TITLE_ID = 'dialog-title';

/**
 * A message that needs an answer: a title, text and buttons, stacked. It can only be closed by a button (a tap outside
 * or the Android back button does nothing). Read as an alert dialog with the title as its name; the modal keeps screen
 * reader focus inside while it is open. On the web, react-native-web's Modal moves keyboard focus in, traps Tab and returns focus to the opener;
 * `node scripts/check-dialog-focus.mjs` checks that in Chromium.
 */
export function Dialog({ visible, title, message, actions }: { visible: boolean; title: string; message: string; actions: DialogAction[] }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View accessibilityViewIsModal style={{ flex: 1, justifyContent: 'center', padding: spacing.l, backgroundColor: colors.scrim }}>
        <View role="alertdialog" aria-modal aria-labelledby={TITLE_ID} style={{ alignSelf: 'center', width: '100%', maxWidth: layout.dialogMaxWidth }}>
          <Card style={{ gap: spacing.m }}>
            <Text v="title" nativeID={TITLE_ID} accessibilityRole="header">{title}</Text>
            <Text>{message}</Text>
            <View style={{ gap: spacing.s }}>
              {actions.map((a, i) => <Button key={`${i}:${a.label}`} label={a.label} filled={a.filled} onPress={a.onPress} />)}
            </View>
          </Card>
        </View>
      </View>
    </Modal>
  );
}
