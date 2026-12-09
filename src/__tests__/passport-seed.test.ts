import { describe, expect, it, jest } from '@jest/globals';

import { sha256Hex } from '../domain/sha256';

// No @types/node in this project, so node's own modules come in through jest.requireActual.
const { spawnSync } = jest.requireActual('node:child_process') as { spawnSync: (cmd: string, args: string[], o: object) => { stdout: string } };
const seedModule = `${process.cwd()}/scripts/seed/passport.mjs`;

// The seed is plain Node (scripts/seed/passport.mjs); it is run in a child process and read as JSON.
const build = (seed: string, nowIso: string) =>
  JSON.parse(
    spawnSync(
      'node',
      ['--input-type=module', '-e', `import { buildPassport } from ${JSON.stringify(seedModule)}; console.log(JSON.stringify(buildPassport({ seed: process.argv[1], now: Date.parse(process.argv[2]) })));`, seed, nowIso],
      { encoding: 'utf8' },
    ).stdout,
  ) as {
    hunts: Record<string, { sharingMode: string; startDate: string; endDate: string; active: boolean }>;
    booths: Record<string, { codeHash: string; huntIds: string[] }>;
    codes: { id: string; code: string; qrPayload: string; codeHash: string }[];
  };

describe('passport seed', () => {
  const seeded = build('mbc-passport-test', '2026-10-26T15:00:00Z');

  it('--seed mbc-passport-test gives the raw codes ticket 01 recorded for the first three booths', () => {
    expect(seeded.codes.slice(0, 3).map((c) => c.code)).toEqual(['FB74-CT6R-WCM6-NAQH', 'PRYU-DAZU-BUDZ-QDQA', '3VLN-MZPH-86AC-WBZS']);
    expect(seeded.booths[seeded.codes[0].id].codeHash).toBe('8820fb6c2904d26a40546c41b6bed6ce44886190596781882883228bbff38047');
  });

  it('every booth stores the SHA-256 of its raw code, and the QR text is MBCB1: plus the code', () => {
    for (const c of seeded.codes) {
      expect(seeded.booths[c.id].codeHash).toBe(sha256Hex(c.code));
      expect(c.qrPayload).toBe(`MBCB1:${c.code}`);
    }
  });

  it('has an internal hunt and a booths hunt, both active, sharing some booths', () => {
    expect(Object.values(seeded.hunts).map((h) => h.sharingMode).sort()).toEqual(['booths', 'internal']);
    expect(Object.values(seeded.hunts).every((h) => h.active)).toBe(true);
    expect(Object.values(seeded.booths).some((b) => b.huntIds.length === 2)).toBe(true);
  });

  it('the scanning window is open around now', () => {
    const now = Date.parse('2026-10-26T15:00:00Z');
    for (const h of Object.values(seeded.hunts)) {
      expect(Date.parse(h.startDate)).toBeLessThan(now);
      expect(Date.parse(h.endDate)).toBeGreaterThan(now);
    }
  });
});
