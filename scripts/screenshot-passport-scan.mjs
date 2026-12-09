// Usage: node scripts/screenshot-passport-scan.mjs [baseUrl]. Needs the web build and the seeded emulators running.
// Shoots the scan screen with the Already visited and Not recognised dialogs open (no scan is recorded, so nothing is queued to send): light, dark, 200% text. It seeds the phone's saved
// passport record straight into the page (localStorage) from the emulator's hunts and booths, so nothing is written
// to the emulators and no sign-in happens.
import { mkdirSync, readFileSync } from 'node:fs';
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
const csv = readFileSync('screenshots/booth-codes.csv', 'utf8').split('\n').slice(1).filter(Boolean).map((l) => l.match(/^([^,]+),"?[^,"]*"?,([^,]+),/));
const codeOf = (id) => csv.find((m) => m && m[1] === id)[2];
const json = record({ [internal.id]: run(internal, 6) });
const visitedId = Object.keys(JSON.parse(json).hunts[internal.id].visits)[0];

mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [tag, fs, scheme] of [['light', '', 'light'], ['dark', '', 'dark'], ['fs200-light', '?fs=2', 'light'], ['fs200-dark', '?fs=2', 'dark']]) {
  for (const [name, typed, title] of [['already-visited', codeOf(visitedId), 'Already visited'], ['not-recognised', 'ZZZZ-ZZZZ-ZZZZ-ZZZZ', 'Not recognised']]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
    await page.addInitScript((j) => localStorage.setItem('passport.state.v2', j), json);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/passport/hunt/${internal.id}/scan${fs}`, { waitUntil: 'load', timeout: 120000 });
    await page.getByLabel('Booth code').fill(typed);
    await page.getByRole('button', { name: 'Submit' }).click();
    await page.getByText(title, { exact: true }).waitFor({ timeout: 30000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `screenshots/passport-scan-${name}-${tag}.png` });
    if (errors.length) console.error(tag, name, 'errors:', errors);
    await page.close();
  }
}
await browser.close();
