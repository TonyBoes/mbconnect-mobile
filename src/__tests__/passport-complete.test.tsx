import { AccessibilityInfo } from 'react-native';
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { applyHunts, emptyState, scan, startRun, type Booth, type Hunt, type PassportLocalState } from '../domain/passport';
import { sha256Hex } from '../domain/sha256';
import { CompletionPage, type CompletionPageProps } from '../passport/CompletionPage';
import { light, ThemeProvider } from '../theme';

const hunt = (extra: Partial<Hunt> = {}): Hunt => ({
  id: 'h1', name: 'Booth Hunt', description: '', instructions: '', prizeDescription: 'A tote bag', redemptionLocation: 'the Welcome Desk',
  active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '', ...extra,
});
const booth = (id: string): Booth => ({ id, name: `Booth ${id}`, description: '', location: 'Hall A', codeHash: sha256Hex(id), huntIds: ['h1'] });
const NOW = new Date('2026-10-26T15:00:00Z');
const attendee = { name: 'Pat Lee', email: 'pat@example.org', churchName: 'Grace Baptist', churchCity: 'Joplin' };

/** A run for uid u1 on hunt h1 with booths b1 and b2, visited as far as `visits` says. */
const run = (h: Hunt, visits: string[]): PassportLocalState => {
  let s = applyHunts(emptyState(), [h], false);
  s = startRun(s, { huntId: 'h1', uid: 'u1', attendee, booths: [booth('b1'), booth('b2')], shareConsent: false, now: NOW });
  for (const id of visits) s = scan(s, 'h1', `MBCB1:${id}`, NOW).state;
  return s;
};

const setup = async (state: PassportLocalState, over: Partial<CompletionPageProps> = {}) => {
  const props = { huntId: 'h1', state, loaded: true, onRedirect: jest.fn(), onBackToHunt: jest.fn(), onBackToHunts: jest.fn(), ...over };
  await render(<ThemeProvider colors={light}><CompletionPage {...props} /></ThemeProvider>);
  return props;
};

describe('completion page', () => {
  it('shows the congratulation, name, prize, code, desk and staff note', async () => {
    const p = await setup(run(hunt(), ['b1', 'b2']));
    expect(screen.getByText("You've completed the hunt!")).toBeTruthy();
    expect(screen.getByText('Booth Hunt')).toBeTruthy();
    expect(screen.getByText('Pat Lee')).toBeTruthy();
    expect(screen.getByText('A tote bag')).toBeTruthy();
    // sha256("h1_u1") begins df5faf
    expect(screen.getByText('Code: DF5FAF')).toBeTruthy();
    expect(screen.getByText('Take this screen to: the Welcome Desk')).toBeTruthy();
    expect(screen.getByText('Staff may check the code above.')).toBeTruthy();
    expect(p.onRedirect).not.toHaveBeenCalled();
  });

  it('shows the tier name and prize instead of the hunt prize when a tier is reached', async () => {
    const tiers = [{ threshold: 1, name: 'Bronze', prize: 'A pen' }, { threshold: 2, name: 'Silver', prize: 'A mug' }];
    await setup(run(hunt({ prizeTiers: tiers }), ['b1', 'b2']));
    expect(screen.getByText('Silver')).toBeTruthy();
    expect(screen.getByText('A mug')).toBeTruthy();
    expect(screen.queryByText('A tote bag')).toBeNull();
  });

  it('shows the tier latched at completion, even when more booths are visited than that tier needed', async () => {
    const tiers = [{ threshold: 1, name: 'Bronze', prize: 'A pen' }, { threshold: 2, name: 'Silver', prize: 'A mug' }];
    const done = run(hunt({ prizeTiers: tiers }), ['b1', 'b2']);
    await setup({ ...done, hunts: { h1: { ...done.hunts.h1, tier: 'Bronze' } } });
    expect(screen.getByText('Bronze')).toBeTruthy();
    expect(screen.getByText('A pen')).toBeTruthy();
    expect(screen.queryByText('A mug')).toBeNull();
  });

  it('shows the hunt prize when no tier was latched', async () => {
    const tiers = [{ threshold: 1, name: 'Bronze', prize: 'A pen' }];
    const done = run(hunt({ prizeTiers: tiers }), ['b1', 'b2']);
    await setup({ ...done, hunts: { h1: { ...done.hunts.h1, tier: null } } });
    expect(screen.getByText('A tote bag')).toBeTruthy();
    expect(screen.queryByText('A pen')).toBeNull();
  });

  it('redirects to the hunt when the run is not complete', async () => {
    const p = await setup(run(hunt(), ['b1']));
    expect(p.onRedirect).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("You've completed the hunt!")).toBeNull();
  });

  it('shows the not-found state, with a way back, when there is no run', async () => {
    const p = await setup(applyHunts(emptyState(), [hunt()], false));
    expect(screen.getByText('Completion Not Found')).toBeTruthy();
    expect(screen.getByText("We can't find a finished run for this hunt on your device.")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to hunt' }));
    expect(p.onBackToHunt).toHaveBeenCalled();
  });

  it('shows nothing and does not redirect before the saved record is read', async () => {
    const p = await setup(emptyState(), { loaded: false });
    expect(p.onRedirect).not.toHaveBeenCalled();
    expect(screen.queryByText('Completion Not Found')).toBeNull();
  });

  describe('prize collected', () => {
    const done = () => run(hunt(), ['b1', 'b2']);
    it('shows "Prize collected" and the tier given when the record exists, asking for this run', async () => {
      const readRedemption = jest.fn(async (_runId: string) => ({ tier: 'Silver' as string | null }));
      await setup(done(), { readRedemption });
      expect(await screen.findByText('Prize collected')).toBeTruthy();
      expect(screen.getByText('Tier given: Silver')).toBeTruthy();
      expect(readRedemption).toHaveBeenCalledWith('h1_u1');
    });
    it('shows "Prize collected" without a tier line when none was given', async () => {
      await setup(done(), { readRedemption: async () => ({ tier: null }) });
      expect(await screen.findByText('Prize collected')).toBeTruthy();
      expect(screen.queryByText(/Tier given/)).toBeNull();
    });
    it.each([['no record', async () => null], ['denied or offline', async () => { throw new Error('permission-denied'); }]])('shows nothing extra: %s', async (_n, readRedemption) => {
      const spy = jest.fn(readRedemption as () => Promise<null>);
      await setup(done(), { readRedemption: spy });
      await waitFor(() => expect(spy).toHaveBeenCalled());
      await new Promise((r) => setTimeout(r, 0));
      expect(screen.queryByText('Prize collected')).toBeNull();
      expect(screen.getByText("You've completed the hunt!")).toBeTruthy();
    });
    it('does not read when the run is not finished', async () => {
      const readRedemption = jest.fn(async () => null);
      await setup(run(hunt(), ['b1']), { readRedemption });
      expect(readRedemption).not.toHaveBeenCalled();
    });
  });

  it('puts screen-reader focus on the title, which is a header, on arrival', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
    focus.mockClear();
    await setup(run(hunt(), ['b1', 'b2']));
    expect(screen.getByRole('header', { name: "You've completed the hunt!" })).toBeTruthy();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
    focus.mockRestore();
  });

  it('announces "Prize collected" once when the read shows it', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    announce.mockClear(); // the jest-expo setup already mocks it, so calls from earlier tests are still on it
    const readRedemption = jest.fn(async () => ({ tier: null }));
    await setup(run(hunt(), ['b1', 'b2']), { readRedemption });
    expect(await screen.findByText('Prize collected')).toBeTruthy();
    expect(screen.getAllByText('Prize collected')).toHaveLength(1);
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith('Prize collected');
    announce.mockRestore();
  });

  it('renders without sendAccessibilityEvent or announceForAccessibility (react-native-web has neither)', async () => {
    const a = AccessibilityInfo as unknown as Record<string, unknown>;
    const saved = { send: a.sendAccessibilityEvent, announce: a.announceForAccessibility };
    a.sendAccessibilityEvent = undefined;
    a.announceForAccessibility = undefined;
    try {
      await setup(run(hunt(), ['b1', 'b2']), { readRedemption: async () => ({ tier: null }) });
      expect(screen.getByText("You've completed the hunt!")).toBeTruthy();
      expect(screen.getByText('Code: DF5FAF')).toBeTruthy();
      expect(await screen.findByText('Prize collected')).toBeTruthy();
    } finally {
      a.sendAccessibilityEvent = saved.send;
      a.announceForAccessibility = saved.announce;
    }
  });
});
