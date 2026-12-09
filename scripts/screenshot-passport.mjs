// Usage: node scripts/screenshot-passport.mjs [baseUrl]. Needs the web build and the seeded emulators running
// (hunts seeded with `--only passport`, meeting mode on). Shoots the Home tile, the hub, and a hunt's details and
// sign-up (internal and booths hunts, filled in but never started, so no run is written): light, dark, 200% text.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [tag, fs, scheme] of [['light', '', 'light'], ['dark', '', 'dark'], ['fs200-light', '?fs=2', 'light'], ['fs200-dark', '?fs=2', 'dark']]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const full = async (name) => {
    await page.setViewportSize({ width: 390, height: fs ? 4000 : 1800 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `screenshots/passport-${name}-${tag}.png` });
    await page.setViewportSize({ width: 390, height: 844 });
  };
  await page.goto(`${base}/${fs}`, { waitUntil: 'load', timeout: 120000 });
  await page.getByText('Scavenger Hunts', { exact: true }).first().waitFor({ timeout: 30000 });
  await full('home-tile');
  await page.goto(`${base}/passport${fs}`, { waitUntil: 'load', timeout: 120000 });
  await page.getByText('Join a hunt, win prizes').waitFor({ timeout: 30000 });
  await full('hub');
  await page.getByText('Available', { exact: true }).waitFor();
  await page.getByRole('button', { name: /Exhibitor/ }).first().click();
  await page.getByText('Sign Up for This Hunt').waitFor({ timeout: 30000 });
  await full('hunt');
  await page.getByText('Tap to provide church information').click();
  await page.getByText('Manual Entry').click().catch(() => {});
  await page.getByLabel('Church name', { exact: true }).fill('first baptist church');
  await page.getByLabel('City', { exact: true }).fill('adrian');
  await page.getByText('Confirm', { exact: true }).click();
  await page.getByLabel('Full name', { exact: true }).fill('Pat Lee');
  await page.getByLabel('Email', { exact: true }).fill('pat@');
  await page.getByLabel('Email', { exact: true }).blur();
  await full('hunt-filled');
  if (errors.length) console.error(tag, 'errors:', errors);
  await page.close();
}
await browser.close();
