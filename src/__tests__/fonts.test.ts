import { describe, expect, it } from '@jest/globals';

import { fontFiles } from '../theme/fontFiles';
import { familyFor, type } from '../theme';

describe('bundled fonts', () => {
  it('every type variant resolves to a bundled family', () => {
    for (const v of Object.values(type)) {
      expect(Object.keys(fontFiles)).toContain(familyFor(v.fontWeight));
    }
  });
  it('maps weights to Roboto families, bold for 600 and above', () => {
    expect(familyFor('300')).toBe('Roboto_300Light');
    expect(familyFor('400')).toBe('Roboto_400Regular');
    expect(familyFor(undefined)).toBe('Roboto_400Regular');
    expect(familyFor('500')).toBe('Roboto_500Medium');
    expect(familyFor('600')).toBe('Roboto_700Bold');
    expect(familyFor('bold')).toBe('Roboto_700Bold');
  });
  it('has a file for every family', () => {
    for (const f of Object.values(fontFiles)) expect(f).toBeTruthy();
  });
});
