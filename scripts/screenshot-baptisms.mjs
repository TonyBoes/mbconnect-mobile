// Usage: node scripts/screenshot-baptisms.mjs [baseUrl]. Needs the web build and the seeded emulators running
// (dev-notes/sandbox-setup.md section 6). Shoots the MB Baptisms form (church picked, recent-update warning, filled in)
// and the Church Information modal: light, dark and 200% text.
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
  await page.goto(`${base}/baptisms${fs}`, { waitUntil: 'load', timeout: 120000 });
  await page.getByText('Tap to provide church information').first().waitFor({ timeout: 30000 });
  await page.screenshot({ path: `screenshots/baptisms-empty-${tag}.png` });
  await page.getByText('Tap to provide church information').first().click();
  await page.getByPlaceholder('Search for your church').fill('first baptist adrian');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `screenshots/baptisms-picker-${tag}.png` });
  await page.getByText('First Baptist Church Adrian').first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `screenshots/baptisms-picker-chosen-${tag}.png` });
  await page.getByText('Confirm', { exact: true }).click();
  await page.getByText('Recent update received').waitFor({ timeout: 20000 });
  await page.getByLabel('Your name').fill('Pat Lee');
  await page.getByLabel('Baptism Amount').fill('0');
  await page.getByText('These baptisms are new.').click();
  await page.waitForTimeout(300);
  // the whole form, not just the first screenful
  await page.setViewportSize({ width: 390, height: fs ? 3000 : 1500 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `screenshots/baptisms-form-${tag}.png` });
  if (errors.length) console.error(tag, 'errors:', errors);
  await page.close();
}
await browser.close();
