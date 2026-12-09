import React from 'react';
import { Pressable, View } from 'react-native';

import { minTouch, spacing } from '../theme';
import { Card, Icon, ListRow, Text } from '../ui';
import { RESOURCE_LINKS, SOCIAL_LINKS } from './links';
import { openSafeUrl } from '../html/openUrl';

const open = (url: string) => void openSafeUrl(url);

export function SocialCard() {
  return (
    <Card>
      <Text v="headline">Follow the Missouri Baptist Convention</Text>
      <View style={{ flexDirection: 'row', marginTop: spacing.m, gap: spacing.s }}>
        {SOCIAL_LINKS.map((s) => (
          <Pressable key={s.label} accessibilityRole="link" accessibilityLabel={s.label} onPress={() => open(s.url)} style={{ flex: 1, minHeight: minTouch, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={s.icon} size="xl" c="primary" />
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

export function ResourcesCard() {
  return (
    <Card>
      <Text v="headline">Looking for more resources?</Text>
      <Text v="subhead" c="textSecondary" style={{ marginBottom: spacing.s }}>Our team is glad to help.</Text>
      {RESOURCE_LINKS.map((r, i) => (
        <ListRow key={r.text} title={r.text} leading={<Icon name={r.icon} size="m" c="primary" />} stack chevron last={i === RESOURCE_LINKS.length - 1} onPress={() => open(r.url)} />
      ))}
    </Card>
  );
}
