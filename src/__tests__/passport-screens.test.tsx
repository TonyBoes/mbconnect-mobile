import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { HuntHub } from '../passport/HuntHub';
import { HuntPage, type HuntPageProps } from '../passport/HuntPage';
import { BoothPage } from '../passport/BoothPage';
import { applyHunts, claimTier, emptyState, scan, startRun, updateAttendee, type Booth, type Hunt, type PassportLocalState } from '../domain/passport';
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
      churches: { status: 'error' }, onBackToHunts: jest.fn(), onOpenBooth: jest.fn(), onScan: jest.fn(), onShowCode: jest.fn(), onClaim: jest.fn<() => Promise<void>>(),
      saveAttendee: jest.fn<HuntPageProps['saveAttendee']>(async () => {}), ...over,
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

  it('lays out at 200% text without losing the Start button', async () => {
    await page(listed(hunt('h1')), {}, 2);
    expect(start()).toBeTruthy();
  });
});

describe('hunt page: run in progress', () => {
  const tiers = [{ threshold: 1, name: 'Bronze', prize: 'Pen' }, { threshold: 3, name: 'Gold', prize: 'Mug' }];
  const booths = [booth('b1', ['h1']), booth('b2', ['h1']), booth('b3', ['h1'])];
  const visit = (s: PassportLocalState, ...ids: string[]) => ids.reduce((acc, id) => scan(acc, 'h1', `MBCB1:CODE-${id}`, NOW).state, s);
  const base = (extra: Partial<Hunt> = {}) => running(listed(hunt('h1', extra)), 'h1', booths);
  const page = async (state: PassportLocalState, over: Partial<HuntPageProps> = {}, fontScale = 1) => {
    const props: HuntPageProps = {
      huntId: 'h1', state, loaded: true, now: NOW,
      startHunt: jest.fn<HuntPageProps['startHunt']>(async () => {}),
      churches: { status: 'error' }, onBackToHunts: jest.fn(), onOpenBooth: jest.fn(), onScan: jest.fn(), onShowCode: jest.fn(), onClaim: jest.fn<() => Promise<void>>(),
      saveAttendee: jest.fn<HuntPageProps['saveAttendee']>(async () => {}), ...over,
    };
    await render(themed(<HuntPage {...props} />, fontScale));
    return props;
  };

  it('lists every booth under Still to Visit, with the count, and opens one', async () => {
    const p = await page(base());
    expect(screen.getByText('Still to Visit (3/3)')).toBeTruthy();
    expect(screen.queryByText(/^Visited \(/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /b2/ }));
    expect(p.onOpenBooth).toHaveBeenCalledWith('b2');
  });

  it('moves a scanned booth to Visited and says so on its card', async () => {
    await page(visit(base(), 'b1'));
    expect(screen.getByText('Still to Visit (2/3)')).toBeTruthy();
    expect(screen.getByText('Visited (1)')).toBeTruthy();
    expect(screen.getByRole('button', { name: /b1.*visited/i })).toBeTruthy();
  });

  it('shows no milestone card in a hunt without tiers, or before the first tier', async () => {
    await page(visit(base(), 'b1'));
    expect(screen.queryByText(/You've reached/)).toBeNull();
    await screen.unmount();
    await page(base({ prizeTiers: tiers }));
    expect(screen.queryByText(/You've reached/)).toBeNull();
  });

  it('shows the tier reached and how many booths to the next, singular and plural', async () => {
    await page(visit(base({ prizeTiers: tiers }), 'b1'));
    expect(screen.getByText("You've reached Bronze!")).toBeTruthy();
    expect(screen.getByText('2 more booths to reach Gold.')).toBeTruthy();
    await screen.unmount();
    await page(visit(base({ prizeTiers: tiers }), 'b1', 'b2'));
    expect(screen.getByText('1 more booth to reach Gold.')).toBeTruthy();
  });

  it('shows the completion banner with a button to the code when every booth is visited, and no Scan button', async () => {
    const p = await page(visit(base(), 'b1', 'b2', 'b3'));
    expect(screen.getByText("You've visited every booth!")).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Scan' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Show my completion code' }));
    expect(p.onShowCode).toHaveBeenCalled();
    expect(screen.queryByText(/^Still to Visit/)).toBeNull();
  });

  it('shows Scan while scanning is open and the hunt is not complete, and hides it outside the window', async () => {
    const p = await page(base());
    await fireEvent.press(screen.getByRole('button', { name: 'Scan' }));
    expect(p.onScan).toHaveBeenCalled();
    await screen.unmount();
    await page(base({ endDate: '2026-10-25' }));
    expect(screen.queryByRole('button', { name: 'Scan' })).toBeNull();
    await screen.unmount();
    await page(base({ startDate: '2026-10-27' }));
    expect(screen.queryByRole('button', { name: 'Scan' })).toBeNull();
  });

  it('shows Changes waiting to sync only while the outbox has items', async () => {
    const s = base();
    await page(s);
    expect(screen.getByText('Changes waiting to sync')).toBeTruthy();
    await screen.unmount();
    await page({ ...s, outbox: [] });
    expect(screen.queryByText('Changes waiting to sync')).toBeNull();
  });

  it('keeps the hunt description in a collapsed About this hunt card that opens on tap', async () => {
    await page(base());
    expect(screen.queryByText('Visit the booths.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'About this hunt' }));
    expect(screen.getByText('Visit the booths.')).toBeTruthy();
    expect(screen.getByText(/Redeem at:.*Registration desk/)).toBeTruthy();
  });

  it('shows the details the attendee gave, the hunt disclaimer and the privacy link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await page(base());
    expect(screen.getByText('Your information')).toBeTruthy();
    for (const t of ['Pat Lee', 'pat@example.org', 'Grace Baptist', 'Joplin']) expect(screen.getByText(t)).toBeTruthy();
    expect(screen.getByText('Shared with the MBC office only.')).toBeTruthy();
    expect(screen.queryByText(/You agreed to share/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Privacy policy' }));
    expect(open).toHaveBeenCalledWith('https://mobaptist.org/app-privacy-policy/');
  });

  it('in a booths hunt shows the booths disclaimer and, with consent, the consent line', async () => {
    const s = startRun(listed(hunt('h1', { sharingMode: 'booths' })), { huntId: 'h1', uid: 'u1', attendee, booths, shareConsent: true, now: NOW });
    await page(s);
    expect(screen.getByText('Booths see your name, email and church.')).toBeTruthy();
    expect(screen.getByText('You agreed to share your name, email and church with the booths you visit.')).toBeTruthy();
  });

  it('edits the details: Save stays off until name, email and church are valid, then saves the trimmed values', async () => {
    const p = await page(base());
    await fireEvent.press(screen.getByRole('button', { name: 'Edit your information' }));
    expect(screen.getByText('All fields are required.')).toBeTruthy();
    const save = () => screen.getByRole('button', { name: 'Save' });
    expect(save().props.accessibilityState.disabled).toBe(false);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'pat@');
    expect(save().props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByLabelText('Email'), ' sam@example.org ');
    await fireEvent.changeText(screen.getByLabelText('Full name'), ' Sam Roe ');
    await fireEvent.press(save());
    expect(p.saveAttendee).toHaveBeenCalledWith({ name: 'Sam Roe', email: 'sam@example.org', churchName: 'Grace Baptist', churchCity: 'Joplin', churchOrgId: null });
    expect(await screen.findByRole('button', { name: 'Edit your information' })).toBeTruthy();
  });

  it('Cancel leaves the details as they were', async () => {
    const p = await page(base());
    await fireEvent.press(screen.getByRole('button', { name: 'Edit your information' }));
    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Someone Else');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Pat Lee')).toBeTruthy();
    expect(p.saveAttendee).not.toHaveBeenCalled();
  });

  it('keeps the form open and shows the lost-track message when saving fails, then clears it on Cancel', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const saveAttendee = jest.fn<HuntPageProps['saveAttendee']>().mockRejectedValue(new Error('Not signed in.'));
    await page(base(), { saveAttendee });
    await fireEvent.press(screen.getByRole('button', { name: 'Edit your information' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/Your details weren't saved because the app lost track of your hunt\. Close and reopen the app, then try again\./)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Edit your information' }));
    expect(screen.queryByText(/lost track/)).toBeNull();
  });

  it('shows the saved attendee after updateAttendee changes the state', async () => {
    const s = updateAttendee(base(), { ...attendee, name: 'Sam Roe' });
    await page(s);
    expect(screen.getByText('Sam Roe')).toBeTruthy();
  });

  describe('claiming a reached tier', () => {
    const claimable = () => visit(base({ prizeTiers: tiers }), 'b1');
    it('offers the claim only when a tier is reached and the hunt is not finished', async () => {
      await page(base({ prizeTiers: tiers }));
      expect(screen.queryByRole('button', { name: /Claim my/ })).toBeNull();
    });
    it('offers no claim without tiers', async () => {
      await page(visit(base(), 'b1'));
      expect(screen.queryByRole('button', { name: /Claim my/ })).toBeNull();
    });
    it('offers no claim once finished', async () => {
      await page(claimTier(claimable(), 'h1', NOW));
      expect(screen.queryByRole('button', { name: /Claim my/ })).toBeNull();
    });
    it('asks first, with the next tier line, and Keep going changes nothing', async () => {
      const p = await page(claimable());
      await fireEvent.press(screen.getByRole('button', { name: 'Claim my Bronze prize' }));
      expect(screen.getByText('Claim the Bronze prize?')).toBeTruthy();
      expect(screen.getByText("Your hunt ends here. Booths you visit later won't count. 2 more booths would reach Gold.")).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Keep going' }));
      expect(p.onClaim).not.toHaveBeenCalled();
      expect(screen.queryByText('Claim the Bronze prize?')).toBeNull();
    });
    it('Claim prize calls onClaim', async () => {
      const p = await page(claimable());
      await fireEvent.press(screen.getByRole('button', { name: 'Claim my Bronze prize' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Claim prize' }));
      expect(p.onClaim).toHaveBeenCalledTimes(1);
    });
    it('a failing claim shows the error banner and keeps the claim button', async () => {
      const p = await page(claimable());
      jest.mocked(p.onClaim).mockImplementation(() => Promise.reject(new Error('disk full')));
      await fireEvent.press(screen.getByRole('button', { name: 'Claim my Bronze prize' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Claim prize' }));
      expect(await screen.findByText("Couldn't claim your prize. Try again.")).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Claim my Bronze prize' })).toBeTruthy();
    });
    it('says "1 more booth" in the singular', async () => {
      await page(visit(base({ prizeTiers: tiers }), 'b1', 'b2'));
      await fireEvent.press(screen.getByRole('button', { name: 'Claim my Bronze prize' }));
      expect(screen.getByText("Your hunt ends here. Booths you visit later won't count. 1 more booth would reach Gold.")).toBeTruthy();
    });
  });

  it('lays out at 200% text with the grids and Scan reachable', async () => {
    await page(base(), {}, 2);
    expect(screen.getByRole('button', { name: 'Scan' })).toBeTruthy();
    expect(screen.getByText('Still to Visit (3/3)')).toBeTruthy();
  });
});

describe('booth page', () => {
  const booths = [{ ...booth('b1', ['h1']), name: 'Disaster Relief', location: 'Hall A', description: 'We help after storms.' }];
  const run = (open = true) => running(listed(hunt('h1', open ? {} : { endDate: '2026-10-25' })), 'h1', booths);
  const page = async (state: PassportLocalState, boothId = 'b1', loaded = true) => {
    const props = { huntId: 'h1', boothId, state, loaded, now: NOW, onScan: jest.fn(), onBackToHunt: jest.fn(), onNotFound: jest.fn() };
    await render(themed(<BoothPage {...props} />));
    return props;
  };

  it('shows the booth, not visited yet, with Scan this booth while scanning is open', async () => {
    const p = await page(run());
    expect(screen.getByText('Disaster Relief')).toBeTruthy();
    expect(screen.getByText('Hall A')).toBeTruthy();
    expect(screen.getByText('We help after storms.')).toBeTruthy();
    expect(screen.getByText('Not visited yet')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Scan this booth' }));
    expect(p.onScan).toHaveBeenCalled();
  });

  it("says scanning isn't open instead of the button outside the window", async () => {
    await page(run(false));
    expect(screen.getByText("Scanning isn't open right now.")).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Scan this booth' })).toBeNull();
  });

  it('shows no Scan button on a finished hunt', async () => {
    const s = run();
    await page({ ...s, hunts: { ...s.hunts, h1: { ...s.hunts.h1, completedAt: NOW.toISOString() } } });
    expect(screen.queryByRole('button', { name: 'Scan this booth' })).toBeNull();
  });

  it('says the hunt has ended, where Scan was, for an unvisited booth of a finished hunt', async () => {
    const s = run();
    await page({ ...s, hunts: { ...s.hunts, h1: { ...s.hunts.h1, completedAt: NOW.toISOString() } } });
    expect(screen.getByText('Your hunt has ended.')).toBeTruthy();
  });

  it('shows a Visited chip with the date and time in Central time', async () => {
    await page(scan(run(), 'h1', 'MBCB1:CODE-b1', NOW).state);
    expect(screen.getByText('Visited')).toBeTruthy();
    expect(screen.getByText('Oct 26, 2026, 10:00 AM')).toBeTruthy();
    expect(screen.queryByText('Not visited yet')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Scan this booth' })).toBeNull();
  });

  it('shows Booth Not Found and goes back to the hunt by itself', async () => {
    const p = await page(run(), 'nope');
    expect(screen.getByText('Booth Not Found')).toBeTruthy();
    expect(screen.getByText("This booth isn't saved on your device, so we can't show it.")).toBeTruthy();
    expect(p.onNotFound).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to hunt' }));
    expect(p.onBackToHunt).toHaveBeenCalled();
  });

  it('shows neither the booth nor the redirect until the saved record is read', async () => {
    const p = await page(emptyState(), 'b1', false);
    expect(screen.queryByText('Booth Not Found')).toBeNull();
    expect(p.onNotFound).not.toHaveBeenCalled();
  });
});
