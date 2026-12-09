import { describe, expect, it } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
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

const renderHome = async (cache = createContentCache(store())) => {
  let push: (f: Flags) => void = () => {};
  const source: FlagsSource = {
    subscribe(cb) {
      push = cb;
      return () => {};
    },
  };
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <ThemeProvider>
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

  it('keeps the meeting placeholder in meeting mode (ticket 10 builds it)', async () => {
    const cache = createContentCache(store());
    await cache.set('flags', { ...initFlags, appMode: 'meeting' });
    await renderHome(cache);
    expect(await screen.findByText('Meeting mode')).toBeTruthy();
  });
});
