// Usage: node scripts/screenshot-passport-run.mjs [baseUrl]. Needs the web build and the seeded emulators running.
// Shoots a hunt in progress, a booth page and the edit form: light, dark, 200% text. It seeds the phone's saved
// passport record straight into the page (localStorage) from the emulator's hunts and booths, so nothing is written
// to the emulators and no sign-in happens.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
const fs8 = 'http://127.0.0.1:8349/v1/projects/demo-mbc/databases/(default)/documents';
const decode = (v) => {
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(decode);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, decode(x)]));
  return undefined;
};
const docs = async (c) => ((await (await fetch(`${fs8}/${c}?pageSize=100`)).json()).documents ?? []).map((d) => ({ id: d.name.split('/').pop(), ...Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, decode(v)])) }));
const hunts = await docs('hunts');
const booths = await docs('booths');
const when = (m) => new Date(Date.now() - m * 60000).toISOString();
const run = (hunt, visitCount, complete) => {
  const mine = booths.filter((b) => b.huntIds?.includes(hunt.id)).sort((a, b) => a.name.localeCompare(b.name));
  const visits = Object.fromEntries(mine.slice(0, complete ? mine.length : visitCount).map((b, i) => [b.id, when(60 - i)]));
  return { hunt, booths: mine, startedAt: when(120), visits, completedAt: complete ? when(1) : null, tier: null, shareConsent: hunt.sharingMode === 'booths' };
};
const internal = hunts.find((h) => h.sharingMode === 'internal');
const sharing = hunts.find((h) => h.sharingMode === 'booths');
const record = (cases) => JSON.stringify({ version: 2, uid: 'shot-uid', attendee: { name: 'Pat Lee', email: 'pat@example.org', churchName: 'First Baptist Church', churchCity: 'Adrian', churchOrgId: null }, availableHunts: hunts, hunts: cases, outbox: [] });
const scenarios = {
  progress: record({ [internal.id]: run(internal, 6) }),
  complete: record({ [sharing.id]: run(sharing, 0, true) }),
};

mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [tag, fs, scheme] of [['light', '', 'light'], ['dark', '', 'dark'], ['fs200-light', '?fs=2', 'light'], ['fs200-dark', '?fs=2', 'dark']]) {
  for (const [scenario, json] of Object.entries(scenarios)) {
    const huntId = scenario === 'progress' ? internal.id : sharing.id;
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
    await page.addInitScript((j) => localStorage.setItem('passport.state.v2', j), json);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const full = async (name) => {
      await page.setViewportSize({ width: 390, height: fs ? 7000 : 2600 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `screenshots/passport-run-${scenario}-${name}-${tag}.png` });
      await page.setViewportSize({ width: 390, height: 844 });
    };
    await page.goto(`${base}/passport/hunt/${huntId}${fs}`, { waitUntil: 'load', timeout: 120000 });
    await page.getByText('Your information', { exact: true }).waitFor({ timeout: 30000 });
    await full('hunt');
    if (scenario === 'progress') {
      await page.getByRole('button', { name: 'About this hunt' }).click();
      await page.getByRole('button', { name: 'Edit your information' }).click();
      await full('hunt-edit');
      await page.getByRole('button', { name: /^MBC Women/ }).click();
      await page.getByText('Visited', { exact: true }).waitFor({ timeout: 15000 });
      await full('booth-visited');
      await page.goBack();
      await page.getByRole('button', { name: /^Missouri Baptist Disaster Relief/ }).click();
      await page.getByText('Not visited yet').waitFor({ timeout: 15000 });
      await full('booth-other');
    }
    if (errors.length) console.error(tag, scenario, 'errors:', errors);
    await page.close();
  }
}
await browser.close();
