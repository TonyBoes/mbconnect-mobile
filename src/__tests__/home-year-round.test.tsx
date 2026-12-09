import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking, StyleSheet } from 'react-native';

import RootLayout from '../app/_layout';
import HomeScreen from '../app/(tabs)/index';
import TabsLayout from '../app/(tabs)/_layout';
import NewsLayout from '../app/news/_layout';
import type { Flags } from '../data/flags';
import { initFlags } from '../data/flags';
import type { CategoriesSnapshot, NewsQuery, NewsSnapshot } from '../data/newsController';
import type { MenuButton } from '../domain/menuButtons';
import type { NewsItem } from '../domain/news';

const mockOpenPdf = jest.fn<(source: unknown) => Promise<unknown>>();
jest.mock('../documents/openPdf', () => ({
  ...(jest.requireActual('../documents/openPdf') as object),
  openPdf: (source: unknown) => mockOpenPdf(source),
}));

// Fake data layer: in-memory storage, an empty cache, and hand-driven news, flags and menu buttons.
jest.mock('../data/kvStore', () => ({ kvStore: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
jest.mock('../data/cache', () => ({ contentCache: { get: async () => null, set: async () => {}, remove: async () => {} } }));
jest.mock('../data/alertsSource', () => ({ firestoreAlertsSource: { subscribe: () => () => {} } }));
let mockFlags: ((f: Flags) => void) | null = null;
jest.mock('../data/flagsSource', () => ({
  firestoreFlagsSource: {
    subscribe: (cb: (f: Flags) => void) => {
      mockFlags = cb;
      return () => {};
    },
  },
}));
let mockButtons: MenuButton[] = [];
jest.mock('../data/menuButtonsSource', () => ({ firestoreMenuButtonsSource: { fetch: async () => mockButtons } }));
type Live = { q: NewsQuery; data: (s: NewsSnapshot) => void };
const mockLive: Live[] = [];
let mockCats: ((s: CategoriesSnapshot) => void) | null = null;
jest.mock('../data/newsSource', () => ({
  firestoreNewsSource: {
    listen: (q: NewsQuery, _bound: number, data: (s: NewsSnapshot) => void) => {
      mockLive.push({ q, data });
      return () => {};
    },
    listenCategories: (cb: (s: CategoriesSnapshot) => void) => {
      mockCats = cb;
      return () => {};
    },
  },
}));

const NOW = Date.now();
const DAY = 86_400_000;
const story = (n: number, extra: Partial<NewsItem> = {}): NewsItem => ({ id: `s${n}`, title: `Story ${n}`, summary: `Summary ${n}`, body: `Body ${n}`, publishAt: NOW - n * DAY, ...extra });
const button = (label: string, extra: Partial<MenuButton> = {}): MenuButton => ({ id: label, label, active: true, priority: 1, link: `https://example.org/${label}`, linkType: 'web', ...extra });

// The drawer and tab bar list Media and MB Baptisms too, so tile queries stay inside the tile grid.
const tiles = () => within(screen.getByTestId('home-tiles'));
const tilesFind = async (text: string) => within(await screen.findByTestId('home-tiles')).findByText(text);
const routes = { _layout: RootLayout, '(tabs)/_layout': TabsLayout, '(tabs)/index': HomeScreen, '(tabs)/alerts': () => null, '(tabs)/menu': () => null, '(tabs)/dev': () => null, 'news/_layout': NewsLayout, 'news/index': () => null, 'news/[id]': () => null, calendar: () => null, media: () => null, player: () => null, baptisms: () => null, meeting: () => null };

// Renders the app at Home, then answers the news listeners and (optionally) the flags.
const openHome = async ({ news = [] as NewsItem[], fromCache = false, flags = {} as Partial<Flags>, buttons = [] as MenuButton[] } = {}) => {
  mockButtons = buttons;
  await renderRouter(routes, { initialUrl: '/' });
  await waitFor(() => expect(mockLive.filter((l) => l.q.kind === 'recent')).toHaveLength(1));
  await act(async () => {
    mockFlags?.({ ...initFlags, ...flags });
    mockCats?.({ categories: [], fromCache: false });
    mockLive.find((l) => l.q.kind === 'recent')!.data({ items: news, fromCache });
    mockLive.find((l) => l.q.kind === 'pinned')!.data({ items: [], fromCache });
  });
};

let openURL: ReturnType<typeof jest.spyOn>;
beforeEach(() => {
  openURL = jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(undefined as never);
  mockLive.length = 0;
  mockOpenPdf.mockReset().mockResolvedValue({ ok: true });
  mockCats = null;
  mockFlags = null;
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('Year-round Home: latest news', () => {
  it('hides the whole news section, button included, when there is no news', async () => {
    await openHome();
    await screen.findByText('Looking for more resources?');
    expect(screen.queryByText('All News')).toBeNull();
    expect(screen.queryByText(/^Story /)).toBeNull();
  });

  it('gives the lead story the larger title style, unlike the small cards', async () => {
    await openHome({ news: [story(1), story(2)] });
    const size = (t: string) => StyleSheet.flatten(screen.getByText(t).props.style).fontSize;
    // The test device scales text, so compare the two rather than expect literals.
    expect(size('Story 1')).toBeGreaterThan(size('Story 2')!);
    expect(size('Story 1')! / size('Story 2')!).toBeCloseTo(22 / 15, 1);
  });

  it('shows the lead story, the next two and nothing beyond them', async () => {
    await openHome({ news: [1, 2, 3, 4].map((n) => story(n)) });
    expect(await screen.findByText('Story 1')).toBeTruthy();
    expect(screen.getByText('Story 2')).toBeTruthy();
    expect(screen.getByText('Story 3')).toBeTruthy();
    expect(screen.queryByText('Story 4')).toBeNull();
    expect(screen.getByText('Summary 1')).toBeTruthy();
  });

  it('shows no freshness notice when the news is fresh', async () => {
    await openHome({ news: [story(1)] });
    await screen.findByText('Story 1');
    expect(screen.queryByText(/Reconnect to check for updates/)).toBeNull();
  });

  it('shows saved news with the stale notice when offline', async () => {
    await openHome({ news: [story(1)], fromCache: true });
    expect(await screen.findByText('Story 1')).toBeTruthy();
    expect(screen.getByText('Showing saved news. Reconnect to check for updates.')).toBeTruthy();
  });

  it('opens a story detail on tap', async () => {
    await openHome({ news: [story(1)] });
    await fireEvent.press(await screen.findByText('Story 1'));
    await waitFor(() => expect(screen).toHavePathname('/news/s1'));
  });

  it('goes to the news list from All News', async () => {
    await openHome({ news: [story(1)] });
    await fireEvent.press(await screen.findByText('All News'));
    await waitFor(() => expect(screen).toHavePathname('/news'));
  });

  it('shows the badge on a link-only story and opens its link directly', async () => {
    await openHome({ news: [story(1, { body: '', link: 'https://example.org/x', linkType: 'web' })] });
    expect(await screen.findByText('Opens in browser')).toBeTruthy();
    await fireEvent.press(screen.getByText('Story 1'));
    expect(openURL).toHaveBeenCalledWith('https://example.org/x');
  });

  it('opens a PDF-only story through the PDF opener', async () => {
    await openHome({ news: [story(1), story(2, { body: '', link: 'https://example.org/a.pdf', linkType: 'pdf' })] });
    expect(screen.queryByText(/can't be opened/)).toBeNull();
    await fireEvent.press(await screen.findByText('Story 2'));
    await waitFor(() => expect(mockOpenPdf).toHaveBeenCalledWith({ url: 'https://example.org/a.pdf' }));
    expect(openURL).not.toHaveBeenCalled();
  });
});

describe('Year-round Home: tiles', () => {
  it('shows Media, then the active admin buttons by priority then label', async () => {
    await openHome({ buttons: [button('Zed', { priority: 2 }), button('Camp', { priority: 2 }), button('Give', { priority: 1 }), button('Hidden', { active: false })] });
    await tilesFind('Give');
    const labels = tiles().getAllByText(/^(Media|Give|Camp|Zed|Hidden)$/).map((t) => t.props.children);
    expect(labels).toEqual(['Media', 'Give', 'Camp', 'Zed']);
  });

  it('opens an admin button link', async () => {
    await openHome({ buttons: [button('Give')] });
    await fireEvent.press(await tilesFind('Give'));
    expect(openURL).toHaveBeenCalledWith('https://example.org/Give');
  });

  it('opens a PDF admin button through the PDF opener', async () => {
    await openHome({ buttons: [button('Directory', { linkType: 'pdf' })] });
    await fireEvent.press(await tilesFind('Directory'));
    await waitFor(() => expect(mockOpenPdf).toHaveBeenCalledWith({ url: 'https://example.org/Directory' }));
    expect(screen.queryByText(/can't be opened/)).toBeNull();
    expect(openURL).not.toHaveBeenCalled();
  });

  it('opens Media', async () => {
    await openHome();
    await fireEvent.press(await tilesFind('Media'));
    await waitFor(() => expect(screen).toHavePathname('/media'));
  });

  it('shows MB Baptisms only when its flag is on', async () => {
    await openHome();
    await tilesFind('Media');
    expect(tiles().queryByText('MB Baptisms')).toBeNull();
  });

  it('shows MB Baptisms from the flag and opens its placeholder route', async () => {
    await openHome({ flags: { baptismUpdates: true } });
    await fireEvent.press(await tilesFind('MB Baptisms'));
    await waitFor(() => expect(screen).toHavePathname('/baptisms'));
  });

  it('shows Watch Live only when the livestream flag is on, and opens it in the player', async () => {
    await openHome({ flags: { livestream: true, livestreamLink: 'https://example.org/live.m3u8' } });
    await fireEvent.press(await tilesFind('Watch Live'));
    await waitFor(() => expect(screen).toHavePathname('/player'));
    expect(screen).toHaveSearchParams({ kind: 'video', url: 'https://example.org/live.m3u8' });
    expect(openURL).not.toHaveBeenCalled();
  });

  it('does nothing for a livestream link that is not https', async () => {
    await openHome({ flags: { livestream: true, livestreamLink: 'http://example.org/live.m3u8' } });
    await fireEvent.press(await tilesFind('Watch Live'));
    expect(screen).toHavePathname('/');
    expect(openURL).not.toHaveBeenCalled();
  });

  it('has no Watch Live while the flag is off', async () => {
    await openHome({ flags: { livestream: false } });
    await tilesFind('Media');
    expect(tiles().queryByText('Watch Live')).toBeNull();
  });
});

describe('Year-round Home: social and resources', () => {
  it('gives each social button a name, the link role and a 48-point target', async () => {
    await openHome();
    for (const name of ['Facebook', 'X', 'Instagram', 'LinkedIn']) {
      const b = await screen.findByRole('link', { name });
      expect(StyleSheet.flatten(b.props.style).minHeight).toBe(48);
    }
  });

  it('opens the social profiles', async () => {
    await openHome();
    await fireEvent.press(await screen.findByLabelText('Facebook'));
    expect(openURL).toHaveBeenCalledWith('https://www.facebook.com/mobaptist');
  });

  it('opens the website, the email and the phone number', async () => {
    await openHome();
    await fireEvent.press(await screen.findByText('mobaptist.org'));
    await fireEvent.press(screen.getByText('info@mobaptist.org'));
    await fireEvent.press(screen.getByText('(573) 636-0400'));
    expect(openURL.mock.calls.map((c: unknown[]) => c[0])).toEqual(['https://mobaptist.org/', 'mailto:info@mobaptist.org', 'tel:5736360400']);
  });
});
