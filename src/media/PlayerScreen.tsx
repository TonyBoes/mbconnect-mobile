import { useEventListener } from 'expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { minTouch, radii, sizes, spacing, useTheme } from '../theme';
import { Banner, Button, Icon } from '../ui';
import { isPlayableUrl } from './playMedia';

// Error texts as mbc-app (media.service.ts): a stream that fails mid-way is a connection problem; a bad link is not.
export const STREAM_ERROR = { header: "Couldn't reach the media", message: 'Please check your connection and try again.' };
export const OPEN_ERROR = { header: "Couldn't open the media", message: 'Please try again. If it keeps happening, see a staff member.' };

// Full-screen player for video, audio (mp3) and the HLS livestream: expo-video with native controls.
// On iOS expo-video sets the playback audio session itself, so sound plays with the silent switch on.
export function PlayerScreen() {
  const { kind, url } = useLocalSearchParams<{ kind?: string; url?: string }>();
  const router = useRouter();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const { colors } = useTheme();
  const top = useSafeAreaInsets().top;
  const playable = isPlayableUrl(url);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ height: top }} />
      <View style={{ minHeight: minTouch, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: spacing.l, paddingVertical: spacing.s }}>
        <Button label="Close" onPress={close} />
      </View>
      {playable ? <Playing url={url} audio={kind === 'audio'} /> : <Failure error={OPEN_ERROR} />}
    </View>
  );
}

function Playing({ url, audio }: { url: string; audio: boolean }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState(false);
  const player = useVideoPlayer(url, (p) => p.play());
  useEventListener(player, 'statusChange', ({ status, error }) => {
    if (status === 'error') {
      console.error('Error playing media:', url, error?.message);
      setFailed(true);
    } else if (status === 'readyToPlay') setFailed(false);
  });
  return (
    <View style={{ flex: 1, padding: spacing.l, gap: spacing.l }}>
      {failed ? <Failure error={STREAM_ERROR} /> : null}
      <View style={{ flex: 1, borderRadius: radii.m, overflow: 'hidden', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        {audio ? <Icon name="musical-notes" size="xl" c="textSecondary" /> : null}
        <VideoView
          testID="player-view"
          player={player}
          nativeControls
          contentFit="contain"
          accessibilityLabel={audio ? 'Audio player' : 'Video player'}
          style={audio ? { position: 'absolute', left: 0, right: 0, bottom: 0, height: sizes.audioBar } : { width: '100%', height: '100%' }}
        />
      </View>
    </View>
  );
}

function Failure({ error }: { error: { header: string; message: string } }) {
  return (
    <View accessibilityLiveRegion="polite" style={{ padding: spacing.l, gap: spacing.s }}>
      <Banner tone="danger" icon="alert-circle" text={`${error.header}. ${error.message}`} />
    </View>
  );
}
