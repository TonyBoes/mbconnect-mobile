import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import MediaScreen from '../app/media';
import type { ContentCache } from '../data/contentCache';
import type { MediaSource } from '../data/mediaController';
import { MediaProvider } from '../data/MediaProvider';
import type { Media } from '../domain/media';
import { playMedia } from '../media/playMedia';
import { ThemeProvider } from '../theme';

jest.mock('expo-router', () => ({ useRouter: () => ({ canGoBack: () => true, back: () => {}, replace: () => {} }) }));
jest.mock('../media/playMedia', () => ({ playMedia: jest.fn() }));

const item = (title: string, year: number, extra: Partial<Media> = {}): Media => ({ id: `${year}-${title}`, title, year, speakerName: 'Someone', priority: 1, event: 'am', hold: false, thumb: 'https://img.test/t.jpg', ...extra });
const emptyCache: ContentCache = { get: async () => null, set: async () => {}, remove: async () => {} };

const open = async (fetch: MediaSource['fetch']) => {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <ThemeProvider>
        <MediaProvider source={{ fetch }} cache={emptyCache}>
          <MediaScreen />
        </MediaProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
};
const titles = () => screen.queryAllByTestId('media-title').map((t) => t.props.children);

let vimeo: jest.Mock<(url: string) => Promise<Response>>;
beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  // vimeo.com is blocked in the sandbox: nothing here reaches the network.
  vimeo = jest.fn<(url: string) => Promise<Response>>().mockRejectedValue(new Error('offline'));
  globalThis.fetch = vimeo as unknown as typeof fetch;
});
afterEach(() => {
  jest.restoreAllMocks();
});

// The pictures are decorative (no accessible label); cards are in the order of the titles.
type Json = { type: string; props: Record<string, unknown>; children?: (Json | string)[] | null };
const images = (n: Json | Json[] | null): Json[] => (n === null ? [] : Array.isArray(n) ? n.flatMap(images) : [...(n.type === 'Image' ? [n] : []), ...((n.children ?? []).filter((c) => typeof c !== 'string') as Json[]).flatMap(images)]);
const thumbUri = (title: string) => (images(screen.toJSON() as Json | Json[] | null)[titles().indexOf(title)].props.source as { uri?: string });

describe('Media screen', () => {
  it('shows the newest year by default, ordered, without held items', async () => {
    await open(async () => [item('Old', 2023), item('PC talk', 2024, { event: 'pc' }), item('Held', 2024, { hold: true }), item('AM talk', 2024)]);
    await screen.findByText('AM talk');
    expect(titles()).toEqual(['AM talk', 'PC talk']);
    expect(screen.queryByText('Held')).toBeNull();
  });

  it('switches year from the tabs', async () => {
    await open(async () => [item('Old', 2023), item('New', 2024)]);
    await screen.findByText('New');
    await fireEvent.press(screen.getByRole('tab', { name: '2023' }));
    expect(titles()).toEqual(['Old']);
  });

  it('shows the event and year chips, speaker and title', async () => {
    await open(async () => [item('Opening', 2024, { event: 'pc', speakerName: 'Wes Fowler' })]);
    expect(await screen.findByText("Pastor's Conference")).toBeTruthy();
    expect(screen.getAllByText('2024').length).toBeGreaterThan(0);
    expect(screen.getByText('Wes Fowler')).toBeTruthy();
  });

  it('searches every year by title, speaker or year', async () => {
    await open(async () => [item('Opening Sermon', 2024, { speakerName: 'Wes Fowler' }), item('Closing', 2023, { speakerName: 'Chris Williams' })]);
    await screen.findByText('Opening Sermon');
    await fireEvent.press(screen.getByRole('tab', { name: 'Search' }));
    expect(screen.getByText('Type a title, speaker or year to search the archive.')).toBeTruthy();
    const box = screen.getByLabelText('Search the archive');
    await fireEvent.changeText(box, 'williams');
    expect(titles()).toEqual(['Closing']);
    await fireEvent.changeText(box, '2024');
    expect(titles()).toEqual(['Opening Sermon']);
    await fireEvent.changeText(box, 'sermon');
    expect(titles()).toEqual(['Opening Sermon']);
  });

  it('says when nothing matches the search', async () => {
    await open(async () => [item('Opening', 2024)]);
    await screen.findByText('Opening');
    await fireEvent.press(screen.getByRole('tab', { name: 'Search' }));
    await fireEvent.changeText(screen.getByLabelText('Search the archive'), 'zzz');
    expect(screen.getByText('No media found for "zzz".')).toBeTruthy();
    expect(screen.getByText('Try a different title, speaker or year.')).toBeTruthy();
  });

  it('says nothing has been posted only after a fresh check', async () => {
    await open(async () => []);
    expect(await screen.findByText('No media has been posted yet.')).toBeTruthy();
  });

  it('does not say it while checking, and shows the unavailable notice when nothing loads', async () => {
    await open(() => Promise.reject(new Error('offline')));
    expect(await screen.findByText("Can't load media. Check your connection and try again.")).toBeTruthy();
    expect(screen.queryByText('No media has been posted yet.')).toBeNull();
  });

  it('has a Video button and an Audio button only for the links an item has, and plays them', async () => {
    await open(async () => [item('Both', 2024, { videoLink: 'https://v.test/external/1.m3u8', audioLink: 'https://a.test/a.mp3' }), item('Audio only', 2023, { audioLink: 'https://a.test/b.mp3' })]);
    await screen.findByText('Both');
    await fireEvent.press(screen.getByRole('button', { name: /^Play video/ }));
    expect(playMedia).toHaveBeenCalledWith('video', 'https://v.test/external/1.m3u8');
    await fireEvent.press(screen.getByRole('button', { name: /^Play audio/ }));
    expect(playMedia).toHaveBeenCalledWith('audio', 'https://a.test/a.mp3');
    await fireEvent.press(screen.getByRole('tab', { name: '2023' }));
    expect(screen.queryByRole('button', { name: /^Play video/ })).toBeNull();
    expect(screen.getByRole('button', { name: /^Play audio/ })).toBeTruthy();
  });

  it('labels each Video and Audio button with the item title, and hides the thumbnail from screen readers', async () => {
    await open(async () => [item('Opening talk', 2024, { videoLink: 'https://v.test/external/1.m3u8', audioLink: 'https://a.test/a.mp3' })]);
    await screen.findByText('Opening talk');
    expect(screen.getByRole('button', { name: 'Play video: Opening talk' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Play audio: Opening talk' })).toBeTruthy();
    expect(screen.queryByLabelText(/Thumbnail/)).toBeNull();
  });

  describe('thumbnails', () => {
    it('ignores a thumb that is not https', async () => {
      await open(async () => [item('Plain', 2024, { thumb: 'http://img.test/t.jpg' })]);
      await screen.findByText('Plain');
      expect(thumbUri('Plain').uri).toBeUndefined();
    });

    it('uses the uploaded thumb and never asks Vimeo', async () => {
      await open(async () => [item('Has thumb', 2024, { videoLink: 'https://p.test/external/111.m3u8' })]);
      await screen.findByText('Has thumb');
      expect(thumbUri('Has thumb').uri).toBe('https://img.test/t.jpg');
      expect(vimeo).not.toHaveBeenCalled();
    });

    it("falls back to Vimeo's default for the video id, asking once per id", async () => {
      vimeo.mockResolvedValue({ ok: true, json: async () => [{ thumbnail_large: 'https://i.vimeocdn.com/x.jpg' }] } as Response);
      await open(async () => [
        item('A', 2024, { thumb: undefined, videoLink: 'https://p.test/external/222.m3u8?s=1' }),
        item('B', 2024, { thumb: undefined, videoLink: 'https://p.test/external/222.m3u8?s=2', priority: 2 }),
      ]);
      await waitFor(() => expect(thumbUri('A').uri).toBe('https://i.vimeocdn.com/x.jpg'));
      await waitFor(() => expect(thumbUri('B').uri).toBe('https://i.vimeocdn.com/x.jpg'));
      expect(vimeo).toHaveBeenCalledTimes(1);
      expect(vimeo).toHaveBeenCalledWith('https://vimeo.com/api/v2/video/222.json');
    });

    it('shows the placeholder when Vimeo fails or there is no video', async () => {
      await open(async () => [item('Fails', 2024, { thumb: undefined, videoLink: 'https://p.test/external/333.m3u8' }), item('Audio', 2024, { thumb: undefined, audioLink: 'https://a.test/a.mp3', priority: 2 })]);
      await screen.findByText('Fails');
      await waitFor(() => expect(vimeo).toHaveBeenCalledTimes(1));
      expect(thumbUri('Fails').uri).toBeUndefined();
      expect(thumbUri('Audio').uri).toBeUndefined();
    });
  });
});

describe('Media screen with a long archive', () => {
  it('renders only a window of the 500 cards of a year', async () => {
    await open(async () => Array.from({ length: 500 }, (_, i) => item(`Talk ${i}`, 2024, { priority: i })));
    await screen.findByText('Talk 0');
    expect(titles().length).toBeGreaterThan(0);
    expect(titles().length).toBeLessThan(60);
  });

  it('shows the last talks when the list is scrolled down', async () => {
    await open(async () => Array.from({ length: 500 }, (_, i) => item(`Talk ${i}`, 2024, { priority: i })));
    await screen.findByText('Talk 0');
    expect(screen.queryByText('Talk 499')).toBeNull();
    const list = screen.getByTestId('screen-list');
    const layout = { width: 390, height: 800 };
    await fireEvent(list, 'layout', { nativeEvent: { layout } });
    await fireEvent(list, 'contentSizeChange', 390, 90000);
    await fireEvent.scroll(list, { nativeEvent: { contentOffset: { x: 0, y: 89200 }, contentSize: { width: 390, height: 90000 }, layoutMeasurement: layout } });
    expect(await screen.findByText('Talk 499')).toBeTruthy();
    expect(titles().length).toBeLessThan(60);
  });
});
