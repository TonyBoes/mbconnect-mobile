import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import DocumentsScreen from '../app/documents';
import { AppModeProvider } from '../data/AppModeProvider';
import { BulletinsProvider } from '../data/BulletinsProvider';
import type { BulletinsSource } from '../data/bulletinsController';
import type { ContentCache } from '../data/contentCache';
import { ThemeProvider } from '../theme';
import type { Bulletin } from '../domain/bulletins';
import { CANT_REACH } from '../documents/openPdf';
import { fake } from '../test-support/fakeFileSystem';

jest.mock('expo-router', () => ({ useRouter: () => ({ canGoBack: () => true, back: () => {}, replace: () => {} }) }));
jest.mock('expo-file-system', () => (jest.requireActual('../test-support/fakeFileSystem') as typeof import('../test-support/fakeFileSystem')).fakeFileSystem);
// Made-up module ids stand for the bundled files; every other asset (fonts) is left alone.
jest.mock('../documents/bundledPdfs', () => ({
  bundledPdf: {
    report2026: { bundled: 9001, name: '2026 Book of Reports.pdf' },
    bhhmRecommendation: { bundled: 9002, name: 'BHHM-MBCH Recommendation.pdf' },
    report2025: { bundled: 9003, name: '2025 Book of Reports.pdf' },
    taskForce2025: { bundled: 9004, name: '2025 CC Task Force Report.pdf' },
    tuesdayMorning2025: { bundled: 9005, name: '2025 Tuesday Morning Bulletin.pdf' },
    tuesdayAfternoon2025: { bundled: 9006, name: '2025 Tuesday Afternoon Bulletin.pdf' },
  },
}));
jest.mock('expo-asset', () => {
  const actual = jest.requireActual('expo-asset') as { Asset: { fromModule: (m: unknown) => unknown } };
  const { fake: fs } = jest.requireActual('../test-support/fakeFileSystem') as typeof import('../test-support/fakeFileSystem');
  const fromModule = actual.Asset.fromModule.bind(actual.Asset);
  actual.Asset.fromModule = (m: unknown) => {
    if (typeof m !== 'number' || m < 9000) return fromModule(m);
    const asset = { uri: `http://metro/${m}`, localUri: null as string | null, downloadAsync: async () => {
      asset.localUri = `file:///assets/${m}`;
      fs.files.set(asset.localUri, 'pdf-bytes');
      return asset;
    } };
    return asset;
  };
  return actual;
});

const b = (title: string, priority: number, year = 2026, extra: Partial<Bulletin> = {}): Bulletin => ({ id: title, title, link: `https://files.test/${encodeURIComponent(title)}.pdf`, priority, year, ...extra });
const memoryCache = (initial?: Bulletin[], fetchedAt = 0): ContentCache => ({
  get: (async (key: string) => (key === 'bulletins' && initial ? { value: initial, fetchedAt } : null)) as ContentCache['get'],
  set: async () => {},
  remove: async () => {},
});
const flagsSource = { subscribe: () => () => {} };

const open = async (fetch: BulletinsSource['fetch'], cache = memoryCache()) => {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
    <ThemeProvider>
      <AppModeProvider cache={memoryCache()} source={flagsSource}>
        <BulletinsProvider source={{ fetch }} cache={cache}>
          <DocumentsScreen />
        </BulletinsProvider>
      </AppModeProvider>
    </ThemeProvider>
    </SafeAreaProvider>,
  );
};

beforeEach(() => {
  fake.reset();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('Documents screen', () => {
  it('shows the three cards', async () => {
    await open(async () => []);
    for (const t of ['Book of Reports', 'Bulletins', 'Documents from 2025']) expect(await screen.findByText(t)).toBeTruthy();
  });

  it('lists this year\'s bulletins by priority and leaves other years out', async () => {
    await open(async () => [b('Tuesday PM', 2), b('Last year', 1, 2025), b('Tuesday AM', 1)]);
    await screen.findByText('Tuesday AM');
    expect(screen.queryByText('Last year')).toBeNull();
    const shown = screen.getAllByText(/^Tuesday (AM|PM)$/).map((t) => t.props.children);
    expect(shown).toEqual(['Tuesday AM', 'Tuesday PM']);
    expect(screen.queryByText('No bulletins have been posted yet.')).toBeNull();
  });

  it('opens a bulletin by URL and revision', async () => {
    await open(async () => [b('Tuesday AM', 1, 2026, { revision: 'r2' })]);
    await fireEvent.press(await screen.findByText('Tuesday AM'));
    await waitFor(() => expect(fake.downloads).toEqual(['https://files.test/Tuesday%20AM.pdf']));
    expect(fake.previewed).toHaveLength(1);
  });

  it('says no bulletins have been posted only after a fresh check', async () => {
    await open(async () => [b('Last year', 1, 2025)]);
    expect(await screen.findByText('No bulletins have been posted yet.')).toBeTruthy();
  });

  it('does not say it while checking', async () => {
    await open(() => new Promise(() => {}));
    await screen.findByText('Bulletins');
    expect(screen.queryByText('No bulletins have been posted yet.')).toBeNull();
  });

  it('shows the unavailable notice, and no empty text, when nothing loads', async () => {
    await open(async () => {
      throw new Error('offline');
    });
    expect(await screen.findByText("Can't load bulletins. Check your connection and try again.")).toBeTruthy();
    expect(screen.queryByText('No bulletins have been posted yet.')).toBeNull();
  });

  it('shows saved bulletins with the stale notice when the saved copy is old and the fetch fails', async () => {
    await open(
      async () => {
        throw new Error('offline');
      },
      memoryCache([b('Tuesday AM', 1)], Date.now() - 7 * 3_600_000),
    );
    expect(await screen.findByText('Tuesday AM')).toBeTruthy();
    expect(await screen.findByText(/^Showing bulletins saved .*Reconnect to check for updates\.$/)).toBeTruthy();
    expect(screen.queryByText('No bulletins have been posted yet.')).toBeNull();
  });

  it('opens the bundled buttons with the right files', async () => {
    await open(async () => []);
    const labels = ['2026 Book of Reports', 'BHHM/MBCH Recommendation', '2025 Book of Reports', '2025 Tuesday Morning Bulletin', '2025 Tuesday Afternoon Bulletin', '2025 Credentials Committee Task Force Report'];
    for (const l of labels) {
      await fireEvent.press(await screen.findByText(l));
      await waitFor(() => expect(fake.previewed.length).toBe(labels.indexOf(l) + 1));
    }
    expect(fake.previewed.map((p) => p.uri.split('/').pop())).toEqual([
      '2026 Book of Reports.pdf',
      'BHHM-MBCH Recommendation.pdf',
      '2025 Book of Reports.pdf',
      '2025 Tuesday Morning Bulletin.pdf',
      '2025 Tuesday Afternoon Bulletin.pdf',
      '2025 CC Task Force Report.pdf',
    ]);
  });

  it('shows the could-not-reach message when a bulletin download fails', async () => {
    await open(async () => [b('Tuesday AM', 1)]);
    fake.failDownloads = true;
    await fireEvent.press(await screen.findByText('Tuesday AM'));
    expect(await screen.findByText(CANT_REACH)).toBeTruthy();
  });
});
