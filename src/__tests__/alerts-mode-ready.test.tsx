import { describe, expect, it } from '@jest/globals';
import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { AlertsProvider, useAlerts } from '../data/AlertsProvider';
import { AppModeProvider } from '../data/AppModeProvider';
import type { AlertsSnapshot, AlertsSource } from '../data/alertsController';
import type { ContentCache } from '../data/contentCache';
import { initFlags } from '../data/flags';

const memStore = { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} };
const emptyCache: ContentCache = { get: async () => null, set: async () => {}, remove: async () => {} } as unknown as ContentCache;

const Probe = () => {
  const { unread, freshness } = useAlerts();
  return <Text>{`unread ${unread} ${freshness}`}</Text>;
};

describe('alerts before the app mode is ready', () => {
  it('shows no unread and "checking" until the flags are in, then counts', async () => {
    let push: (s: AlertsSnapshot) => void = () => {};
    const alertsSource: AlertsSource = { subscribe: (cb) => ((push = cb), () => {}) };
    let releaseFlags: () => void = () => {};
    const slowFlagsCache = {
      get: () => new Promise((res) => (releaseFlags = () => res(null))),
      set: async () => {},
      remove: async () => {},
    } as unknown as ContentCache;

    const screen = await render(
      <AppModeProvider cache={slowFlagsCache} source={{ subscribe: () => () => {} }}>
        <AlertsProvider source={alertsSource} seenStore={memStore} cache={emptyCache}>
          <Probe />
        </AlertsProvider>
      </AppModeProvider>,
    );
    await waitFor(() => expect(typeof push).toBe('function'));
    await act(async () => {
      await Promise.resolve();
      push({ alerts: [{ id: '1', title: 't', content: '', priority: 1, year: initFlags.year! }], fromCache: false });
    });
    expect(screen.getByText('unread 0 checking')).toBeTruthy();
    await act(async () => releaseFlags());
    expect(await screen.findByText('unread 1 fresh')).toBeTruthy();
  });
});
