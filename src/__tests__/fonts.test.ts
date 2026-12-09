import { describe, expect, it } from '@jest/globals';
import { fontFiles } from '../theme/fontFiles';
import { familyFor, inputText, type } from '../theme';
// @types/node is not a project dependency, so declare the little we use (as theme-rules.test.ts does).
declare const require: (id: string) => any;
declare const __dirname: string;
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join } = require('node:path');


describe('bundled fonts', () => {
  it('every type variant resolves to a bundled family', () => {
    for (const v of Object.values(type)) {
      expect(Object.keys(fontFiles)).toContain(familyFor(v.fontWeight));
    }
  });
  it('maps weights to Roboto families, bold for 600 and above', () => {
    expect(familyFor('300')).toBe('Roboto_400Regular');
    expect(familyFor('400')).toBe('Roboto_400Regular');
    expect(familyFor(undefined)).toBe('Roboto_400Regular');
    expect(familyFor('500')).toBe('Roboto_500Medium');
    expect(familyFor('600')).toBe('Roboto_700Bold');
    expect(familyFor('bold')).toBe('Roboto_700Bold');
  });
  it('maps italic to the italic faces: bold from 600, regular below', () => {
    expect(familyFor('400', true)).toBe('Roboto_400Regular_Italic');
    expect(familyFor('500', true)).toBe('Roboto_400Regular_Italic');
    expect(familyFor('700', true)).toBe('Roboto_700Bold_Italic');
    expect(familyFor(undefined, true)).toBe('Roboto_400Regular_Italic');
  });
  it('bundles exactly the faces in use, no Light', () => {
    expect(Object.keys(fontFiles).sort()).toEqual(['Roboto_400Regular', 'Roboto_400Regular_Italic', 'Roboto_500Medium', 'Roboto_700Bold', 'Roboto_700Bold_Italic']);
  });
  it('the expo-font plugin in app.json lists every bundled file', () => {
    const app = JSON.parse(readFileSync(join(__dirname, '..', '..', 'app.json'), 'utf8'));
    const entry = app.expo.plugins.find((p: any) => Array.isArray(p) && p[0] === 'expo-font');
    expect([...entry[1].fonts].sort()).toEqual(Object.keys(fontFiles).sort().map((f) => `./assets/fonts/${f}.ttf`));
  });
  it('has a file for every family', () => {
    for (const f of Object.values(fontFiles)) expect(f).toBeTruthy();
  });
  it('maps each variant to the weight of its mbc-app element (literal table, see tokens.ts)', () => {
    const weights = Object.fromEntries(Object.entries(type).map(([k, v]) => [k, v.fontWeight]));
    expect(weights).toEqual({ largeTitle: '700', title: '700', headline: '700', body: '400', subhead: '400', footnote: '400', caption: '500' });
  });
  it('inputText gives Roboto 400 at the body size times the text scale, capped when asked', () => {
    expect(inputText(1)).toEqual({ fontFamily: 'Roboto_400Regular', fontSize: type.body.fontSize });
    expect(inputText(2).fontSize).toBe(type.body.fontSize * 2);
    expect(inputText(2, 1.5).fontSize).toBe(type.body.fontSize * 1.5);
  });
  it('no fontWeight in src outside the theme names an unbundled face', () => {
    const bundled = Object.keys(fontFiles).map((f) => f.match(/_(\d{3})/)![1]);
    const files: string[] = [];
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = join(d, n);
        if (statSync(p).isDirectory()) { if (n !== '__tests__' && n !== 'theme') walk(p); }
        else if (/\.tsx?$/.test(n)) files.push(p);
      }
    };
    walk(join(__dirname, '..'));
    const found: string[] = [];
    for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/fontWeight:\s*([^,}\n]+)/g)) found.push(`${f}: ${m[1]}`);
    expect(found.length).toBeGreaterThan(0);
    for (const line of found) {
      for (const w of line.match(/'(\d{3})'/g) ?? []) expect({ line, ok: bundled.includes(w.replace(/'/g, '')) }).toEqual({ line, ok: true });
    }
  });
});
