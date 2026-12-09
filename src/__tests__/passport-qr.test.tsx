import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import makeQr from 'qrcode-generator';

import { applyHunts, emptyState, scan, startRun, type Hunt, type PassportLocalState } from '../domain/passport';
import { sha256Hex } from '../domain/sha256';
import { CompletionPage } from '../passport/CompletionPage';
import { QrCode, qrMatrix } from '../passport/QrCode';
import { light, ThemeProvider } from '../theme';

const PAYLOAD = 'MBCP1|h1|u1|Pat Lee|pat@example.org|0||2026-10-26T15:00:00.000Z';

/** The library's own answer for the same text: error correction M, smallest version, UTF-8 bytes. */
const reference = (text: string): boolean[][] => {
  const q = makeQr(0, 'M');
  q.addData(text);
  q.make();
  return Array.from({ length: q.getModuleCount() }, (_r, r) => Array.from({ length: q.getModuleCount() }, (_c, c) => q.isDark(r, c)));
};

describe('qrMatrix', () => {
  it('equals the library matrix at error correction M for the completion payload', () => {
    expect(qrMatrix(PAYLOAD)).toEqual(reference(PAYLOAD));
  });

  it('is 37 modules wide for a 63-byte payload', () => {
    // QR capacity table, byte mode, level M: version 4 (33 modules) holds 62 bytes, version 5 (37 modules) holds 84.
    expect(PAYLOAD.length).toBe(63);
    expect(qrMatrix(PAYLOAD)).toHaveLength(37);
  });

  it('encodes names as UTF-8, so a 14-character payload with an accent needs version 2 (25 modules)', () => {
    // v1 at level M holds 14 bytes; 13 letters + "é" is 14 characters but 15 UTF-8 bytes.
    expect(qrMatrix('aaaaaaaaaaaaaé')).toHaveLength(25);
    expect(qrMatrix('aaaaaaaaaaaaaa')).toHaveLength(21);
  });
});

describe('qrMatrix set-up', () => {
  it('patches the library once, when the module loads, not on every call', () => {
    const lib = makeQr as unknown as { stringToBytes: unknown };
    const patched = lib.stringToBytes;
    qrMatrix('one');
    qrMatrix('two');
    expect(lib.stringToBytes).toBe(patched);
    expect(Array.from((patched as (t: string) => number[])('é'))).toEqual([0xc3, 0xa9]);
  });

  it('gives the same matrix object again for the same text', () => {
    expect(qrMatrix(PAYLOAD)).toBe(qrMatrix(PAYLOAD));
    expect(qrMatrix('other')).not.toBe(qrMatrix(PAYLOAD));
  });
});

describe('QrCode', () => {
  const draw = async (payload: string) => {
    await render(<ThemeProvider colors={light}><QrCode payload={payload} /></ThemeProvider>);
  };

  it('draws one row per module and one square per module, dark where the matrix is dark', async () => {
    await draw(PAYLOAD);
    const m = qrMatrix(PAYLOAD);
    expect(screen.getAllByTestId('qr-row')).toHaveLength(m.length);
    expect(screen.getAllByTestId('qr-dark')).toHaveLength(m.flat().filter(Boolean).length);
    expect(screen.getAllByTestId('qr-light')).toHaveLength(m.flat().filter((d) => !d).length);
  });

  it('is labelled "Completion code" for screen readers', async () => {
    await draw(PAYLOAD);
    expect(screen.getByLabelText('Completion code')).toBeTruthy();
  });
});

describe('completion page', () => {
  const hunt: Hunt = {
    id: 'h1', name: 'Booth Hunt', description: '', instructions: '', prizeDescription: 'A tote bag', redemptionLocation: 'the Welcome Desk',
    active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '',
  };
  const NOW = new Date('2026-10-26T15:00:00Z');
  const state = (): PassportLocalState => {
    let s = applyHunts(emptyState(), [hunt], false);
    s = startRun(s, { huntId: 'h1', uid: 'u1', attendee: { name: 'Pat Lee', email: 'pat@example.org', churchName: 'G', churchCity: 'J' }, booths: [{ id: 'b1', name: 'B', description: '', location: '', codeHash: sha256Hex('b1'), huntIds: ['h1'] }], shareConsent: false, now: NOW });
    return scan(s, 'h1', 'MBCB1:b1', NOW).state;
  };

  it('shows the QR of the completion payload above the code', async () => {
    const s = state();
    await render(<ThemeProvider colors={light}><CompletionPage huntId="h1" state={s} loaded onRedirect={() => {}} onBackToHunt={() => {}} now={NOW} /></ThemeProvider>);
    expect(screen.getByLabelText('Completion code')).toBeTruthy();
    expect(screen.getAllByTestId('qr-row').length).toBeGreaterThanOrEqual(21);
  });
});
