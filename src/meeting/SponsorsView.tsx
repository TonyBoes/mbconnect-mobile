import React from 'react';
import { Image, Pressable, View } from 'react-native';

import { sortSponsors, sponsors, type Sponsor, type SponsorLevel } from '../data/sponsors';
import { radii, ratio, spacing, useTheme } from '../theme';
import { Card, Chip, Text } from '../ui';
import type { Tone } from '../ui/Chip';
import { openSafeUrl } from '../html/openUrl';

// Each level gets a tone, but the label always says the level too.
const TONE: Record<SponsorLevel, Tone> = { Platinum: 'neutral', Gold: 'warning', Silver: 'neutral', Emerald: 'success' };

// Full card width on a white backing (both schemes), height from the logo's own aspect ratio (read on load) so nothing is cropped or stretched.
function Logo({ sponsor }: { sponsor: Sponsor }) {
  const { colors } = useTheme();
  const [aspect, setAspect] = React.useState<number>(ratio.wide); // until the file loads and reports its size
  return (
    <View style={{ width: '100%', backgroundColor: colors.logoBg, borderRadius: radii.s, padding: spacing.m }}>
      <Image accessibilityLabel={sponsor.name} source={sponsor.logo} onLoad={(e) => {
          // Native reports the file size in nativeEvent.source; react-native-web only on the DOM image.
          const img = (e as unknown as { target?: { naturalWidth?: number; naturalHeight?: number } }).target;
          const { width, height } = e.nativeEvent?.source ?? { width: img?.naturalWidth, height: img?.naturalHeight };
          if (width && height) setAspect(width / height);
        }} style={{ width: '100%', aspectRatio: aspect }} resizeMode="contain" />
    </View>
  );
}

export function SponsorsView() {
  return (
    <>
      {sortSponsors(sponsors).map((s) => (
        <Card key={s.name} flush>
          <Pressable accessibilityRole="link" accessibilityLabel={`${s.name}, ${s.level} level sponsor. Opens website`} onPress={() => void openSafeUrl(s.link)} style={{ padding: spacing.l, gap: spacing.m }}>
            <Logo sponsor={s} />
            <View style={{ gap: spacing.xs }}>
              <Text v="headline">{s.name}</Text>
              <Chip label={`${s.level} Level Sponsor`} tone={TONE[s.level]} icon="ribbon" />
            </View>
            {s.description ? <Text c="textSecondary">{s.description}</Text> : null}
          </Pressable>
        </Card>
      ))}
    </>
  );
}
