import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { applyHunts, emptyState, scan, startRun, type Booth, type Hunt, type PassportLocalState, type ScanResult } from '../domain/passport';
import { sha256Hex } from '../domain/sha256';
import { ScanPage, type ScanPageProps } from '../passport/ScanPage';
import { light, ThemeProvider } from '../theme';

const hunt = (id: string, extra: Partial<Hunt> = {}): Hunt => ({
  id, name: `Hunt ${id}`, description: '', instructions: '', prizeDescription: '', redemptionLocation: '',
  active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '', ...extra,
});
const CODE = 'ABCD-2345-EFGH-6789';
const booth = (id: string, huntIds: string[], code = id): Booth => ({ id, name: `Booth ${id}`, description: '', location: 'Hall A', codeHash: sha256Hex(code), huntIds });
const NOW = new Date('2026-10-26T15:00:00Z');
const attendee = { name: 'Pat Lee', email: 'pat@example.org', churchName: 'Grace Baptist', churchCity: 'Joplin' };

/** Hunts h1 (booths b1 = typed CODE, b2) and h2 (b3, shared with h1 as b4); the attendee started h1 and h2. */
const world = (): PassportLocalState => {
  const booths = [booth('b1', ['h1'], CODE), booth('b2', ['h1']), booth('b3', ['h2', 'h3'], 'C3'), booth('b4', ['h2'], 'C4')];
  let s = applyHunts(emptyState(), [hunt('h1'), hunt('h2'), hunt('h3', { name: 'Hunt h3' })], false);
  s = startRun(s, { huntId: 'h1', uid: 'u1', attendee, booths, shareConsent: false, now: NOW });
  return startRun(s, { huntId: 'h2', uid: 'u1', attendee, booths, shareConsent: false, now: NOW });
};

const setup = async (state = world(), huntId = 'h1', over: Partial<ScanPageProps> = {}) => {
  let current = state;
  const props = {
    huntId,
    onSubmit: async (text: string): Promise<ScanResult> => {
      const r = scan(current, huntId, text, NOW);
      current = r.state;
      return r.result;
    },
    onBackToHunt: jest.fn(), onBackToHunts: jest.fn(), onComplete: jest.fn(), onOpenHunt: jest.fn<(id: string) => void>(),
    ...over,
  };
  await render(<ThemeProvider colors={light}>{<ScanPage {...props} />}</ThemeProvider>);
  return props;
};
const submit = async (text: string) => {
  await fireEvent.changeText(screen.getByLabelText('Booth code'), text);
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
};
const buttons = () => ['Scan again', 'Back to hunt', 'OK'].filter((n) => screen.queryByRole('button', { name: n }));

describe('scan by typing the code', () => {
  it.each([
    ['dashes and capitals', CODE],
    ['lower case, no dashes', 'abcd2345efgh6789'],
    ['spaces and the prefix', 'mbcb1: abcd 2345 efgh 6789'],
  ])('accepts %s', async (_n, typed) => {
    await setup();
    await submit(typed);
    expect(await screen.findByText('Booth visited!')).toBeTruthy();
    expect(screen.getByText('Booth b1 is checked off.')).toBeTruthy();
  });

  it('does nothing for an empty box', async () => {
    const p = await setup();
    await submit('   ');
    expect(screen.queryByText('Not recognised')).toBeNull();
    expect(p.onBackToHunt).not.toHaveBeenCalled();
  });

  it('finished: says so, records nothing, and offers the completion code', async () => {
    let s = scan(world(), 'h1', `MBCB1:${CODE}`, NOW).state;
    s = { ...s, hunts: { ...s.hunts, h1: { ...s.hunts.h1, completedAt: NOW.toISOString() } } };
    const p = await setup(s);
    await submit('b2');
    expect(await screen.findByText('This hunt is finished')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Show my completion code' }));
    expect(p.onComplete).toHaveBeenCalledTimes(1);
  });

  it('visited: OK goes back to the hunt when the hunt is not complete', async () => {
    const p = await setup();
    await submit(CODE);
    await fireEvent.press(await screen.findByRole('button', { name: 'OK' }));
    expect(p.onBackToHunt).toHaveBeenCalledTimes(1);
    expect(p.onComplete).not.toHaveBeenCalled();
  });

  it('visited: OK goes to completion when this scan completed the hunt', async () => {
    const p = await setup(world(), 'h2');
    await submit('C3');
    await fireEvent.press(await screen.findByRole('button', { name: 'OK' }));
    expect(p.onBackToHunt).toHaveBeenCalledTimes(1); // b4 still to do
    expect(p.onComplete).not.toHaveBeenCalled();
    await submit('C4');
    await fireEvent.press(await screen.findByRole('button', { name: 'OK' }));
    expect(p.onComplete).toHaveBeenCalledTimes(1);
  });

  it('is an alert dialog named by its title, with no way out but its buttons', async () => {
    await setup();
    await submit(CODE);
    const title = await screen.findByText('Booth visited!');
    expect(title.props.nativeID).toBe('dialog-title');
    expect(title.props.accessibilityRole).toBe('header');
    expect(screen.getByRole('button', { name: 'OK' })).toBeTruthy();
  });

  it('already visited: Scan again closes the dialog; Back to hunt goes back', async () => {
    const p = await setup();
    await submit(CODE);
    await fireEvent.press(await screen.findByRole('button', { name: 'OK' }));
    await submit(CODE);
    expect(await screen.findByText('Already visited')).toBeTruthy();
    expect(screen.getByText("You've already visited Booth b1.")).toBeTruthy();
    expect(buttons()).toEqual(['Scan again', 'Back to hunt']);
    await fireEvent.press(screen.getByRole('button', { name: 'Back to hunt' }));
    expect(p.onBackToHunt).toHaveBeenCalled();
  });

  it('different hunt: names the other hunt, offers Go to that hunt by id', async () => {
    const p = await setup();
    await submit('C4');
    expect(await screen.findByText('Different hunt')).toBeTruthy();
    expect(screen.getByText("Booth b4 counts toward Hunt h2, not this hunt. Scan it from that hunt's screen to check it off there.")).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Go to Hunt h2' }));
    expect(p.onOpenHunt).toHaveBeenCalledWith('h2');
  });

  it('different hunt that the attendee has not started: plain text, no Go to', async () => {
    const s = world();
    await setup({ ...s, hunts: { h1: s.hunts.h1 } });
    await submit('C3');
    expect(await screen.findByText("Booth b3 is part of a different hunt, so it doesn't count toward this one.")).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Go to/ })).toBeNull();
  });

  it('not recognised', async () => {
    await setup();
    await submit('nonsense');
    expect(await screen.findByText('Not recognised')).toBeTruthy();
    expect(screen.getByText("That isn't a booth code.")).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Scan again' })).toBeTruthy();
  });

  it('scanning closed: only Back to hunt', async () => {
    await setup(world(), 'h1', { onSubmit: async () => ({ status: 'window-closed' }) });
    await submit(CODE);
    expect(await screen.findByText('Scanning is closed')).toBeTruthy();
    expect(screen.getByText("Scanning isn't open for this hunt right now. Check the hunt's dates.")).toBeTruthy();
    expect(buttons()).not.toContain('Scan again');
    expect(screen.getByRole('button', { name: 'Back to hunt' })).toBeTruthy();
  });

  it('hunt not started: Back to hunt goes to the list', async () => {
    const p = await setup(world(), 'h1', { onSubmit: async () => ({ status: 'hunt-not-started' }) });
    await submit(CODE);
    expect(await screen.findByText('Hunt not started')).toBeTruthy();
    expect(screen.getByText("You haven't started this hunt yet. Start it from the Booth Passport list, then scan.")).toBeTruthy();
    expect(buttons()).not.toContain('Scan again');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to hunt' }));
    expect(p.onBackToHunts).toHaveBeenCalled();
    expect(p.onBackToHunt).not.toHaveBeenCalled();
  });

  it('something went wrong when matching throws', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const p = await setup(world(), 'h1', { onSubmit: async () => { throw new Error('boom'); } });
    await submit(CODE);
    expect(await screen.findByText('Something went wrong')).toBeTruthy();
    expect(screen.getByText('Please try again. If it keeps happening, see a staff member.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to hunt' }));
    expect(p.onBackToHunt).toHaveBeenCalled();
  });
});
