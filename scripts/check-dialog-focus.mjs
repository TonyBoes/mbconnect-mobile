// Usage: node scripts/check-dialog-focus.mjs [baseUrl]. Needs the web build (port 8348) and the emulators in meeting mode (`flags/current.appMode`), since the passport runs only then.
// Opens the Not recognised dialog on the Passport scan screen and checks, in Chromium: focus moves into the dialog,
// Tab and Shift+Tab stay inside it, and focus returns to the Submit button that opened it. Exits 1 on failure.
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
const hunt = { id: 'h1', name: 'Hunt', sharingMode: 'internal' };
const record = JSON.stringify({ version: 2, uid: 'check-uid', attendee: { name: 'Pat Lee', email: 'pat@example.org', churchName: 'First Baptist Church', churchCity: 'Adrian', churchOrgId: null }, availableHunts: [hunt], hunts: { h1: { hunt, booths: [], startedAt: new Date().toISOString(), visits: {}, completedAt: null, tier: null, shareConsent: false } }, outbox: [] });

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.addInitScript((j) => localStorage.setItem('passport.state.v2', j), record);
await page.goto(`${base}/passport/hunt/h1/scan`, { waitUntil: 'load', timeout: 120000 });
await page.waitForTimeout(1000);
await page.getByLabel('Booth code').fill('ZZZZ-ZZZZ-ZZZZ-ZZZZ');
const submit = page.getByRole('button', { name: 'Submit' });
await submit.focus();
await submit.press('Enter');
await page.getByText('Not recognised', { exact: true }).waitFor({ timeout: 30000 });
await page.waitForTimeout(500);

const inDialog = () => page.evaluate(() => !!document.activeElement?.closest('[role="alertdialog"]'));
const label = () => page.evaluate(() => document.activeElement?.textContent || document.activeElement?.tagName);
const fails = [];
const expect = (ok, what) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) fails.push(what); };

expect(await inDialog(), `focus is inside the dialog on open (on: ${await label()})`);
let allIn = true;
for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); allIn &&= await inDialog(); }
expect(allIn, 'Tab x6 stays inside the dialog');
allIn = true;
for (let i = 0; i < 6; i++) { await page.keyboard.press('Shift+Tab'); allIn &&= await inDialog(); }
expect(allIn, 'Shift+Tab x6 stays inside the dialog');

await page.getByRole('button', { name: 'Scan again' }).first().click();
await page.getByText('Not recognised', { exact: true }).waitFor({ state: 'detached', timeout: 10000 });
await page.waitForTimeout(300);
const back = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent);
expect(/Submit/.test(back ?? ''), `focus returns to the Submit button on close (on: ${back})`);
await browser.close();
process.exit(fails.length ? 1 : 0);
