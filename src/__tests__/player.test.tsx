import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { playMedia } from '../media/playMedia';
import { PlayerScreen } from '../media/PlayerScreen';
import { ThemeProvider } from '../theme';

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: { kind?: string; url?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a) },
  useRouter: () => ({ canGoBack: () => true, back: () => mockBack(), replace: () => {} }),
  useLocalSearchParams: () => mockParams,
}));

// expo-video has no native view under Jest: a fake player we can drive, and a plain view for the surface.
type Listener = (p: { status: string; error?: { message: string } }) => void;
let mockStatus: Listener | null = null;
const mockSource: string[] = [];
jest.mock('expo-video', () => {
  const { View } = jest.requireActual('react-native') as typeof import('react-native');
  return {
    useVideoPlayer: (src: string) => {
      mockSource.push(src);
      return { play: () => {}, addListener: (_e: string, cb: Listener) => { mockStatus = cb; return { remove: () => {} }; } };
    },
    VideoView: (props: Record<string, unknown>) => <View {...props} />,
  };
});

const open = async (params: typeof mockParams) => {
  mockParams = params;
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <ThemeProvider><PlayerScreen /></ThemeProvider>
    </SafeAreaProvider>,
  );
};

beforeEach(() => {
  mockPush.mockClear();
  mockBack.mockClear();
  mockSource.length = 0;
  mockStatus = null;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('playMedia', () => {
  it('opens the player with the kind and the URL for a video, audio and a livestream link', () => {
    playMedia('video', 'https://player.vimeo.com/external/1.m3u8?s=x');
    playMedia('audio', 'https://bucket.s3.amazonaws.com/a.mp3');
    expect(mockPush).toHaveBeenNthCalledWith(1, { pathname: '/player', params: { kind: 'video', url: 'https://player.vimeo.com/external/1.m3u8?s=x' } });
    expect(mockPush).toHaveBeenNthCalledWith(2, { pathname: '/player', params: { kind: 'audio', url: 'https://bucket.s3.amazonaws.com/a.mp3' } });
  });

  it.each(['http://example.org/a.mp4', 'javascript:alert(1)', 'file:///a.mp4', '', undefined])('does nothing for %p', (url) => {
    playMedia('video', url);
    expect(mockPush).not.toHaveBeenCalled();
  });
});

describe('Player screen', () => {
  it('plays the URL it was given with native controls and closes on Close', async () => {
    await open({ kind: 'video', url: 'https://player.vimeo.com/external/1.m3u8' });
    expect(mockSource).toContain('https://player.vimeo.com/external/1.m3u8');
    expect(screen.getByTestId('player-view').props.nativeControls).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('shows the connection message when the stream fails', async () => {
    await open({ kind: 'video', url: 'https://example.org/a.m3u8' });
    expect(screen.queryByText(/Couldn't reach the media/)).toBeNull();
    await act(async () => mockStatus?.({ status: 'error', error: { message: 'boom' } }));
    expect(screen.getByText("Couldn't reach the media. Please check your connection and try again.")).toBeTruthy();
  });

  it('shows the open-failed message, and plays nothing, for a link that is not https', async () => {
    await open({ kind: 'audio', url: 'http://example.org/a.mp3' });
    expect(screen.getByText("Couldn't open the media. Please try again. If it keeps happening, see a staff member.")).toBeTruthy();
    expect(mockSource).toHaveLength(0);
  });
});
