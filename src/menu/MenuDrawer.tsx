import type { DrawerContentComponentProps } from 'expo-router/drawer';
import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppMode } from '../data/AppModeProvider';
import { menuItemsFor } from '../domain/menu';
import { hairline, spacing, useTheme } from '../theme';
import { Icon, ListRow, Text } from '../ui';

// Drawer content: today's Menu page items as list rows. Selecting one closes the drawer and goes to its route.
export function MenuDrawer({ navigation }: DrawerContentComponentProps) {
  const { colors } = useTheme();
  const { flags } = useAppMode();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const items = menuItemsFor(flags, new Date());
  return (
    <View
      accessibilityLabel="Menu drawer"
      style={{ flex: 1, backgroundColor: colors.surface, paddingTop: Math.max(insets.top, spacing.xl), paddingBottom: insets.bottom, paddingHorizontal: spacing.l }}
    >
      <Text v="title" accessibilityRole="header" style={{ paddingVertical: spacing.m, borderBottomWidth: hairline, borderBottomColor: colors.border }}>
        Menu
      </Text>
      {items.map((item, i) => (
        <ListRow
          key={item.href}
          title={item.title}
          chevron
          last={i === items.length - 1}
          leading={<Icon name={item.icon} size="l" c="primary" />}
          onPress={() => {
            navigation.closeDrawer();
            router.push(item.href);
          }}
        />
      ))}
    </View>
  );
}
