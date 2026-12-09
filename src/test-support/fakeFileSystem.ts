// In-memory stand-in for the parts of expo-file-system the PDF helper uses. Tests install it with
// jest.mock('expo-file-system', () => require('../test-support/fakeFileSystem').fakeFileSystem).
const files = new Map<string, string>();
const joinUri = (parts: unknown[]) =>
  parts.map((p) => (typeof p === 'string' ? p : (p as { uri: string }).uri)).join('/').replace(/([^:/])\/{2,}/g, '$1/');

export const fake = {
  files,
  downloads: [] as string[],
  failDownloads: false,
  /** The download writes some bytes to the destination, then fails (a partial file). */
  partialThenFail: false,
  /** The download never finishes (until its signal aborts). */
  hangDownloads: false,
  canPreview: true,
  previewed: [] as { uri: string; options: unknown }[],
  reset() {
    files.clear();
    this.downloads = [];
    this.failDownloads = false;
    this.partialThenFail = false;
    this.hangDownloads = false;
    this.canPreview = true;
    this.previewed = [];
  },
};

class Directory {
  uri: string;
  constructor(...parts: unknown[]) {
    this.uri = joinUri(parts);
  }
  create() {}
}

class File {
  uri: string;
  constructor(...parts: unknown[]) {
    this.uri = joinUri(parts);
  }
  get exists() {
    return files.has(this.uri);
  }
  copy(dest: File) {
    if (!files.has(this.uri)) throw new Error('missing source');
    files.set(dest.uri, files.get(this.uri) as string);
  }
  move(dest: File) {
    if (!files.has(this.uri)) throw new Error('missing source');
    files.set(dest.uri, files.get(this.uri) as string);
    files.delete(this.uri);
    this.uri = dest.uri;
  }
  delete() {
    files.delete(this.uri);
  }
  async canPreview() {
    return fake.canPreview;
  }
  async preview(options?: unknown) {
    fake.previewed.push({ uri: this.uri, options });
  }
  static async downloadFileAsync(url: string, dest: File, options?: { signal?: AbortSignal }) {
    fake.downloads.push(url);
    if (fake.hangDownloads) {
      await new Promise((_, reject) => options?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    }
    if (fake.partialThenFail) {
      files.set(dest.uri, 'partial');
      throw new Error('connection lost');
    }
    if (fake.failDownloads) throw new Error('network');
    files.set(dest.uri, `downloaded:${url}`);
    return dest;
  }
}

export const fakeFileSystem = { Directory, File, Paths: { cache: new Directory('file:///cache') } };
