import React from 'react';

import { Colors, familyFor, hairline, minTouch, scaleCaps, sizes, spacing, type } from '../theme';
import { Icon, IconName } from './Icon';
import { Text } from './Text';

export const tabIcons = { alerts: 'notifications-outline', home: 'home-outline', menu: 'menu' } as const satisfies Record<string, IconName>;
const tabBarHeight = minTouch + spacing.l; // 12 above and below a 24 icon and its label
export type TabId = keyof typeof tabIcons;

// Tab icons and badge ignore the phone's text size; labels follow it up to scaleCaps.tabLabel and the bar grows by the
// extra label height. Icon and label are centred with headroom above and below.
export function tabBarScreenOptions(colors: Colors, bottomInset = 0, fontScale = 1) {
  const height = tabBarHeight + type.caption.lineHeight * (Math.min(fontScale, scaleCaps.tabLabel) - 1);
  return {
    headerShown: false,
    sceneStyle: { backgroundColor: colors.background },
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      borderTopWidth: hairline,
      height: height + bottomInset,
      paddingTop: 0,
      paddingBottom: bottomInset,
    },
    tabBarItemStyle: { height, paddingVertical: spacing.m, justifyContent: 'center' as const },
    tabBarBadgeStyle: {
      backgroundColor: colors.danger.text,
      color: colors.onDanger,
      minWidth: sizes.badge,
      height: sizes.badge,
      borderRadius: sizes.badge,
      fontFamily: familyFor(type.caption.fontWeight),
      fontSize: type.caption.fontSize,
      lineHeight: sizes.badge,
    },
  };
}

// Options for one tab: its icon and label.
export function tabOptions(id: TabId, label: string, badge?: number) {
  return {
    title: label,
    tabBarAccessibilityLabel: badge ? `${label}, ${badge} unread` : label,
    tabBarBadge: badge ? badge : undefined,
    tabBarIcon: ({ focused }: { focused: boolean }) => <Icon name={tabIcons[id]} size="l" fixed c={focused ? 'primary' : 'textSecondary'} />,
    tabBarLabel: ({ focused }: { focused: boolean }) => <Text v="caption" max={scaleCaps.tabLabel} c={focused ? 'primary' : 'textSecondary'}>{label}</Text>,
  };
}
