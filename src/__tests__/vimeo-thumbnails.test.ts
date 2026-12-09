import { describe, expect, it, jest } from '@jest/globals';

import { createContentCache, type KeyValueStore } from '../data/contentCache';
import { createVimeoThumbnails } from '../media/vimeoThumbnails';

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};
const reply = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response;

describe('vimeo thumbnails', () => {
  it("asks Vimeo's video endpoint for the id and returns the large thumbnail", async () => {
    const fetch = jest.fn<(url: string) => Promise<Response>>().mockResolvedValue(reply([{ thumbnail_large: 'https://i.vimeocdn.com/a.jpg' }]));
    const t = createVimeoThumbnails({ fetch, cache: createContentCache(store()) });
    expect(await t.resolve('123')).toBe('https://i.vimeocdn.com/a.jpg');
    expect(fetch).toHaveBeenCalledWith('https://vimeo.com/api/v2/video/123.json');
  });
  it('fetches once per id, even for two asks at the same time', async () => {
    const fetch = jest.fn<(url: string) => Promise<Response>>().mockResolvedValue(reply([{ thumbnail_large: 'https://i.vimeocdn.com/u.jpg' }]));
    const t = createVimeoThumbnails({ fetch, cache: createContentCache(store()) });
    await Promise.all([t.resolve('1'), t.resolve('1')]);
    await t.resolve('1');
    await t.resolve('2');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('keeps the answer on the device: a new launch does not fetch again', async () => {
    const s = store();
    const first = jest.fn<(url: string) => Promise<Response>>().mockResolvedValue(reply([{ thumbnail_large: 'https://i.vimeocdn.com/u.jpg' }]));
    await createVimeoThumbnails({ fetch: first, cache: createContentCache(s) }).resolve('7');
    const second = jest.fn<(url: string) => Promise<Response>>();
    expect(await createVimeoThumbnails({ fetch: second, cache: createContentCache(s) }).resolve('7')).toBe('https://i.vimeocdn.com/u.jpg');
    expect(second).not.toHaveBeenCalled();
  });
  it.each([
    ['a network error', () => Promise.reject(new Error('offline'))],
    ['an error status', () => Promise.resolve(reply({}, false))],
    ['an unexpected body', () => Promise.resolve(reply({ nope: 1 }))],
  ])('gives null (the placeholder) on %s', async (_n, impl) => {
    const fetch = jest.fn<(url: string) => Promise<Response>>().mockImplementation(impl as never);
    const t = createVimeoThumbnails({ fetch, cache: createContentCache(store()) });
    expect(await t.resolve('9')).toBeNull();
    expect(await t.resolve('9')).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1); // not retried until the next launch
  });
  it('does not keep a failure on the device', async () => {
    const s = store();
    const bad = jest.fn<(url: string) => Promise<Response>>().mockRejectedValue(new Error('offline'));
    await createVimeoThumbnails({ fetch: bad, cache: createContentCache(s) }).resolve('5');
    const good = jest.fn<(url: string) => Promise<Response>>().mockResolvedValue(reply([{ thumbnail_large: 'https://i.vimeocdn.com/u.jpg' }]));
    expect(await createVimeoThumbnails({ fetch: good, cache: createContentCache(s) }).resolve('5')).toBe('https://i.vimeocdn.com/u.jpg');
  });
  it('never rejects when the cache cannot be read, and still fetches', async () => {
    const cache = { get: async () => { throw new Error('disk'); }, set: async () => {}, remove: async () => {} };
    const fetch = jest.fn<(url: string) => Promise<Response>>().mockResolvedValue(reply([{ thumbnail_large: 'https://i.vimeocdn.com/g.jpg' }]));
    expect(await createVimeoThumbnails({ fetch, cache }).resolve('3')).toBe('https://i.vimeocdn.com/g.jpg');
  });
  it('still returns the good URL when saving it fails', async () => {
    const cache = { get: async () => null, set: async () => { throw new Error('full'); }, remove: async () => {} };
    const fetch = jest.fn<(url: string) => Promise<Response>>().mockResolvedValue(reply([{ thumbnail_large: 'https://i.vimeocdn.com/g.jpg' }]));
    expect(await createVimeoThumbnails({ fetch, cache }).resolve('4')).toBe('https://i.vimeocdn.com/g.jpg');
  });
});
