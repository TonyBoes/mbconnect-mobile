import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Linking, Platform } from 'react-native';

import { CANT_OPEN, CANT_REACH, openPdf, pdfCacheFolder } from '../documents/openPdf';
import { fake } from '../test-support/fakeFileSystem';

jest.mock('expo-file-system', () => (jest.requireActual('../test-support/fakeFileSystem') as typeof import('../test-support/fakeFileSystem')).fakeFileSystem);
jest.mock('expo-asset', () => ({
  Asset: { fromModule: (m: number) => ({ uri: `http://metro/asset-${m}.pdf`, localUri: `file:///assets/asset-${m}.pdf`, downloadAsync: async function (this: unknown) { return this; } }) },
}));

const URL_A = 'https://example.org/files/Tuesday%20Bulletin.pdf';
const LATEST = 'https://example.org/latest/bulletin.pdf';

beforeEach(() => {
  fake.reset();
  fake.files.set('file:///assets/asset-7.pdf', 'bundled-bytes');
});

describe('pdfCacheFolder', () => {
  it('is the same for the same URL and revision, different when either changes', () => {
    expect(pdfCacheFolder(URL_A, '3')).toBe(pdfCacheFolder(URL_A, '3'));
    expect(pdfCacheFolder(URL_A, '3')).not.toBe(pdfCacheFolder(URL_A, '4'));
    expect(pdfCacheFolder(URL_A, '3')).not.toBe(pdfCacheFolder(LATEST, '3'));
    expect(pdfCacheFolder(URL_A)).not.toBe(pdfCacheFolder(URL_A, '3'));
  });
});

describe('openPdf (remote)', () => {
  it('downloads to <folder>/<name from the URL> and previews it as a PDF', async () => {
    const r = await openPdf({ url: URL_A, revision: '3' });
    expect(r).toEqual({ ok: true });
    expect(fake.downloads).toEqual([URL_A]);
    expect(fake.previewed).toHaveLength(1);
    expect(fake.previewed[0].uri).toBe(`file:///cache/pdf/${pdfCacheFolder(URL_A, '3')}/Tuesday Bulletin.pdf`);
    expect(fake.previewed[0].options).toMatchObject({ mimeType: 'application/pdf' });
  });

  it('reuses the cached copy without downloading again, and re-downloads for a new revision', async () => {
    await openPdf({ url: URL_A, revision: '3' });
    await openPdf({ url: URL_A, revision: '3' });
    expect(fake.downloads).toHaveLength(1);
    expect(fake.previewed).toHaveLength(2);
    await openPdf({ url: URL_A, revision: '4' });
    expect(fake.downloads).toHaveLength(2);
  });

  it('opens the cached copy when a later download would fail (offline after a first open)', async () => {
    await openPdf({ url: URL_A, revision: '3' });
    fake.failDownloads = true;
    expect(await openPdf({ url: URL_A, revision: '3' })).toEqual({ ok: true });
    expect(fake.previewed).toHaveLength(2);
  });

  it('says it could not reach the document when the download fails and nothing is cached', async () => {
    fake.failDownloads = true;
    expect(await openPdf({ url: URL_A })).toEqual({ ok: false, message: CANT_REACH });
    expect(CANT_REACH).toBe("Couldn't reach the document. Please check your connection and try again.");
    expect(fake.previewed).toHaveLength(0);
  });

  it('gives up on a download that hangs and says it could not reach the document', async () => {
    fake.hangDownloads = true;
    expect(await openPdf({ url: URL_A }, { downloadTimeoutMs: 20 })).toEqual({ ok: false, message: CANT_REACH });
    expect(fake.previewed).toHaveLength(0);
  });

  it('refuses a URL that is not https before downloading', async () => {
    expect(await openPdf({ url: 'http://example.org/a.pdf' })).toEqual({ ok: false, message: CANT_OPEN });
    expect(fake.downloads).toEqual([]);
  });

  it.each([
    ['a download that fails part-way', 'partialThenFail'],
    ['a download that times out', 'hangDownloads'],
  ] as const)('leaves nothing in the cache after %s, so the next open downloads again', async (_n, flag) => {
    fake[flag] = true;
    await openPdf({ url: URL_A }, { downloadTimeoutMs: 20 });
    expect([...fake.files.keys()].filter((k) => k.startsWith('file:///cache/pdf/'))).toEqual([]);
    fake[flag] = false;
    expect(await openPdf({ url: URL_A })).toEqual({ ok: true });
    expect(fake.files.get(fake.previewed[0].uri)).toBe(`downloaded:${URL_A}`);
  });

  it('says it could not open the document when no viewer is available', async () => {
    fake.canPreview = false;
    expect(await openPdf({ url: URL_A })).toEqual({ ok: false, message: CANT_OPEN });
    expect(CANT_OPEN).toBe("Couldn't open the document. Please try again. If it keeps happening, see a staff member.");
  });
});

describe('openPdf (bundled)', () => {
  it('copies the bundled file to a readable name in the cache and previews it', async () => {
    expect(await openPdf({ bundled: 7, name: '2026-upper.pdf' })).toEqual({ ok: true });
    expect(fake.previewed[0].uri).toMatch(/^file:\/\/\/cache\/pdf\/bundled\/\d+\/2026-upper\.pdf$/);
    expect(fake.files.get(fake.previewed[0].uri)).toBe('bundled-bytes');
    expect(fake.downloads).toEqual([]);
  });

  it('says it could not open the document when the bundled file cannot be read', async () => {
    fake.files.delete('file:///assets/asset-7.pdf');
    expect(await openPdf({ bundled: 7, name: 'x.pdf' })).toEqual({ ok: false, message: CANT_OPEN });
  });
});

describe('openPdf (web)', () => {
  it('opens the URL, or the bundled file, in a new tab', async () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    const windowOpen = jest.fn();
    (globalThis as { open?: unknown }).open = windowOpen;
    try {
      expect(await openPdf({ url: URL_A })).toEqual({ ok: true });
      expect(await openPdf({ bundled: 7, name: 'a.pdf' })).toEqual({ ok: true });
      expect(open.mock.calls.map((c) => c[0])).toEqual([URL_A]);
      expect(windowOpen).toHaveBeenCalledWith('http://metro/asset-7.pdf', '_blank');
      expect(fake.downloads).toEqual([]);
    } finally {
      delete (globalThis as { open?: unknown }).open;
      Platform.OS = original;
      open.mockRestore();
    }
  });
});
