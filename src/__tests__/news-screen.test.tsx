import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, waitFor, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import RootLayout from '../app/_layout';
import HomeScreen from '../app/(tabs)/index';
import TabsLayout from '../app/(tabs)/_layout';
import NewsLayout from '../app/news/_layout';
import NewsDetailScreen from '../app/news/[id]';
import NewsScreen from '../app/news/index';
import type { CategoriesSnapshot, NewsQuery, NewsSnapshot, NewsSource } from '../data/newsController';
import type { NewsCategory, NewsItem } from '../domain/news';

const mockOpenPdf = jest.fn<(source: unknown) => Promise<unknown>>();
jest.mock('../documents/openPdf', () => ({
  ...(jest.requireActual('../documents/openPdf') as object),
  openPdf: (source: unknown) => mockOpenPdf(source),
}));

// Fake data layer: in-memory storage, an empty cache, and hand-driven news queries.
jest.mock('../data/kvStore', () => ({ kvStore: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
jest.mock('../data/cache', () => ({ contentCache: { get: async () => null, set: async () => {}, remove: async () => {} } }));
jest.mock('../data/flagsSource', () => ({ firestoreFlagsSource: { subscribe: () => () => {} } }));
jest.mock('../data/alertsSource', () => ({ firestoreAlertsSource: { subscribe: () => () => {} } }));

type Live = { q: NewsQuery; data: (s: NewsSnapshot) => void; closed: boolean };
const mockLive: Live[] = [];
let mockCats: ((s: CategoriesSnapshot) => void) | null = null;
jest.mock('../data/newsSource', () => ({
  firestoreNewsSource: {
    listen: (q: NewsQuery, _bound: number, data: (s: NewsSnapshot) => void) => {
      const l: Live = { q, data, closed: false };
      mockLive.push(l);
      return () => void (l.closed = true);
    },
    listenCategories: (cb: (s: CategoriesSnapshot) => void) => {
      mockCats = cb;
      return () => {};
    },
  } satisfies NewsSource,
}));

const NOW = Date.now();
const DAY = 86_400_000;
const story = (id: string, extra: Partial<NewsItem> = {}): NewsItem => ({ id, title: `Story ${id}`, summary: `Summary ${id}`, body: `Body of ${id}`, publishAt: NOW - DAY, category: 'missions', ...extra });
const cat = (id: string, order: number, extra: Partial<NewsCategory> = {}): NewsCategory => ({ id, name: id[0].toUpperCase() + id.slice(1), image: '', order, active: true, ...extra });
const open = (kind: NewsQuery['kind']) => mockLive.filter((l) => !l.closed && l.q.kind === kind);

const routes = { _layout: RootLayout, '(tabs)/_layout': TabsLayout, '(tabs)/index': HomeScreen, '(tabs)/alerts': () => null, '(tabs)/menu': () => null, '(tabs)/dev': () => null, 'news/_layout': NewsLayout, 'news/index': NewsScreen, 'news/[id]': NewsDetailScreen, calendar: () => null, media: () => null, baptisms: () => null, meeting: () => null };
// Renders the app at /news and waits for the main listeners, then answers them.
const openNews = async (recent: NewsItem[], pinned: NewsItem[] = [], cats: NewsCategory[] = [cat('missions', 1), cat('events', 2)], url = '/news') => {
  await renderRouter(routes, { initialUrl: url });
  await waitFor(() => expect(open('recent')).toHaveLength(1));
  await act(async () => {
    mockCats!({ categories: cats, fromCache: false });
    open('recent')[0].data({ items: recent, fromCache: false });
    open('pinned')[0].data({ items: pinned, fromCache: false });
  });
};

let openURL: ReturnType<typeof jest.spyOn>;
beforeEach(() => {
  openURL = jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(undefined as never);
  mockOpenPdf.mockReset().mockResolvedValue({ ok: true });
  mockLive.length = 0;
  mockCats = null;
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('News: Current tab', () => {
  it('shows full cards, pinned first, each with its category and a date', async () => {
    await openNews([story('a'), story('b', { category: 'events' })], [story('p', { pinned: true })]);
    const titles = (await screen.findAllByText(/^Story /)).map((t) => t.props.children);
    expect(titles).toEqual(['Story p', 'Story a', 'Story b']);
    expect(screen.getByText('Summary a')).toBeTruthy();
    expect(screen.getAllByText('Missions').length).toBeGreaterThan(0);
  });

  it('offers Current and the active categories as tabs, Current selected', async () => {
    await openNews([story('a')], [], [cat('missions', 1), cat('events', 2), cat('old', 3, { active: false })]);
    const tabs = await screen.findAllByRole('tab');
    expect(tabs.map((t) => (within(t).queryByText(/^(Current|Missions|Events|Old)$/)?.props.children as string))).toEqual(['Current', 'Missions', 'Events']);
    expect(within(screen.getByRole('tab', { selected: true })).getByText('Current')).toBeTruthy();
  });

  it('a story with a link and no body shows "Opens in browser" and opens the link directly', async () => {
    await openNews([story('l', { body: '', link: 'https://mobaptist.org/camp' })]);
    expect(screen.getByText('Opens in browser')).toBeTruthy();
    await fireEvent.press(screen.getByText('Story l'));
    expect(openURL).toHaveBeenCalledWith('https://mobaptist.org/camp');
    expect(screen.queryByText('This story is not available')).toBeNull();
  });

  it('a PDF-only story shows "PDF" and opens its PDF through the opener', async () => {
    await openNews([story('f', { body: '', link: 'https://mobaptist.org/x.pdf', linkType: 'pdf' })]);
    expect(screen.getByText('PDF')).toBeTruthy();
    expect(screen.queryByText(/not available|can't be opened/)).toBeNull();
    await fireEvent.press(screen.getByText('Story f'));
    await waitFor(() => expect(mockOpenPdf).toHaveBeenCalledWith({ url: 'https://mobaptist.org/x.pdf' }));
    expect(openURL).not.toHaveBeenCalled();
  });

  it('a story with a body and a PDF link opens the PDF from its detail page', async () => {
    await openNews([story('g', { link: 'https://mobaptist.org/g.pdf', linkType: 'pdf', linkLabel: 'Read the report' })]);
    await fireEvent.press(await screen.findByText('Story g'));
    await fireEvent.press(await screen.findByRole('button', { name: /Read the report/ }));
    await waitFor(() => expect(mockOpenPdf).toHaveBeenCalledWith({ url: 'https://mobaptist.org/g.pdf' }));
    expect(screen.queryByText(/not available in this version/)).toBeNull();
  });

  it('shows the failure text when the PDF cannot be opened', async () => {
    mockOpenPdf.mockResolvedValue({ ok: false, message: 'Couldn\'t open the document. Please try again.' });
    await openNews([story('f', { body: '', link: 'https://mobaptist.org/x.pdf', linkType: 'pdf' })]);
    await fireEvent.press(screen.getByText('Story f'));
    expect(await screen.findByText(/Couldn't open the document/)).toBeTruthy();
  });

  it('opens a story with a body on its detail page, drawn from the body format', async () => {
    await openNews([story('a', { body: '### Heading\n\nSome **bold** words\n\n- one\n- two' })]);
    await fireEvent.press(await screen.findByText('Story a'));
    expect(await screen.findByText('Heading')).toBeTruthy();
    expect(screen.getByText('bold')).toBeTruthy();
    expect(screen.getByText('two')).toBeTruthy();
  });

  it('says there is no news only once the server has answered', async () => {
    await openNews([]);
    expect(await screen.findByText('No news yet.')).toBeTruthy();
  });

  it('while nothing has answered it says loading, not empty', async () => {
    await renderRouter(routes, { initialUrl: '/news' });
    expect(await screen.findByText('Loading news…')).toBeTruthy();
    expect(screen.queryByText('No news yet.')).toBeNull();
  });
});

describe('News: a category tab', () => {
  it('starts its own category listener with compact rows, and drops it on leaving the tab', async () => {
    await openNews([story('a')]);
    await fireEvent.press(screen.getByText('Events'));
    await waitFor(() => expect(open('category')).toHaveLength(1));
    expect(open('category')[0].q).toEqual({ kind: 'category', id: 'events' });
    await act(async () => open('category')[0].data({ items: [story('e1', { category: 'events' })], fromCache: false }));
    expect(await screen.findByText('Story e1')).toBeTruthy();
    expect(screen.queryByText('Story a')).toBeNull();
    await fireEvent.press(screen.getByText('Current'));
    await waitFor(() => expect(open('category')).toHaveLength(0));
    expect(await screen.findByText('Story a')).toBeTruthy();
  });

  it('a PDF-only story in a category row opens its PDF', async () => {
    await openNews([], [], [cat('missions', 1), cat('events', 2)]);
    await fireEvent.press(await screen.findByText('Events'));
    await waitFor(() => expect(open('category')).toHaveLength(1));
    await act(async () => open('category')[0].data({ items: [story('r', { body: '', link: 'https://mobaptist.org/r.pdf', linkType: 'pdf', category: 'events' })], fromCache: false }));
    expect(screen.queryByText(/can't be opened/)).toBeNull();
    await fireEvent.press(await screen.findByText('Story r'));
    await waitFor(() => expect(mockOpenPdf).toHaveBeenCalledWith({ url: 'https://mobaptist.org/r.pdf' }));
  });

  it('says so when the category has no news', async () => {
    await openNews([story('a')]);
    await fireEvent.press(screen.getByText('Events'));
    await waitFor(() => expect(open('category')).toHaveLength(1));
    await act(async () => open('category')[0].data({ items: [], fromCache: false }));
    expect(await screen.findByText('No news in this category yet.')).toBeTruthy();
  });

  it('opens a link-only row directly', async () => {
    await openNews([story('a')]);
    await fireEvent.press(screen.getByText('Events'));
    await waitFor(() => expect(open('category')).toHaveLength(1));
    await act(async () => open('category')[0].data({ items: [story('l', { body: '', link: 'https://mobaptist.org/x', category: 'events' })], fromCache: false }));
    expect(screen.getByText('Opens in browser')).toBeTruthy();
    await fireEvent.press(await screen.findByText('Story l'));
    expect(openURL).toHaveBeenCalledWith('https://mobaptist.org/x');
  });
});

describe('News detail', () => {
  it('says the story is not available when it is not in the feed', async () => {
    await openNews([story('a')], [], undefined, '/news/gone');
    expect(await screen.findByText('This story is not available')).toBeTruthy();
    expect(screen.getByText('Back to News')).toBeTruthy();
  });

  it('shows a link button for a story with a body and a link', async () => {
    await openNews([story('a', { link: 'https://mobaptist.org/give', linkLabel: 'Give now' })], [], undefined, '/news/a');
    await fireEvent.press(await screen.findByText('Give now'));
    expect(openURL).toHaveBeenCalledWith('https://mobaptist.org/give');
  });
});
