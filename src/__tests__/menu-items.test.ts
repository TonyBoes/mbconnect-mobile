import { describe, expect, it } from '@jest/globals';

import { menuItemsFor } from '../domain/menu';

const titles = (flags: { baptismUpdates?: boolean }, iso: string) => menuItemsFor(flags, new Date(iso)).map((i) => i.title);

describe('menuItemsFor', () => {
  it('always lists News, Calendar and Media', () => {
    expect(titles({}, '2026-07-15T17:00:00Z')).toEqual(['News', 'Calendar', 'Media']);
  });

  it('adds MB Baptisms only when the flag is exactly true', () => {
    expect(titles({ baptismUpdates: true }, '2026-07-15T17:00:00Z')).toEqual(['News', 'Calendar', 'Media', 'MB Baptisms']);
    expect(titles({ baptismUpdates: false }, '2026-07-15T17:00:00Z')).not.toContain('MB Baptisms');
  });

  it('adds Annual Meeting in October and November, Chicago time', () => {
    expect(titles({}, '2026-10-15T17:00:00Z')).toContain('Annual Meeting');
    expect(titles({}, '2026-11-30T17:00:00Z')).toContain('Annual Meeting');
    expect(titles({}, '2026-12-15T17:00:00Z')).not.toContain('Annual Meeting');
    expect(titles({}, '2026-09-15T17:00:00Z')).not.toContain('Annual Meeting');
  });

  it('uses the Chicago month at the edges, not the UTC one', () => {
    expect(titles({}, '2026-10-01T03:00:00Z')).not.toContain('Annual Meeting'); // still 30 Sep in Chicago
    expect(titles({}, '2026-12-01T03:00:00Z')).toContain('Annual Meeting'); // still 30 Nov in Chicago
  });

  it('sends each item to its route', () => {
    const all = menuItemsFor({ baptismUpdates: true }, new Date('2026-10-15T17:00:00Z'));
    expect(all.map((i) => i.href)).toEqual(['/news', '/calendar', '/media', '/baptisms', '/meeting']);
  });
});
