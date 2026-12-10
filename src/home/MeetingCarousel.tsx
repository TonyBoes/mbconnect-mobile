import React from 'react';
import { AccessibilityInfo, Image, Pressable, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { sponsors, type Sponsor } from '../data/sponsors';
import { hairline, light, radii, ratio, spacing, ThemeProvider, useTheme } from '../theme';
import { Chip } from '../ui';
import type { IconName } from '../ui/Icon';
import { openSafeUrl } from '../html/openUrl';

const AUTOPLAY_MS = 5000;
const banner = require('../../assets/images/branding/app-banner.jpg');
const levelChip: Record<Sponsor['level'], { tone: 'selected' | 'warning' | 'neutral' | 'success'; icon: IconName }> = {
  Platinum: { tone: 'selected', icon: 'diamond' },
  Gold: { tone: 'warning', icon: 'star' },
  Silver: { tone: 'neutral', icon: 'ribbon' },
  Emerald: { tone: 'success', icon: 'checkmark-circle' },
};

const readReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const readScreenReader = () => AccessibilityInfo.isScreenReaderEnabled();

/** Follows one accessibility setting (initial value, then change events) while the app is open. */
function useAccessibilitySetting(read: () => Promise<boolean>, event: 'reduceMotionChanged' | 'screenReaderChanged'): boolean {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    void read().then((v) => alive && setOn(v));
    const sub = AccessibilityInfo.addEventListener(event, setOn);
    return () => {
      alive = false;
      sub.remove();
    };
  }, [read, event]);
  return on;
}

/** True while the phone's Reduce Motion setting is on; follows changes while the app is open. */
export function useReduceMotion(): boolean {
  return useAccessibilitySetting(readReduceMotion, 'reduceMotionChanged');
}

/** True while a screen reader (VoiceOver, TalkBack) is on; follows changes while the app is open. */
export function useScreenReader(): boolean {
  return useAccessibilitySetting(readScreenReader, 'screenReaderChanged');
}

/**
 * Meeting Home carousel (round-2 M1): the banner, then one white card per sponsor, page dots below.
 * Autoplays every 5 s, except when Reduce Motion or a screen reader is on, or a finger is down. There is no pause button (owner decision).
 */
export function MeetingCarousel() {
  const { colors, fontScale } = useTheme();
  const reduce = useReduceMotion();
  const reader = useScreenReader();
  const [w, setW] = React.useState(0);
  const [index, setIndex] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const list = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const count = sponsors.length + 1;
  const h = w / ratio.wide;

  // One timer per slide: it is reset by any change of slide, so a swipe restarts the 5 s.
  React.useEffect(() => {
    if (reduce || reader || dragging || !w) return;
    const t = setTimeout(() => {
      const next = (index + 1) % count;
      list.current?.scrollTo({ x: next * w, animated: true });
      setIndex(next);
    }, AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [reduce, reader, dragging, w, index, count]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (w) setIndex(Math.round(e.nativeEvent.contentOffset.x / w));
  };

  return (
    <View style={{ gap: spacing.m }}>
      <View testID="carousel" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ borderRadius: radii.m, overflow: 'hidden' }}>
        <ScrollView
          testID="carousel-list"
          ref={list}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onScrollBeginDrag={() => setDragging(true)}
          onScrollEndDrag={() => setDragging(false)}
        >
          <Image accessibilityIgnoresInvertColors accessibilityLabel="Missouri Baptist Convention Annual Meeting" source={banner} style={{ width: w, height: h }} resizeMode="cover" />
          {sponsors.map((s) => (
            <SponsorSlide key={s.name} sponsor={s} w={w} h={h} fontScale={fontScale} />
          ))}
        </ScrollView>
      </View>
      <View accessible accessibilityLabel={`Slide ${index + 1} of ${count}`} style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.xs }}>
        {Array.from({ length: count }).map((_, k) => (
          <View key={k} style={{ width: spacing.xs, height: spacing.xs, borderRadius: radii.pill, backgroundColor: k === index ? colors.primary : colors.border }} />
        ))}
      </View>
    </View>
  );
}

// White in both schemes (the logos are drawn for white); the chip uses the light palette so it stays readable on it.
function SponsorSlide({ sponsor, w, h, fontScale }: { sponsor: Sponsor; w: number; h: number; fontScale: number }) {
  const { tone, icon } = levelChip[sponsor.level];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sponsor.name}, ${sponsor.level} level sponsor. Opens website`}
      onPress={() => void openSafeUrl(sponsor.link)}
      style={{ width: w, height: h, backgroundColor: light.logoBg, borderWidth: hairline, borderColor: light.border, borderRadius: radii.m, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={{ width: '70%', height: '60%' }}>
        <Image accessibilityIgnoresInvertColors source={sponsor.logo} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
      </View>
      <View style={{ position: 'absolute', bottom: spacing.s }}>
        <ThemeProvider colors={light} fontScale={fontScale}>
          <Chip label={`${sponsor.level} Level Sponsor`} tone={tone} icon={icon} />
        </ThemeProvider>
      </View>
    </Pressable>
  );
}
