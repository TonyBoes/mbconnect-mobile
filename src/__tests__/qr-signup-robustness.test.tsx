import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { applyHunts, completionPayload, emptyState, scan, startRun, type Attendee, type Hunt, type PassportLocalState } from '../domain/passport';
import { sha256Hex } from '../domain/sha256';
import { CompletionPage } from '../passport/CompletionPage';
import { SignUpForm } from '../passport/SignUpForm';
import { YourInformation } from '../passport/YourInformation';
import { light, ThemeProvider } from '../theme';

const hunt: Hunt = {
  id: 'h1', name: 'Booth Hunt', description: '', instructions: '', prizeDescription: 'A tote bag', redemptionLocation: 'the Welcome Desk',
  active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '',
};
const NOW = new Date('2026-10-26T15:00:00Z');
const attendee: Attendee = { name: 'Pat Lee', email: 'pat@example.org', churchName: 'G', churchCity: 'J' };
const stateWith = (a: Attendee): PassportLocalState => {
  let s = applyHunts(emptyState(), [hunt], false);
  s = startRun(s, { huntId: 'h1', uid: 'u1', attendee: a, booths: [{ id: 'b1', name: 'B', description: '', location: '', codeHash: sha256Hex('b1'), huntIds: ['h1'] }], shareConsent: false, now: NOW });
  return scan(s, 'h1', 'MBCB1:b1', NOW).state;
};
const themed = (el: React.ReactElement) => <ThemeProvider colors={light}>{el}</ThemeProvider>;
const churches = { status: 'ready' as const, list: [] };

afterEach(() => { jest.restoreAllMocks(); });

describe('length limits match the runs rule', () => {
  it('sign-up: name stops at 120, email at 254', async () => {
    await render(themed(<SignUpForm hunt={hunt} initial={null} churches={churches} onStart={async () => {}} onBackToHunts={() => {}} />));
    expect(screen.getByLabelText('Full name').props.maxLength).toBe(120);
    expect(screen.getByLabelText('Email').props.maxLength).toBe(254);
  });

  it('Your information (editing): name stops at 120, email at 254', async () => {
    await render(themed(<YourInformation attendee={attendee} churches={churches} onSave={async () => {}} />));
    await fireEvent.press(screen.getByLabelText('Edit your information'));
    expect(screen.getByLabelText('Full name').props.maxLength).toBe(120);
    expect(screen.getByLabelText('Email').props.maxLength).toBe(254);
  });
});

describe('completion payload on odd input', () => {
  it('turns line breaks, tabs and control characters in name, email and typed church into spaces: one line', () => {
    const s = stateWith({ name: 'Pat\r\nLee\tJr\u0007', email: 'pat@\nexample.org', churchName: 'First\nBaptist\u0000Church', churchCity: 'J' });
    const p = completionPayload(s, 'h1')!;
    expect(p).not.toMatch(new RegExp('[\\u0000-\\u001f\\u007f\\u2028\\u2029]'));
    expect(p.split('|')).toHaveLength(11);
    expect(p).toContain('|Pat  Lee Jr|pat@ example.org|');
    expect(p.endsWith('|First Baptist Church')).toBe(true);
  });
});

describe('completion page when the QR cannot be made', () => {
  it('still shows the short code and the rest, with a fallback line', async () => {
    const s = stateWith({ ...attendee, name: 'x'.repeat(5000) });
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await render(themed(<CompletionPage huntId="h1" state={s} loaded onRedirect={() => {}} onBackToHunt={() => {}} now={NOW} />));
    expect(screen.getByText(/^Code: [0-9A-F]{6}$/)).toBeTruthy();
    expect(screen.getByText(/couldn't be drawn/i)).toBeTruthy();
    expect(screen.queryByLabelText('Completion code')).toBeNull();
    expect(screen.getByText("You've completed the hunt!")).toBeTruthy();
    expect(screen.getByText(/Take this screen to: the Welcome Desk/)).toBeTruthy();
  });
});
