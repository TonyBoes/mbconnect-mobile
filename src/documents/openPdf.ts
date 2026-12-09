import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { APP_VERSION_CODE } from '../app-update/version';
import { openSafeUrl } from '../html/openUrl';

export const CANT_REACH = "Couldn't reach the document. Please check your connection and try again.";
export const CANT_OPEN = "Couldn't open the document. Please try again. If it keeps happening, see a staff member.";

/** A PDF shipped in the app (`require('...pdf')`, shown under a readable `name`) or one at a URL; `revision` busts the cache. */
export type PdfSource = { bundled: number; name: string } | { url: string; revision?: string };
export type PdfResult = { ok: true } | { ok: false; message: string };

// FNV-1a, 32-bit: a stable, synchronous cache key (not cryptographic).
function hash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

/** Cache folder of a remote PDF: one per URL + revision, so a new revision is fetched again. */
export function pdfCacheFolder(url: string, revision?: string): string {
  return hash(`${url}|${revision ?? ''}`);
}

// iOS shows the file's own name, so the cached copy keeps the readable name from the URL.
function filenameFromUrl(url: string): string {
  let last = '';
  try {
    last = decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop() ?? '');
  } catch {
    // malformed URL: use the generic name
  }
  const base = last.replace(/[\u0000-\u001f\u007f/\\:*?"<>|]+/g, ' ').replace(/(\.pdf)+$/i, '').replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '').trim();
  return `${(base || 'Document').slice(0, 80).trim()}.pdf`;
}

class DownloadFailed extends Error {}
class NotHttps extends Error {}

/** How long an uncached download may take before we give up. */
export const DOWNLOAD_TIMEOUT_MS = 20_000;
export interface OpenPdfOptions {
  downloadTimeoutMs?: number;
}

async function remoteFile(url: string, revision: string | undefined, timeoutMs: number): Promise<File> {
  if (!/^https:\/\//i.test(url)) throw new NotHttps(url);
  const dir = new Directory(Paths.cache, 'pdf', pdfCacheFolder(url, revision));
  const name = filenameFromUrl(url);
  const file = new File(dir, name);
  if (file.exists) return file;
  // Download beside the final name and move into place after success, so a failed or partial download never looks cached.
  const tmp = new File(dir, `${name}.part`);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    dir.create({ intermediates: true, idempotent: true });
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('download timed out'));
      }, timeoutMs);
    });
    const download = File.downloadFileAsync(url, tmp, { idempotent: true, signal: controller.signal });
    download.catch(() => {}); // when the timeout wins, its late rejection is expected
    await Promise.race([download, timeout]);
    tmp.move(file);
  } catch (e) {
    try {
      if (tmp.exists) tmp.delete();
    } catch {
      // nothing more to clean up
    }
    throw new DownloadFailed(String(e));
  } finally {
    clearTimeout(timer);
  }
  return file;
}

// The asset cache may be cleared by the OS, so each app version copies the bundled file to its own readable name.
async function bundledFile(module: number, name: string): Promise<File> {
  const dir = new Directory(Paths.cache, 'pdf', 'bundled', String(APP_VERSION_CODE));
  const file = new File(dir, name);
  if (file.exists) return file;
  const asset = await Asset.fromModule(module).downloadAsync();
  if (!asset.localUri) throw new Error('bundled PDF has no local file');
  dir.create({ intermediates: true, idempotent: true });
  new File(asset.localUri).copy(file);
  return file;
}

/** The one way the app opens a PDF. Never throws: the result carries the text to show. */
export async function openPdf(source: PdfSource, options: OpenPdfOptions = {}): Promise<PdfResult> {
  try {
    if (Platform.OS === 'web') {
      // New tab. A posted link goes through the safe-open helper; the bundled file is our own same-origin asset.
      if ('url' in source) await openSafeUrl(source.url, { httpsOnly: true });
      else (globalThis as { open?: (url: string, target: string) => unknown }).open?.(Asset.fromModule(source.bundled).uri, '_blank');
      return { ok: true };
    }
    const file = 'url' in source ? await remoteFile(source.url, source.revision, options.downloadTimeoutMs ?? DOWNLOAD_TIMEOUT_MS) : await bundledFile(source.bundled, source.name);
    if (!(await file.canPreview({ mimeType: 'application/pdf' }))) return { ok: false, message: CANT_OPEN };
    await file.preview({ mimeType: 'application/pdf' });
    return { ok: true };
  } catch (e) {
    console.warn('Could not open PDF', e);
    return { ok: false, message: e instanceof DownloadFailed ? CANT_REACH : CANT_OPEN };
  }
}
