import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { HuntHub } from '../passport/HuntHub';
import { HuntPage, type HuntPageProps } from '../passport/HuntPage';
import { applyHunts, emptyState, scan, startRun, type Booth, type Hunt, type PassportLocalState } from '../domain/passport';
import { sha256Hex } from '../domain/sha256';
import { light, ThemeProvider } from '../theme';

afterEach(() => {
  jest.restoreAllMocks();
});

const hunt = (id: string, extra: Partial<Hunt> = {}): Hunt => ({
  id, name: `Hunt ${id}`, description: 'Visit the booths.', instructions: 'Scan each code.', prizeDescription: 'A tote bag.',
  redemptionLocation: 'Registration desk', active: true, sharingMode: 'internal',
  disclaimerInternal: 'Shared with the MBC office only.', disclaimerBooths: 'Booths see your name, email and church.', ...extra,
});
const booth = (id: string, huntIds: string[]): Booth => ({ id, name: id, description: '', location: 'Hall A', codeHash: sha256Hex(`CODE-${id}`), huntIds });
const NOW = new Date('2026-10-26T15:00:00Z');
const attendee = { name: 'Pat Lee', email: 'pat@example.org', churchName: 'Grace Baptist', churchCity: 'Joplin' };
const listed = (...hs: Hunt[]): PassportLocalState => applyHunts(emptyState(), hs, false);
const running = (s: PassportLocalState, id: string, booths: Booth[]): PassportLocalState =>
  startRun(s, { huntId: id, uid: 'u1', attendee, booths, shareConsent: false, now: NOW });

const themed = (ui: React.ReactElement, fontScale = 1) => <ThemeProvider colors={light} fontScale={fontScale}>{ui}</ThemeProvider>;

describe('hunt hub', () => {
  const hub = async (state: PassportLocalState, onOpen = jest.fn<(id: string) => void>()) => {
    await render(themed(<HuntHub state={state} onOpen={onOpen} now={NOW} />));
    return onOpen;
  };

  it('says the hunt is coming soon when nothing is listed and nothing is saved, without the intro', async () => {
    await hub(emptyState());
    expect(screen.getByText('Scavenger Hunt Coming Soon')).toBeTruthy();
    expect(screen.getByText(/the first time you open this page, you'll need an internet connection/i)).toBeTruthy();
    expect(screen.queryByText('Join a hunt, win prizes')).toBeNull();
  });

  it('shows the intro and an Available section with Not started for a hunt not yet joined', async () => {
    const onOpen = await hub(listed(hunt('h1'), hunt('h2')));
    expect(screen.getByText('Join a hunt, win prizes')).toBeTruthy();
    expect(screen.getByText('Available')).toBeTruthy();
    expect(screen.queryByText('Your Hunts')).toBeNull();
    expect(screen.getAllByText('Not started')).toHaveLength(2);
    await fireEvent.press(screen.getByRole('button', { name: /Hunt h2/ }));
    expect(onOpen).toHaveBeenCalledWith('h2');
  });

  it('puts a hunt in progress under Your Hunts with its count, and a finished one under Completed', async () => {
    const booths = [booth('b1', ['h1', 'h2']), booth('b2', ['h1', 'h2'])];
    let s = running(running(listed(hunt('h1'), hunt('h2'), hunt('h3')), 'h1', booths), 'h2', booths);
    s = scan(s, 'h1', 'MBCB1:CODE-b1', NOW).state;
    s = scan(s, 'h2', 'MBCB1:CODE-b1', NOW).state;
    s = scan(s, 'h2', 'MBCB1:CODE-b2', NOW).state;
    await hub(s);
    expect(screen.getByText('Your Hunts')).toBeTruthy();
    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('2 / 2')).toBeTruthy();
    expect(screen.getByText('Available')).toBeTruthy(); // h3
  });

  it('labels a hunt whose window has not opened or has closed', async () => {
    await hub(listed(hunt('h1', { startDate: '2026-10-27' }), hunt('h2', { endDate: '2026-10-25' })));
    expect(screen.getByText('Upcoming')).toBeTruthy();
    expect(screen.getByText('Ended')).toBeTruthy();
  });

  it('shows Changes waiting to sync only while the outbox has items', async () => {
    const s = running(listed(hunt('h1')), 'h1', [booth('b1', ['h1'])]);
    await hub(s);
    expect(screen.getByText('Changes waiting to sync')).toBeTruthy();
    await screen.unmount();
    await hub({ ...s, outbox: [] });
    expect(screen.queryByText('Changes waiting to sync')).toBeNull();
  });

  it('keeps a saved run listed after the hunt is unpublished', async () => {
    const s = running(listed(hunt('h1')), 'h1', [booth('b1', ['h1'])]);
    await hub({ ...s, availableHunts: [] });
    expect(screen.getByText('Your Hunts')).toBeTruthy();
    expect(screen.queryByText('Scavenger Hunt Coming Soon')).toBeNull();
  });
});

describe('hunt page: details and sign-up', () => {
  const page = async (state: PassportLocalState, over: Partial<HuntPageProps> = {}, fontScale = 1) => {
    const props: HuntPageProps = {
      huntId: 'h1', state, loaded: true, now: NOW,
      startHunt: jest.fn<HuntPageProps['startHunt']>(async () => {}),
      churches: { status: 'error' }, onBackToHunts: jest.fn(), ...over,
    };
    await render(themed(<HuntPage {...props} />, fontScale));
    return props;
  };
  const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
  const typeChurch = async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Tap to provide church information' }));
    await type('Church name', 'grace baptist');
    await type('City', 'joplin');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
  };
  const start = () => screen.getByRole('button', { name: 'Start' });
  const startDisabled = () => start().props.accessibilityState.disabled;
  const fillAll = async () => {
    await typeChurch();
    await type('Full name', 'Pat Lee');
    await type('Email', 'pat@example.org');
  };

  it('shows the hunt details: description, how it works, prizes, tiers, redeem place', async () => {
    await page(listed(hunt('h1', { prizeTiers: [{ threshold: 1, name: 'Bronze', prize: 'Pen' }, { threshold: 5, name: 'Gold', prize: 'Mug' }] })));
    expect(screen.getByText('Hunt h1')).toBeTruthy();
    expect(screen.getByText('Visit the booths.')).toBeTruthy();
    expect(screen.getByText(/How it works:.*Scan each code\./)).toBeTruthy();
    expect(screen.getByText(/Prizes:.*A tote bag\./)).toBeTruthy();
    expect(screen.getByText('1 booth → Bronze: Pen')).toBeTruthy();
    expect(screen.getByText('5 booths → Gold: Mug')).toBeTruthy();
    expect(screen.getByText(/Redeem at:.*Registration desk/)).toBeTruthy();
  });

  it('says when scanning opens, or that the hunt has closed', async () => {
    await page(listed(hunt('h1', { startDate: '2026-10-27' })));
    expect(screen.getByText(/Scanning opens:.*Oct 27, 2026/)).toBeTruthy();
    await screen.unmount();
    await page(listed(hunt('h1', { endDate: '2026-10-25' })));
    expect(screen.getByText('This hunt has closed.')).toBeTruthy();
  });

  it('keeps Start off until church, name and a valid email are given', async () => {
    await page(listed(hunt('h1')));
    expect(startDisabled()).toBe(true);
    await typeChurch();
    await type('Full name', 'Pat Lee');
    expect(startDisabled()).toBe(true);
    await type('Email', 'pat@');
    expect(startDisabled()).toBe(true);
    await type('Email', 'pat@example.org');
    expect(startDisabled()).toBe(false);
  });

  it('shows the email message only after the field is left with a bad address', async () => {
    await page(listed(hunt('h1')));
    await type('Email', 'pat@');
    expect(screen.queryByText('Enter a valid email address')).toBeNull();
    await fireEvent(screen.getByLabelText('Email'), 'blur');
    expect(screen.getByText('Enter a valid email address')).toBeTruthy();
  });

  it('in an internal hunt shows its disclaimer and no consent box', async () => {
    await page(listed(hunt('h1')));
    expect(screen.getByText('Shared with the MBC office only.')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('in a booths hunt requires the consent box, with its disclaimer', async () => {
    await page(listed(hunt('h1', { sharingMode: 'booths' })));
    expect(screen.getByText('Booths see your name, email and church.')).toBeTruthy();
    expect(screen.getByText('Required to join this hunt.')).toBeTruthy();
    await fillAll();
    expect(startDisabled()).toBe(true);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'I agree to share my name, email and church with the booths I visit' }));
    expect(startDisabled()).toBe(false);
  });

  it('starts the hunt with the trimmed details, the church as typed in the picker, and the consent', async () => {
    const p = await page(listed(hunt('h1', { sharingMode: 'booths' })));
    await fillAll();
    await fireEvent.press(screen.getByRole('checkbox'));
    await fireEvent.press(start());
    expect(p.startHunt).toHaveBeenCalledWith(
      'h1', { name: 'Pat Lee', email: 'pat@example.org', churchName: 'Grace Baptist', churchCity: 'Joplin', churchOrgId: null }, true,
    );
  });

  it('pre-fills the details from an earlier hunt, so a second hunt is one tap', async () => {
    const s = running(listed(hunt('h1'), hunt('h2')), 'h1', [booth('b1', ['h1'])]);
    await page(s, { huntId: 'h2' });
    expect(screen.getByLabelText('Full name').props.value).toBe('Pat Lee');
    expect(screen.getByLabelText('Email').props.value).toBe('pat@example.org');
    expect(screen.getByText('Grace Baptist')).toBeTruthy();
    expect(startDisabled()).toBe(false);
  });

  it.each([
    [{ code: 'unavailable' }, "We couldn't reach the server. Check your connection and try again."],
    [new Error('boom'), 'Something went wrong. Please try again.'],
    [{ code: 'hunt-unavailable' }, 'This hunt is no longer available.'],
  ])('shows the start error for %j and lets the attendee try again', async (err, message) => {
    const startHunt = jest.fn<HuntPageProps['startHunt']>().mockRejectedValueOnce(err).mockResolvedValue();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await page(listed(hunt('h1')), { startHunt });
    await fillAll();
    await fireEvent.press(start());
    expect(await screen.findByText(message)).toBeTruthy();
    if ((err as { code?: string }).code !== 'hunt-unavailable') {
      await fireEvent.press(start());
      expect(startHunt).toHaveBeenCalledTimes(2);
      expect(screen.queryByText(message)).toBeNull();
    } else {
      expect(screen.getByRole('button', { name: 'Back to hunts' })).toBeTruthy();
    }
  });

  it('shows the not-found state when the hunt is not listed, and the not-loaded state when no hunt ever arrived', async () => {
    const onBackToHunts = jest.fn();
    await page(listed(hunt('other')), { onBackToHunts });
    expect(screen.getByText('Hunt Not Available')).toBeTruthy();
    expect(screen.getByText('This hunt is no longer available.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to hunts' }));
    expect(onBackToHunts).toHaveBeenCalled();
    await screen.unmount();
    await page(emptyState());
    expect(screen.getByText('Hunt Not Loaded')).toBeTruthy();
    expect(screen.getByText(/haven't loaded the hunt list yet/)).toBeTruthy();
  });

  it('shows a loading state until the saved record is read', async () => {
    await page(emptyState(), { loaded: false });
    expect(screen.getByText('Loading…')).toBeTruthy();
    expect(screen.queryByText('Hunt Not Loaded')).toBeNull();
  });

  it('opens the privacy policy', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await page(listed(hunt('h1')));
    await fireEvent.press(screen.getByRole('button', { name: 'Privacy policy' }));
    expect(open).toHaveBeenCalledWith('https://mobaptist.org/app-privacy-policy/');
  });

  it('for a hunt already started shows its details and progress, not the form (the in-progress page is ticket 04)', async () => {
    const s = running(listed(hunt('h1')), 'h1', [booth('b1', ['h1']), booth('b2', ['h1'])]);
    await page(s);
    expect(screen.getByText('Hunt h1')).toBeTruthy();
    expect(screen.getByText('0 / 2')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });

  it('lays out at 200% text without losing the Start button', async () => {
    await page(listed(hunt('h1')), {}, 2);
    expect(start()).toBeTruthy();
  });
});
