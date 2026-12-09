import { describe, expect, it } from '@jest/globals';

import { createContentCache, type KeyValueStore } from '../data/contentCache';
import { initFlags, type Flags } from '../data/flags';
import { createModeController, type FlagsSource } from '../data/modeController';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return {
    getItem: async (k) => m.get(k) ?? null,
    setItem: async (k, v) => void m.set(k, v),
    removeItem: async (k) => void m.delete(k),
  };
};

/** A fake flags listener the test pushes server answers into. */
function fakeSource() {
  let listener: ((f: Flags) => void) | null = null;
  let opened = 0;
  const source: FlagsSource = {
    subscribe(cb) {
      listener = cb;
      opened++;
      return () => {
        listener = null;
      };
    },
  };
  return {
    source,
    push: (f: Flags) => listener?.(f),
    isOpen: () => listener !== null,
    opened: () => opened,
  };
}

const IN_MEETING = new Date('2026-10-26T17:00:00Z');
const meetingFlags: Flags = { ...initFlags, meetingStart: '2026-10-26', meetingEnd: '2026-10-27' };

describe('mode controller', () => {
  it('uses the bundled flags until a server answer, then decides from the first answer', async () => {
    const cache = createContentCache(store());
    const f = fakeSource();
    const c = createModeController({ cache, source: f.source, now: () => IN_MEETING });
    expect(c.getState().ready).toBe(false);
    await c.start();
    expect(c.getState().ready).toBe(true);
    expect(c.getState().mode).toBe('meeting'); // bundled flags carry the 2026 dates
    f.push({ ...meetingFlags, appMode: 'yearRound' });
    expect(c.getState().mode).toBe('yearRound');
  });

  it('shows the cached mode at launch when no server answer comes (offline cold start)', async () => {
    const cache = createContentCache(store());
    await cache.set('flags', { ...meetingFlags, appMode: 'yearRound' });
    const c = createModeController({ cache, source: fakeSource().source, now: () => IN_MEETING });
    await c.start();
    expect(c.getState().mode).toBe('yearRound');
  });

  it('writes server answers to the cache', async () => {
    const cache = createContentCache(store());
    const f = fakeSource();
    const c = createModeController({ cache, source: f.source, now: () => IN_MEETING });
    await c.start();
    f.push({ ...meetingFlags, appMode: 'yearRound' });
    await Promise.resolve();
    expect((await cache.get<Flags>('flags'))?.value.appMode).toBe('yearRound');
  });

  it('does not flip the mode mid-session when flags change', async () => {
    const f = fakeSource();
    const c = createModeController({ cache: createContentCache(store()), source: f.source, now: () => IN_MEETING });
    await c.start();
    f.push(meetingFlags);
    expect(c.getState().mode).toBe('meeting');
    f.push({ ...meetingFlags, appMode: 'yearRound' });
    expect(c.getState().mode).toBe('meeting');
  });

  it('closes the listener in the background and applies the newest flags on resume', async () => {
    const f = fakeSource();
    const c = createModeController({ cache: createContentCache(store()), source: f.source, now: () => IN_MEETING });
    await c.start();
    f.push(meetingFlags);
    c.pause();
    expect(f.isOpen()).toBe(false);
    c.resume();
    expect(f.isOpen()).toBe(true);
    expect(f.opened()).toBe(2);
    f.push({ ...meetingFlags, appMode: 'yearRound' }); // first answer after resume
    expect(c.getState().mode).toBe('yearRound');
  });

  it('re-evaluates the date on resume (a launch before the window, resumed inside it)', async () => {
    let now = new Date('2026-10-20T17:00:00Z');
    const f = fakeSource();
    const c = createModeController({ cache: createContentCache(store()), source: f.source, now: () => now });
    await c.start();
    f.push(meetingFlags);
    expect(c.getState().mode).toBe('yearRound');
    c.pause();
    now = IN_MEETING;
    c.resume();
    expect(c.getState().mode).toBe('meeting');
  });

  it('tells subscribers about changes and stops after unsubscribe', async () => {
    const f = fakeSource();
    const c = createModeController({ cache: createContentCache(store()), source: f.source, now: () => IN_MEETING });
    const seen: string[] = [];
    const off = c.subscribe(() => seen.push(c.getState().mode));
    await c.start();
    f.push({ ...meetingFlags, appMode: 'yearRound' });
    off();
    c.pause();
    c.resume();
    const count = seen.length;
    f.push(meetingFlags);
    expect(seen.length).toBe(count);
    expect(seen).toContain('yearRound');
  });
});

describe('mode controller lifecycle races', () => {
  it('pause() while start() reads the cache opens no listener; resume opens one', async () => {
    const f = fakeSource();
    const c = createModeController({ cache: createContentCache(store()), source: f.source });
    const started = c.start();
    c.pause();
    await started;
    expect(f.opened()).toBe(0);
    c.resume();
    expect(f.opened()).toBe(1);
  });
});
