// The church list for MB Baptisms: about 1,700 `churches` docs that change rarely. One read, kept on the phone for
// 24 hours, so opening the picker costs no reads on most days (mbc-app re-read the whole list every session).
import { activeChurchesByName, type Church } from '../domain/churches';
import type { ContentCache } from './contentCache';

export const CHURCHES_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const KEY = 'churches';

export interface ChurchesSource {
  /** One read of every church. Rejects when offline or refused. */
  fetch(): Promise<Church[]>;
}

export function createChurchList(deps: { source: ChurchesSource; cache: ContentCache; now?: () => number }) {
  const now = deps.now ?? Date.now;
  let inFlight: Promise<Church[]> | null = null;

  async function load(): Promise<Church[]> {
    const cached = await deps.cache.get<Church[]>(KEY);
    if (cached && cached.value.length > 0 && now() - cached.fetchedAt < CHURCHES_MAX_AGE_MS) return cached.value;
    try {
      const list = activeChurchesByName(await deps.source.fetch());
      if (list.length > 0) await deps.cache.set(KEY, list); // an empty answer is not kept: the next open retries
      return list;
    } catch (e) {
      if (cached && cached.value.length > 0) return cached.value; // old list beats no list
      throw e;
    }
  }

  return {
    /** The active churches by name; rejects only when the read fails and no copy is saved. */
    load: () => (inFlight ??= load().finally(() => (inFlight = null))),
  };
}
