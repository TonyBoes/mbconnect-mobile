import { describe, expect, it } from '@jest/globals';
import { act, render, screen, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from '../app/(tabs)/index';
import { AlertsProvider } from '../data/AlertsProvider';
import { AppModeProvider } from '../data/AppModeProvider';
import { MenuButtonsProvider } from '../data/MenuButtonsProvider';
import { NewsProvider } from '../data/NewsProvider';
import { createContentCache, type KeyValueStore } from '../data/contentCache';
import { initFlags, type Flags } from '../data/flags';
import type { FlagsSource } from '../data/modeController';
import { ThemeProvider } from '../theme';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
};

const renderHome = async (cache = createContentCache(store()), fontScale?: number) => {
  let push: (f: Flags) => void = () => {};
  const source: FlagsSource = {
    subscribe(cb) {
      push = cb;
      return () => {};
    },
  };
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <ThemeProvider fontScale={fontScale}>
        <AppModeProvider cache={cache} source={source}>
          <AlertsProvider source={{ subscribe: () => () => {} }} seenStore={store()} cache={cache}>
            <NewsProvider source={{ listen: () => () => {}, listenCategories: () => () => {} }} cache={cache}>
              <MenuButtonsProvider source={{ fetch: async () => [] }} cache={cache}>
                <HomeScreen />
              </MenuButtonsProvider>
            </NewsProvider>
          </AlertsProvider>
        </AppModeProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return { push: (f: Flags) => act(() => push(f)) };
};

describe('Home by mode', () => {
  it('shows the year-round Home when the flags say year-round', async () => {
    const { push } = await renderHome();
    await push({ ...initFlags, appMode: 'yearRound' });
    expect(await screen.findByText('Looking for more resources?')).toBeTruthy();
    expect(screen.queryByText('Meeting mode')).toBeNull();
  });

  it('shows the meeting Home in meeting mode: no year-round resources, meeting tiles in mbc-app order', async () => {
    const cache = createContentCache(store());
    await cache.set('flags', { ...initFlags, appMode: 'meeting', livestream: true, livestreamLink: 'https://example.org/live', baptismUpdates: true });
    await renderHome(cache);
    const grid = within(await screen.findByTestId('home-tiles'));
    const labels = grid.getAllByRole('button').map((b) => within(b).getAllByText(/\w/).at(-1)!.props.children);
    expect(labels).toEqual(['Watch Live', 'MB Baptisms', 'Schedule', 'Documents', 'Maps', 'Events', 'Speakers', 'Media', 'Sponsors']);
    expect(screen.getByTestId('carousel')).toBeTruthy();
    expect(screen.queryByText('Looking for more resources?')).toBeNull();
  });

  it('leaves out Watch Live and MB Baptisms when their flags are off, and Scavenger Hunts always (no Passport data yet)', async () => {
    const cache = createContentCache(store());
    await cache.set('flags', { ...initFlags, appMode: 'meeting' });
    await renderHome(cache);
    const grid = within(await screen.findByTestId('home-tiles'));
    expect(grid.queryByText('Watch Live')).toBeNull();
    expect(grid.queryByText('MB Baptisms')).toBeNull();
    expect(grid.queryByText('Scavenger Hunts')).toBeNull();
    expect(grid.getByText('Schedule')).toBeTruthy();
  });

  it('lays the meeting tiles out in two columns at normal text and one column above the large-text threshold', async () => {
    const rowSizes = async (fontScale: number) => {
      const cache = createContentCache(store());
      await cache.set('flags', { ...initFlags, appMode: 'meeting' });
      await renderHome(cache, fontScale);
      const grid = await screen.findByTestId('home-tiles');
      return grid.children.map((row) => (typeof row === 'string' ? 0 : row.children.length));
    };
    expect((await rowSizes(1)).slice(0, 3)).toEqual([2, 2, 2]);
    await screen.unmountAsync?.();
    expect((await rowSizes(2)).every((n) => n === 1)).toBe(true);
  });
});
