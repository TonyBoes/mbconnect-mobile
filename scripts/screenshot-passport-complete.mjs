// Usage: node scripts/screenshot-passport-complete.mjs [baseUrl]. Needs the web build and the seeded emulators running.
// Shoots the completion screen for a finished run (seeded into localStorage; nothing is written to the emulators): light, dark, 200% text.
// Shoots the scan screen with the Already visited and Not recognised dialogs open (no scan is recorded, so nothing is queued to send): light, dark, 200% text. It seeds the phone's saved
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
  // A 13-booth finish (the prize QR's typical size): pad with made-up booths carrying 20-character auto-style ids.
  for (let i = mine.length; i < 13; i++) mine.push({ id: `Zq${String(i).padStart(2, '0')}xK9mTr4LvNc2WbEa`, name: `Extra booth ${i}`, huntIds: [hunt.id] });
  const visits = Object.fromEntries(mine.slice(0, complete ? mine.length : visitCount).map((b, i) => [b.id, when(60 - i)]));
  return { hunt, booths: mine, startedAt: when(120), visits, completedAt: complete ? when(1) : null, tier: null, shareConsent: hunt.sharingMode === 'booths' };
};
const internal = hunts.find((h) => h.sharingMode === 'internal');
const sharing = hunts.find((h) => h.sharingMode === 'booths');
const record = (cases) => JSON.stringify({ version: 2, uid: 'shot-uid', attendee: { name: 'Pat Lee', email: 'pat@example.org', churchName: 'First Baptist Church', churchCity: 'Adrian', churchOrgId: null }, availableHunts: hunts, hunts: cases, outbox: [] });
const json = record({ [internal.id]: run(internal, 0, true) });
mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [tag, fs, scheme] of [['light', '', 'light'], ['dark', '', 'dark'], ['fs200-light', '?fs=2', 'light'], ['fs200-dark', '?fs=2', 'dark']]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
  await page.addInitScript((j) => localStorage.setItem('passport.state.v2', j), json);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/passport/hunt/${internal.id}/complete${fs}`, { waitUntil: 'load', timeout: 120000 });
  await page.getByText("You've completed the hunt!").waitFor({ timeout: 30000 }).catch(async (e) => { console.error(page.url(), errors, (await page.innerText('body')).slice(0, 400)); throw e; });
  await page.getByLabel("Completion code").waitFor({ timeout: 30000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `screenshots/passport-complete-${tag}.png`, fullPage: true });
  if (errors.length) console.error(tag, 'errors:', errors);
  await page.close();
}
await browser.close();
