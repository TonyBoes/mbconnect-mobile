import { describe, expect, it } from '@jest/globals';

import { activeChurchesByName, normalizeChurchCity, normalizeChurchName, searchChurches, type Church } from '../domain/churches';

const church = (orgId: string, name: string, city: string, active = true): Church => ({ orgId, name, city, active });

describe('searchChurches', () => {
  const list = [
    church('1', 'First Baptist Church', 'Arnold'),
    church('2', 'First Baptist Church', 'Springfield'),
    church('3', 'Arnold Community Church', 'Arnold'),
    church('4', "O'Fallon Baptist Church", "O'Fallon"),
    church('5', 'Crossroads', 'Saint Louis'),
    church('6', 'Grace Fellowship', 'St. Louis'),
    church('7', 'Église Café', 'Joplin'),
  ];
  const ids = (q: string) => searchChurches(list, q).map((c) => c.orgId);

  it('returns nothing for an empty or punctuation-only query', () => {
    expect(ids('')).toEqual([]);
    expect(ids(' .. ')).toEqual([]);
  });
  it('requires every word to match name or city', () => {
    expect(ids('first baptist arnold')).toEqual(['1']);
    expect(ids('first zzz')).toEqual([]);
  });
  it('ignores case and punctuation', () => {
    expect(ids('FIRST, baptist!')).toEqual(['1', '2']);
    expect(ids('st louis')).toContain('6');
  });
  it('ignores accents', () => {
    expect(ids('eglise cafe')).toEqual(['7']);
  });
  it("matches across a punctuation break (ofallon for O'Fallon)", () => {
    expect(ids('ofallon')).toEqual(['4']);
  });
  it('ranks word starts ahead of mid-word matches', () => {
    const l = [church('a', 'Westbaptist', 'X'), church('b', 'Baptist Temple', 'Y')];
    expect(searchChurches(l, 'bapt').map((c) => c.orgId)).toEqual(['b', 'a']);
  });
  it('matches on city alone', () => {
    expect(ids('springfield')).toEqual(['2']);
  });
  it('returns at most 25 results', () => {
    const many = Array.from({ length: 40 }, (_, i) => church(String(i), `Church ${i}`, 'Town'));
    expect(searchChurches(many, 'church')).toHaveLength(25);
    expect(searchChurches(many, 'church', 5)).toHaveLength(5);
  });
});

describe('activeChurchesByName', () => {
  it('drops inactive churches and sorts by name', () => {
    const out = activeChurchesByName([church('1', 'Zion', 'A'), church('2', 'Gone', 'B', false), church('3', 'Alpha', 'C')]);
    expect(out.map((c) => c.orgId)).toEqual(['3', '1']);
  });
});

describe('normalising typed church text', () => {
  it('capitalises words, keeps small words lower, makes FBC upper, flattens line breaks', () => {
    expect(normalizeChurchName('first baptist\nchurch of the ozarks')).toBe('First Baptist Church of the Ozarks');
    expect(normalizeChurchName('fbc  Joplin')).toBe('FBC  Joplin');
    expect(normalizeChurchCity('st. louis')).toBe('St. Louis');
  });
});
