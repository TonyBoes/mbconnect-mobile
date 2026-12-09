// Vimeo's default thumbnail for a video id, for media items without their own `thumb`.
// mbc-app asked Vimeo on every launch; here the answer is kept on the device and Vimeo is asked once per id.
import type { ContentCache } from '../data/contentCache';

export interface VimeoThumbnails {
  /** The thumbnail URL, or null when there is none (offline, refused, unexpected answer). Never rejects. */
  resolve(id: string): Promise<string | null>;
}

export function createVimeoThumbnails(deps: { fetch: (url: string) => Promise<Response>; cache: ContentCache }): VimeoThumbnails {
  const asked = new Map<string, Promise<string | null>>();

  async function load(id: string): Promise<string | null> {
    const key = `vimeoThumb.${id}`;
    try {
      const saved = await deps.cache.get<string>(key).catch(() => null); // an unreadable cache is a miss
      if (saved) return saved.value;
      const res = await deps.fetch(`https://vimeo.com/api/v2/video/${id}.json`);
      if (!res.ok) return null;
      const body = (await res.json()) as unknown;
      const url = Array.isArray(body) ? (body[0] as { thumbnail_large?: unknown } | undefined)?.thumbnail_large : undefined;
      if (typeof url !== 'string' || !url.startsWith('https://')) return null;
      try {
        await deps.cache.set(key, url);
      } catch {
        // not saved: asked again next launch, but this run has its picture
      }
      return url;
    } catch {
      return null; // a failure is remembered for this run only, so the next launch tries again
    }
  }

  return {
    resolve(id) {
      let p = asked.get(id);
      if (!p) {
        p = load(id);
        asked.set(id, p);
      }
      return p;
    },
  };
}
