import { describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import makeQr from 'qrcode-generator';

import { applyHunts, emptyState, scan, startRun, type Hunt, type PassportLocalState } from '../domain/passport';
import { sha256Hex } from '../domain/sha256';
import { CompletionPage } from '../passport/CompletionPage';
import { QrCode, qrMatrix, qrRuns, qrSize } from '../passport/QrCode';
import { dark, light, ThemeProvider } from '../theme';

const PAYLOAD = 'MBCP2|h1|u1|Pat Lee|pat@example.org|0||2026-10-26T15:00:00.000Z|b1||G';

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

  it('is 37 modules wide for a 69-byte payload', () => {
    // QR capacity table, byte mode, level M: version 4 (33 modules) holds 62 bytes, version 5 (37 modules) holds 84.
    expect(PAYLOAD.length).toBe(69);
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

  /** The dark cells the drawn views cover, read back from their widths and margins, row by row. */
  const drawnDark = (cell: number): boolean[][] =>
    screen.getAllByTestId('qr-row').map((rowView) => {
      const cells: boolean[] = [];
      for (const run of within(rowView).queryAllByTestId('qr-run')) {
        const st = StyleSheet.flatten(run.props.style);
        expect(st.backgroundColor).toBe('#000000');
        expect(st.height).toBe(cell);
        for (let k = 0; k < (st.marginLeft ?? 0) / cell; k++) cells.push(false);
        for (let k = 0; k < st.width / cell; k++) cells.push(true);
      }
      return cells;
    });

  it('draws one row per module row and the same dark cells as the matrix, one view per run', async () => {
    await draw(PAYLOAD);
    const m = qrMatrix(PAYLOAD);
    const cell = Math.floor(280 / (m.length + 8));
    expect(screen.getAllByTestId('qr-row')).toHaveLength(m.length);
    const drawn = drawnDark(cell);
    drawn.forEach((cells, r) => expect(cells).toEqual(m[r].slice(0, cells.length)));
    // whatever follows the last drawn cell of a row is light
    m.forEach((row, r) => expect(row.slice(drawn[r].length).some(Boolean)).toBe(false));
    // far fewer views than the 37 x 37 = 1369 modules: one per run of dark modules (counted from the rows as text)
    const runCount = m.map((row) => row.map((d) => (d ? '1' : '0')).join('')).join('\n').match(/1+/g)!.length;
    expect(screen.getAllByTestId('qr-run')).toHaveLength(runCount);
    expect(runCount).toBeLessThan(m.flat().filter(Boolean).length / 1.5);
  });

  it('joins adjacent dark modules and keeps the gaps: a known row', () => {
    // 1 1 0 1 0 0 1 1 1 -> runs at (0,2), (3,1), (6,3)
    expect(qrRuns([[true, true, false, true, false, false, true, true, true], [false, false]])).toEqual([[[0, 2], [3, 1], [6, 3]], []]);
  });

  it('stays black on white in dark mode', async () => {
    await render(<ThemeProvider colors={dark}><QrCode payload={PAYLOAD} /></ThemeProvider>);
    expect(screen.getByLabelText('Completion code')).toHaveStyle({ backgroundColor: '#FFFFFF' });
    expect(screen.getAllByTestId('qr-run')[0]).toHaveStyle({ backgroundColor: '#000000' });
  });

  it('is as wide as the content allows: 280 before it is measured, at most 400', async () => {
    expect([qrSize(null), qrSize(326), qrSize(390), qrSize(900)]).toEqual([280, 326, 390, 400]);
    await draw(PAYLOAD);
    expect(screen.getByLabelText('Completion code')).toHaveStyle({ width: 280 });
    await fireEvent(screen.getByTestId('qr-box'), 'layout', { nativeEvent: { layout: { width: 500, height: 0 } } });
    expect(screen.getByLabelText('Completion code')).toHaveStyle({ width: 400 });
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
    // the code drawn is the MBCP2 string: one booth (b1), typed church G
    const want = qrMatrix('MBCP2|h1|u1|Pat Lee|pat@example.org|0||2026-10-26T15:00:00.000Z|b1||G');
    expect(screen.getAllByTestId('qr-row')).toHaveLength(want.length);
    expect(screen.getAllByTestId('qr-run').length).toBe(qrRuns(want).flat().length);
  });

  it('tells the attendee to turn the brightness up if the desk cannot read it', async () => {
    await render(<ThemeProvider colors={light}><CompletionPage huntId="h1" state={state()} loaded onRedirect={() => {}} onBackToHunt={() => {}} now={NOW} /></ThemeProvider>);
    expect(screen.getByText(/turn your screen brightness up/)).toBeTruthy();
  });
});
