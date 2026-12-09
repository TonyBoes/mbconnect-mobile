import { describe, expect, it, jest } from '@jest/globals';

// No @types/node in this project, so node's own modules come in through jest.requireActual.
const { spawnSync } = jest.requireActual('node:child_process') as { spawnSync: (cmd: string, args: string[], o: object) => { status: number | null; stdout: string; stderr: string } };

const script = `${process.cwd()}/scripts/seed/seed.mjs`;
const run = (env: Record<string, string>, args: string[] = []) =>
  spawnSync(process.execPath, [script, ...args], {
    env: { PATH: process.env.PATH ?? '', ...env },
    encoding: 'utf8',
  });

describe('seed script', () => {
  it('refuses to run unless the emulator host is set', () => {
    const r = run({});
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/FIRESTORE_EMULATOR_HOST/);
  });

  it('refuses even with credentials for a real project set', () => {
    const r = run({ GOOGLE_APPLICATION_CREDENTIALS: '/nowhere.json' });
    expect(r.status).toBe(1);
  });

  it('plans fixed document ids (dry run, no writes)', () => {
    const r = run({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:1' }, ['--dry-run']);
    expect(r.status).toBe(0);
    for (const id of ['flags/current', 'bulletins/seed-bulletin-1', 'media/seed-media-2023-am-1', 'alerts/seed-alert-1', 'menuButtons/seed-menu-1', 'newsCategories/news', 'news/seed-news-01', 'calendarEvents/seed-cal-training']) {
      expect(r.stdout).toContain(id);
    }
  });

  it('plans the church list from the CSV: 1,691 churches, written in batches of 500', () => {
    const r = run({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:1' }, ['--dry-run']);
    expect(r.stdout).toMatch(/churches\/\d+ - "[^"]+"/);
    expect(r.stdout).toContain('churches: 1691 docs in batches of 500');
  });

  it('plans one baptismTotals doc, for a listed church, id {orgId}_{year}', () => {
    const r = run({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:1' }, ['--dry-run']);
    expect(r.stdout).toContain(`baptismTotals/9001845_${new Date().getUTCFullYear()}`);
  });
});
