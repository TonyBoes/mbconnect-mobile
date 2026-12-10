import { describe, expect, it } from '@jest/globals';
import app from '../../app.json';
import { APP_VERSION_CODE } from '../app-update/version';
// @types/node is not a project dependency, so declare the little we use (as fonts.test.ts does).
declare const require: (id: string) => any;
const { statSync } = require('node:fs');


const expo = app.expo as any;

describe('app identity', () => {
  it('is version 27.0.0 with the store ids and build numbers', () => {
    expect(expo.version).toBe('27.0.0');
    expect(expo.ios.bundleIdentifier).toBe('org.mobaptist.2017mbc');
    expect(expo.ios.buildNumber).toBe('1');
    expect(expo.android.package).toBe('org.mobaptist.mbc');
    expect(expo.android.versionCode).toBe(13);
  });

  it('derives the version code from the version (27.0.0 = 270000)', () => {
    expect(APP_VERSION_CODE).toBe(270000);
  });

  it('is named mbConnect, with the slug and scheme unchanged', () => {
    expect(expo.name).toBe('mbConnect');
    expect(JSON.stringify(app)).not.toContain('MBC Connect');
    expect(expo.slug).toBe('mbconnect-mobile');
    expect(expo.scheme).toBe('mbconnect');
  });

  it('uses the MBC icon under 300 KB and no template images', () => {
    expect(statSync(expo.icon).size).toBeLessThan(300 * 1024);
    expect(expo.android.adaptiveIcon.backgroundColor).toBe('#12314D');
    expect(expo.android.adaptiveIcon.monochromeImage).toBeUndefined();
    expect(expo.android.adaptiveIcon.backgroundImage).toBeUndefined();
  });

  it('has a splash with light and dark backgrounds sampled from mbc-app', () => {
    const splash = expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-splash-screen')[1];
    expect(splash.backgroundColor).toBe('#12314D');
    expect(splash.dark.backgroundColor).toBe('#0B1D2D');
  });
});
