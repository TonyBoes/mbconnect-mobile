import { describe, expect, it } from '@jest/globals';

import { firebaseSetup, FIRESTORE_EMULATOR_PORT } from '../data/firebaseConfig';

describe('firebase setup', () => {
  it('uses the demo-mbc project and Firestore emulator port 8349', () => {
    const s = firebaseSetup({ dev: true, platform: 'web', hostUri: undefined });
    expect(s.options.projectId).toBe('demo-mbc');
    expect(FIRESTORE_EMULATOR_PORT).toBe(8349);
  });

  it('web: the emulator is on 127.0.0.1', () => {
    expect(firebaseSetup({ dev: true, platform: 'web', hostUri: '100.83.0.115:8348' }).emulatorHost).toBe('127.0.0.1');
  });

  it('web: uses the address the page was loaded from, so a browser on another machine reaches the emulator', () => {
    // A page from 100.83.0.115 may not call 127.0.0.1 (the viewer's own machine): browsers refuse it as a CORS error.
    expect(firebaseSetup({ dev: true, platform: 'web', hostUri: undefined, pageHost: '100.83.0.115' }).emulatorHost).toBe('100.83.0.115');
    expect(firebaseSetup({ dev: true, platform: 'web', hostUri: undefined, pageHost: 'localhost' }).emulatorHost).toBe('localhost');
    expect(firebaseSetup({ dev: true, platform: 'web', hostUri: undefined, pageHost: '' }).emulatorHost).toBe('127.0.0.1');
  });

  it("native: the emulator is on the dev server's host", () => {
    expect(firebaseSetup({ dev: true, platform: 'ios', hostUri: '100.83.0.115:8348' }).emulatorHost).toBe('100.83.0.115');
    expect(firebaseSetup({ dev: true, platform: 'android', hostUri: '192.168.1.20:8081' }).emulatorHost).toBe('192.168.1.20');
  });

  it('native: falls back to 127.0.0.1 without a host', () => {
    expect(firebaseSetup({ dev: true, platform: 'ios', hostUri: undefined }).emulatorHost).toBe('127.0.0.1');
    expect(firebaseSetup({ dev: true, platform: 'ios', hostUri: '' }).emulatorHost).toBe('127.0.0.1');
  });

  const release = { apiKey: 'k', authDomain: 'a.example', projectId: 'p', appId: '1:2:web:3' };

  it('release with every required value uses them and no emulator', () => {
    const s = firebaseSetup({ dev: false, platform: 'ios', hostUri: undefined, release });
    expect(s.configured).toBe(true);
    expect(s.emulatorHost).toBeNull();
    expect(s.options).toMatchObject(release);
  });

  it('release missing a required value is not configured, and does not throw', () => {
    for (const key of Object.keys(release)) {
      const s = firebaseSetup({ dev: false, platform: 'ios', hostUri: undefined, release: { ...release, [key]: '' } });
      expect(s.configured).toBe(false);
      expect(s.emulatorHost).toBeNull();
    }
    expect(firebaseSetup({ dev: false, platform: 'ios', hostUri: undefined }).configured).toBe(false);
  });

  it('development is always configured, with the emulator', () => {
    const s = firebaseSetup({ dev: true, platform: 'ios', hostUri: undefined, release });
    expect(s.configured).toBe(true);
    expect(s.options.projectId).toBe('demo-mbc');
  });
});
