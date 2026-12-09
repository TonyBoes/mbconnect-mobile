import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import EventsScreen from '../app/events';
import ScheduleScreen from '../app/schedule';
import SpeakersScreen from '../app/speakers';
import SponsorsScreen from '../app/sponsors';

let openURL: ReturnType<typeof jest.spyOn>;
beforeEach(() => {
  openURL = jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(undefined as never);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const open = (name: string, Comp: () => React.JSX.Element) => renderRouter({ [name]: Comp, index: () => <></> }, { initialUrl: `/${name}` });

describe('Schedule screen', () => {
  it('opens on the Annual Meeting program with the provisional notice, and has a Pastors\' Conference segment', async () => {
    await open('schedule', ScheduleScreen);
    expect(await screen.findByText('Monday Afternoon')).toBeTruthy();
    expect(screen.getByText(/Provisional Program, dated October 21, 2026/)).toBeTruthy();
    await fireEvent.press(screen.getByText("Pastors' Conf."));
    expect(await screen.findByText('Monday Morning')).toBeTruthy();
    expect(screen.queryByText(/Provisional Program/)).toBeNull();
  });

  it('searches every row, from both programs', async () => {
    await open('schedule', ScheduleScreen);
    await fireEvent.press(await screen.findByText('Search'));
    await fireEvent.changeText(screen.getByLabelText('Search the schedule'), 'first arnold');
    expect(await screen.findAllByText("Pastors' Conference")).not.toHaveLength(0);
    await fireEvent.changeText(screen.getByLabelText('Search the schedule'), 'zzzz');
    expect(await screen.findByText('No matches')).toBeTruthy();
  });
});

describe('Events screen', () => {
  it('shows Attendees with the invitation and registration chips and opens links with Linking', async () => {
    jest.useFakeTimers({ now: new Date('2026-10-25T10:00') });
    await open('events', EventsScreen);
    expect(await screen.findByText("Christian Life Commission Pastor's Dinner")).toBeTruthy();
    expect(screen.getAllByText('Registration Required').length).toBeGreaterThan(0);
    expect(screen.getAllByText('By Invitation Only').length).toBeGreaterThan(0);
    // One Great Day started 2026-10-24: already past.
    expect(screen.queryByText('One Great Day of Evangelism')).toBeNull();
    await fireEvent.press(screen.getAllByText('Register / More Info')[0]);
    expect(openURL).toHaveBeenCalledWith('https://mbcclc.org/dinner');
  });

  it('moves an event to Past 30 minutes after it starts, without any tap', async () => {
    jest.useFakeTimers({ now: new Date('2026-10-25T18:29') });
    await open('events', EventsScreen);
    expect(await screen.findByText("Christian Life Commission Pastor's Dinner")).toBeTruthy();
    await act(async () => void jest.advanceTimersByTime(60_000 * 61));
    expect(screen.queryByText("Christian Life Commission Pastor's Dinner")).toBeNull();
    await fireEvent.press(screen.getByText('Past'));
    expect(await screen.findByText("Christian Life Commission Pastor's Dinner")).toBeTruthy();
  });

  it('lists committees under their own segment with an explanatory note', async () => {
    jest.useFakeTimers({ now: new Date('2026-10-25T10:00') });
    await open('events', EventsScreen);
    await fireEvent.press(await screen.findByText('Committees'));
    expect(await screen.findByText(/working meetings of convention committees/)).toBeTruthy();
  });
});

describe('Speakers screen', () => {
  it('shows each speaker with the bio rendered from HTML (no raw tags)', async () => {
    await open('speakers', SpeakersScreen);
    expect(await screen.findByText('Robert Smith, Jr.')).toBeTruthy();
    expect(screen.queryByText(/<br/)).toBeNull();
    expect(screen.queryByText(/<em>/)).toBeNull();
  });
});

describe('Sponsors screen', () => {
  it('lists Platinum first and opens a sponsor link when tapped', async () => {
    await open('sponsors', SponsorsScreen);
    const first = await screen.findByLabelText(/^Bethlehem Christian Academy, Platinum level sponsor/);
    await fireEvent.press(first);
    expect(openURL).toHaveBeenCalledWith('https://bcaministries.com/');
    expect(screen.getAllByText('Platinum Level Sponsor').length).toBeGreaterThan(0);
  });

  it("shows each sponsor's logo before its description, as a full-width contained image", async () => {
    await open('sponsors', SponsorsScreen);
    const logo = await screen.findByLabelText('Bethlehem Christian Academy', { exact: true });
    expect(logo.props.resizeMode).toBe('contain');
    expect(logo.props.style.width).toBe('100%');
    expect(logo.parent!.props.style.width).toBe('100%'); // the backing spans the card, not a thumbnail square
    const text = JSON.stringify(screen.toJSON());
    expect(text.indexOf('"accessibilityLabel":"Bethlehem Christian Academy"')).toBeGreaterThan(-1);
    expect(text.indexOf('"accessibilityLabel":"Bethlehem Christian Academy"')).toBeLessThan(text.indexOf('Bethlehem Christian Academy shares the hope'));
  });
});

