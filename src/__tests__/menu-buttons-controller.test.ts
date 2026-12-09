import { describe, expect, it, jest } from '@jest/globals';

import { createContentCache, type KeyValueStore } from '../data/contentCache';
import { createMenuButtonsController, MENU_BUTTONS_MAX_AGE_MS, type MenuButtonsSource } from '../data/menuButtonsController';
import type { MenuButton } from '../domain/menuButtons';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};
const btn = (id: string): MenuButton => ({ id, label: id, active: true, priority: 1, link: 'https://mobaptist.org', linkType: 'web' });

const setup = (first: MenuButton[] = [btn('Give')]) => {
  let t = 1_000_000;
  const now = () => t;
  const cache = createContentCache(store(), now);
  const fetch = jest.fn<MenuButtonsSource['fetch']>().mockResolvedValue(first);
  const make = () => createMenuButtonsController({ source: { fetch }, cache, now });
  return { fetch, cache, make, advance: (ms: number) => void (t += ms) };
};

describe('menu buttons controller', () => {
  it('fetches once on a cold start and shows the result', async () => {
    const { make, fetch } = setup();
    const c = make();
    await c.start();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(c.getState().buttons.map((b) => b.label)).toEqual(['Give']);
  });

  it('uses the cache without fetching while it is younger than the max age', async () => {
    const { make, fetch, advance } = setup();
    await make().start();
    advance(MENU_BUTTONS_MAX_AGE_MS - 1);
    const second = make();
    await second.start();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(second.getState().buttons.map((b) => b.label)).toEqual(['Give']);
  });

  it('fetches again at start once the cache is older than the max age', async () => {
    const { make, fetch, advance } = setup();
    await make().start();
    advance(MENU_BUTTONS_MAX_AGE_MS + 1);
    await make().start();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('re-checks on resume only when stale', async () => {
    const { make, fetch, advance } = setup();
    const c = make();
    await c.start();
    advance(1000);
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(1);
    advance(MENU_BUTTONS_MAX_AGE_MS);
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keeps the cached buttons when a fetch fails', async () => {
    const { make, fetch, advance } = setup();
    await make().start();
    advance(MENU_BUTTONS_MAX_AGE_MS + 1);
    fetch.mockRejectedValue(new Error('offline'));
    const c = make();
    await c.start();
    expect(c.getState().buttons.map((b) => b.label)).toEqual(['Give']);
  });

  it('shows an empty list when a cold fetch fails, then retries on resume', async () => {
    const { make, fetch } = setup();
    fetch.mockRejectedValueOnce(new Error('offline'));
    const c = make();
    await c.start();
    expect(c.getState().buttons).toEqual([]);
    await c.resume();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(c.getState().buttons).toHaveLength(1);
  });

  it('does not let the saved copy overwrite a fresher fetch that finished while it was being read', async () => {
    let release!: (v: { value: unknown; fetchedAt: number }) => void;
    const slow = { get: () => new Promise<never>((resolve) => (release = resolve as never)), set: async () => {}, remove: async () => {} };
    const c = createMenuButtonsController({ source: { fetch: async () => [btn("Give")] }, cache: slow });
    const starting = c.start();
    await c.resume(); // the app came back while the saved copy was still loading
    release({ value: [btn("Old")], fetchedAt: Date.now() + 1000 });
    await starting;
    expect(c.getState().buttons).toEqual([btn("Give")]);
  });
});
