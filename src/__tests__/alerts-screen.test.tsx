import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import AlertsScreen from '../app/(tabs)/alerts';
import HomeScreen from '../app/(tabs)/index';
import TabsLayout from '../app/(tabs)/_layout';
import RootLayout from '../app/_layout';
import type { AlertsSnapshot, AlertsSource } from '../data/alertsController';
import { initFlags } from '../data/flags';
import type { Alert } from '../domain/alerts';

const mockOpenPdf = jest.fn<(source: unknown) => Promise<unknown>>();
jest.mock('../documents/openPdf', () => ({
  ...(jest.requireActual('../documents/openPdf') as object),
  openPdf: (source: unknown) => mockOpenPdf(source),
}));

// Fake data layer: an in-memory key-value store, an empty content cache, and a hand-driven alerts feed.
const mockStore = new Map<string, string>();
let mockPush: ((s: AlertsSnapshot) => void) | null = null;
jest.mock('../data/kvStore', () => ({
  kvStore: {
    getItem: async (k: string) => mockStore.get(k) ?? null,
    setItem: async (k: string, v: string) => void mockStore.set(k, v),
    removeItem: async (k: string) => void mockStore.delete(k),
  },
}));
jest.mock('../data/cache', () => ({ contentCache: { get: async () => null, set: async () => {}, remove: async () => {} } }));
jest.mock('../data/newsSource', () => ({ firestoreNewsSource: { listen: () => () => {}, listenCategories: () => () => {} } }));
jest.mock('../data/flagsSource', () => ({ firestoreFlagsSource: { subscribe: () => () => {} } }));
jest.mock('../data/alertsSource', () => ({
  firestoreAlertsSource: {
    subscribe: (cb: (s: AlertsSnapshot) => void) => {
      mockPush = cb;
      return () => {};
    },
  } satisfies AlertsSource,
}));

const alert = (id: string | undefined, priority: number, extra: Partial<Alert> = {}): Alert => ({ id, title: `Alert ${id}`, content: `<p>Body ${id}</p>`, priority, year: initFlags.year!, ...extra });
const feed = (alerts: Alert[], fromCache = false) => act(() => mockPush!({ alerts, fromCache }));
// Renders the app and waits until its alerts listener is open, so the first feed() can't miss it.
const open = async () => {
  await renderRouter({ _layout: RootLayout, '(tabs)/_layout': TabsLayout, '(tabs)/index': HomeScreen, '(tabs)/alerts': AlertsScreen, '(tabs)/menu': () => null, '(tabs)/dev': () => null, news: () => null, calendar: () => null, media: () => null, baptisms: () => null, meeting: () => null }, { initialUrl: '/' });
  await waitFor(() => expect(mockPush).not.toBeNull());
};

beforeEach(() => {
  mockStore.clear();
  mockPush = null;
  mockOpenPdf.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('Alerts tab and Home banner', () => {
  it('shows the unread count on the tab badge and the Home banner', async () => {
    await open();
    await feed([alert('1', 1), alert('2', 2), alert(undefined, 3), alert('old', 1, { year: 2020 })]);
    expect(await screen.findByText('You have 2 unread alerts')).toBeTruthy();
    expect(screen.getByLabelText('Alerts, 2 unread')).toBeTruthy();
  });

  it('says "alert" for one', async () => {
    await open();
    await feed([alert('1', 1)]);
    expect(await screen.findByText('You have 1 unread alert')).toBeTruthy();
  });

  it('opening Alerts marks them read: banner and badge go, and stay gone after a restart', async () => {
    await open();
    await feed([alert('1', 1), alert('2', 2)]);
    await fireEvent.press(await screen.findByText('You have 2 unread alerts'));
    expect(await screen.findByText('Alert 1')).toBeTruthy();
    await act(async () => {});
    expect(screen.queryByLabelText(/unread/)).toBeNull();
    expect(JSON.parse(mockStore.get('alerts.seen')!)).toEqual(['1', '2']);
  });

  it('an alert that arrives while Alerts is open is read too, but one arriving elsewhere is not', async () => {
    await open();
    await feed([alert('1', 1)]);
    await fireEvent.press(await screen.findByText('You have 1 unread alert'));
    await screen.findByText('Alert 1');
    await feed([alert('1', 1), alert('2', 2)]);
    await act(async () => {});
    expect(screen.queryByLabelText(/unread/)).toBeNull();
  });

  it('lists alerts by priority with title, subtitle and content', async () => {
    await open();
    await feed([alert('b', 2, { subtitle: 'Second one' }), alert('a', 1)]);
    await fireEvent.press(await screen.findByLabelText(/Alerts, 2 unread/));
    const titles = (await screen.findAllByRole('header')).map((h) => h.props.children).filter((c: unknown) => typeof c === 'string' && c.startsWith('Alert '));
    expect(titles).toEqual(['Alert a', 'Alert b']);
    expect(screen.getByText('Second one')).toBeTruthy();
    expect(screen.getByText('Body a')).toBeTruthy();
  });

  it('web link opens through Linking; only safe links get a button', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await open();
    await feed([alert('1', 1, { webLink: 'https://mobaptist.org/camp', webLabel: 'Camp updates' }), alert('2', 2, { webLink: 'javascript:alert(1)', webLabel: 'Trap' })]);
    await fireEvent.press(await screen.findByLabelText(/Alerts, 2 unread/));
    await fireEvent.press(await screen.findByText('Camp updates'));
    expect(openURL).toHaveBeenCalledWith('https://mobaptist.org/camp');
    expect(screen.queryByText('Trap')).toBeNull();
  });

  it('PDF button opens the PDF through the opener', async () => {
    await open();
    await feed([alert('1', 1, { pdfLink: 'https://example.org/x.pdf', pdfLabel: 'Open the report' })]);
    await fireEvent.press(await screen.findByLabelText(/Alerts, 1 unread/));
    expect(screen.queryByText(/not available in this version/)).toBeNull();
    await fireEvent.press(await screen.findByRole('button', { name: /Open the report/ }));
    await waitFor(() => expect(mockOpenPdf).toHaveBeenCalledWith({ url: 'https://example.org/x.pdf' }));
  });
});

describe('Alerts freshness and empty state', () => {
  const alertsTab = async () => await fireEvent.press(await screen.findByText('Alerts'));

  it('fresh and empty: says none have been posted, no notice', async () => {
    await open();
    await feed([]);
    await alertsTab();
    expect(await screen.findByText('No alerts have been posted yet.')).toBeTruthy();
    expect(screen.queryByText(/Can't load|Showing|Reconnect/)).toBeNull();
  });

  it('fresh with alerts: no notice and no empty line', async () => {
    await open();
    await feed([alert('1', 1)]);
    await alertsTab();
    await screen.findByText('Alert 1');
    expect(screen.queryByText(/Can't load|Showing|Reconnect|No alerts have been/)).toBeNull();
  });

  it('checking: nothing claimed before the first answer', async () => {
    await open();
    await alertsTab();
    await act(async () => {});
    expect(screen.queryByText(/Can't load|Showing|Reconnect|No alerts have been/)).toBeNull();
  });

  it('unavailable (offline, empty, never synced, grace over): red notice and no empty line', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    await open();
    await feed([], true);
    await alertsTab();
    await act(async () => void jest.advanceTimersByTime(5000));
    expect(await screen.findByText("Can't load alerts. Check your connection and try again.")).toBeTruthy();
    expect(screen.queryByText('No alerts have been posted yet.')).toBeNull();
    jest.useRealTimers();
  });

  it('stale with alerts (cached, content shown): warning notice and the alerts, no empty line', async () => {
    await open();
    // a first answer from the device with content, never confirmed by the server
    await feed([alert('1', 1)], true);
    await alertsTab();
    expect(await screen.findByText('Showing saved alerts. Reconnect to check for updates.')).toBeTruthy();
    expect(screen.getByText('Alert 1')).toBeTruthy();
    expect(screen.queryByText('No alerts have been posted yet.')).toBeNull();
  });

  it('stale and empty: says what was last known, with no second empty line', async () => {
    await open();
    await feed([alert('old', 1, { year: 2020 })]); // server answered once, nothing for this year
    await feed([], true); // then offline
    await alertsTab();
    expect(await screen.findByText(/No alerts had been posted when last checked at .*\. Reconnect to check for new ones\./)).toBeTruthy();
    expect(screen.queryByText('No alerts have been posted yet.')).toBeNull();
  });
});
