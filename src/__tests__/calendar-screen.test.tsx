import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, waitFor, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import RootLayout from '../app/_layout';
import TabsLayout from '../app/(tabs)/_layout';
import CalendarLayout from '../app/calendar/_layout';
import CalendarDetailScreen from '../app/calendar/[id]';
import CalendarScreen from '../app/calendar/index';
import type { CalendarSource } from '../data/calendarController';
import type { CalendarEvent } from '../domain/calendar';

jest.mock('../data/kvStore', () => ({ kvStore: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
jest.mock('../data/cache', () => ({ contentCache: { get: async () => null, set: async () => {}, remove: async () => {} } }));
jest.mock('../data/flagsSource', () => ({ firestoreFlagsSource: { subscribe: () => () => {} } }));
jest.mock('../data/alertsSource', () => ({ firestoreAlertsSource: { subscribe: () => () => {} } }));
jest.mock('../data/newsSource', () => ({ firestoreNewsSource: { listen: () => () => {}, listenCategories: () => () => {} } }));
jest.mock('../data/menuButtonsSource', () => ({ firestoreMenuButtonsSource: { fetch: async () => [] } }));

const mockFetch = jest.fn<CalendarSource['fetch']>();
jest.mock('../data/calendarSource', () => ({ firestoreCalendarSource: { fetch: () => mockFetch() } }));

let mockSeason = false;
jest.mock('../domain/appMode', () => ({ ...(jest.requireActual('../domain/appMode') as object), isMeetingSeason: () => mockSeason }));

const NOW = Date.now();
const DAY = 86_400_000;
const ev = (id: string, days: number, extra: Partial<CalendarEvent> = {}): CalendarEvent => ({ id, title: `Event ${id}`, summary: `Summary ${id}`, start: NOW + days * DAY, end: NOW + days * DAY + 3_600_000, ...extra });

const routes = { _layout: RootLayout, '(tabs)/_layout': TabsLayout, '(tabs)/index': () => null, '(tabs)/alerts': () => null, '(tabs)/menu': () => null, '(tabs)/dev': () => null, 'calendar/_layout': CalendarLayout, 'calendar/index': CalendarScreen, 'calendar/[id]': CalendarDetailScreen, news: () => null, media: () => null, baptisms: () => null, meeting: () => null };

let openURL: ReturnType<typeof jest.spyOn>;
beforeEach(() => {
  mockSeason = false;
  mockFetch.mockReset();
  openURL = jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(undefined as never);
});
afterEach(() => {
  jest.restoreAllMocks();
});

const openCalendar = async (events: CalendarEvent[], url = '/calendar') => {
  mockFetch.mockResolvedValue(events);
  await renderRouter(routes, { initialUrl: url });
};

describe('Calendar list', () => {
  it('renders only a window of 500 upcoming events, still grouped under month headers', async () => {
    await openCalendar(Array.from({ length: 500 }, (_, i) => ev(`e${i}`, 1 + i)));
    await screen.findByText('Event e0');
    const rows = screen.getAllByTestId('list-row').length;
    expect(rows).toBeGreaterThan(0);
    expect(rows).toBeLessThan(60);
    expect(screen.getAllByRole('header').length).toBeGreaterThan(0);
  });

  it('shows later events when the list is scrolled down', async () => {
    await openCalendar(Array.from({ length: 500 }, (_, i) => ev(`e${i}`, 1 + i)));
    await screen.findByText('Event e0');
    expect(screen.queryByText('Event e499')).toBeNull();
    const list = screen.getByTestId('screen-list');
    const layout = { width: 390, height: 800 };
    await fireEvent(list, 'layout', { nativeEvent: { layout } });
    await fireEvent(list, 'contentSizeChange', 390, 60000);
    await fireEvent.scroll(list, { nativeEvent: { contentOffset: { x: 0, y: 59200 }, contentSize: { width: 390, height: 60000 }, layoutMeasurement: layout } });
    expect(await screen.findByText('Event e499')).toBeTruthy();
    expect(screen.getAllByTestId('list-row').length).toBeLessThan(60); // still a window, not all 500
  });

  it('splits Upcoming and Past, with Past most recent first', async () => {
    await openCalendar([ev('old', -40), ev('recent', -10), ev('soon', 5)]);
    expect(await screen.findByText('Event soon')).toBeTruthy();
    expect(screen.queryByText('Event recent')).toBeNull();
    expect(within(screen.getByRole('tab', { selected: true })).getByText('Upcoming')).toBeTruthy();
    await fireEvent.press(screen.getByText('Past'));
    const titles = (await screen.findAllByText(/^Event /)).map((t) => t.props.children);
    expect(titles).toEqual(['Event recent', 'Event old']);
  });

  it('keeps an all-day event upcoming through its last day, but a timed one with the same end is past', async () => {
    const sixHoursAgo = NOW - 6 * 3_600_000;
    await openCalendar([ev('retreat', 0, { allDay: true, start: sixHoursAgo - DAY, end: sixHoursAgo }), ev('timed', 0, { start: sixHoursAgo - DAY, end: sixHoursAgo })]);
    expect(await screen.findByText('Event retreat')).toBeTruthy();
    expect(screen.queryByText('Event timed')).toBeNull();
  });

  it('shows month headers', async () => {
    await openCalendar([ev('a', 3), ev('b', 70)]);
    expect((await screen.findAllByRole('header')).length).toBeGreaterThan(2);
  });

  it('offers category chips only with two or more categories, and filters', async () => {
    await openCalendar([ev('a', 3, { category: 'Training' }), ev('b', 4, { category: 'Camp' })]);
    expect(await screen.findByText('Event a')).toBeTruthy();
    await fireEvent.press(screen.getByText('Camp'));
    expect(screen.queryByText('Event a')).toBeNull();
    expect(screen.getByText('Event b')).toBeTruthy();
    await fireEvent.press(screen.getByText('All'));
    expect(screen.getByText('Event a')).toBeTruthy();
  });

  it('has no chips with a single category', async () => {
    await openCalendar([ev('a', 3, { category: 'Training' }), ev('b', 4, { category: 'Training' })]);
    expect(await screen.findByText('Event a')).toBeTruthy();
    expect(screen.queryByText('All')).toBeNull();
  });

  it('says so when there are no upcoming events', async () => {
    await openCalendar([]);
    expect(await screen.findByText('No upcoming events')).toBeTruthy();
  });

  it('says it cannot load when the first fetch fails', async () => {
    mockFetch.mockRejectedValue(new Error('offline'));
    await renderRouter(routes, { initialUrl: '/calendar' });
    expect(await screen.findByText(/Can't load events/)).toBeTruthy();
    expect(screen.queryByText('No upcoming events')).toBeNull();
  });
});

describe('Calendar detail', () => {
  const full = ev('full', 5, { category: 'Training', location: 'MBC Building', address: '400 E High St', details: '### Agenda\n\nBring a **notebook**.', registrationUrl: 'https://mobaptist.org/register', url: 'https://mobaptist.org/more' });

  it('shows the details in the body format and opens Register and More info', async () => {
    await openCalendar([full], '/calendar/full');
    expect(await screen.findByText('Agenda')).toBeTruthy();
    expect(screen.getByText('MBC Building')).toBeTruthy();
    await fireEvent.press(screen.getByText('Register'));
    expect(openURL).toHaveBeenCalledWith('https://mobaptist.org/register');
    await fireEvent.press(screen.getByText('More info'));
    expect(openURL).toHaveBeenCalledWith('https://mobaptist.org/more');
  });

  it('shows no button for a link that is not https', async () => {
    await openCalendar([ev('x', 5, { registrationUrl: 'http://example.org', url: '/events' })], '/calendar/x');
    expect(await screen.findByText('Event x')).toBeTruthy();
    expect(screen.queryByText('Register')).toBeNull();
    expect(screen.queryByText('More info')).toBeNull();
  });

  it('shows the Annual Meeting button for that category in October and November only', async () => {
    await openCalendar([ev('am', 200, { category: 'Annual Meeting' })], '/calendar/am');
    expect(await screen.findByText('Event am')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Annual Meeting' })).toBeNull();
  });

  it('in season the Annual Meeting button goes to /meeting, and other categories get none', async () => {
    mockSeason = true;
    await openCalendar([ev('am', 200, { category: 'Annual Meeting' })], '/calendar/am');
    await fireEvent.press(await screen.findByRole('button', { name: 'Annual Meeting' }));
    await waitFor(() => expect(screen).toHavePathname('/meeting'));
  });

  it('in season a non-meeting event still has no Annual Meeting button', async () => {
    mockSeason = true;
    await openCalendar([ev('t', 5, { category: 'Training' })], '/calendar/t');
    expect(await screen.findByText('Event t')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Annual Meeting' })).toBeNull();
  });

  it('shows a not-found state with a way back', async () => {
    await openCalendar([ev('a', 3)], '/calendar/nope');
    expect(await screen.findByText('This event is not available')).toBeTruthy();
    await fireEvent.press(screen.getByText('Back to Calendar'));
    expect(await screen.findByText('Event a')).toBeTruthy();
  });
});
