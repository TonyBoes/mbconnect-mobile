import { describe, expect, it } from '@jest/globals';

import { bulletinsForYear, type Bulletin } from '../domain/bulletins';

const b = (title: string, priority: number, year?: number): Bulletin => ({ id: title, title, link: 'https://x.test/a.pdf', priority, year });

describe('bulletinsForYear', () => {
  it('keeps only the flags year and orders by priority ascending', () => {
    const all = [b('Tuesday PM', 2, 2026), b('Old', 1, 2025), b('Tuesday AM', 1, 2026), b('No year', 0)];
    expect(bulletinsForYear(all, 2026).map((x) => x.title)).toEqual(['Tuesday AM', 'Tuesday PM']);
  });
});
