// Usage: node scripts/screenshot-alerts.mjs [baseUrl]. Needs the web build and the seeded emulators running
// (dev-notes/sandbox-setup.md section 6). Shoots Home with the unread banner and the Alerts tab: light, dark and 200% text.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
const shots = [
  ['alerts-home-banner-light', '/', 'light', 844, 'You have'],
  ['alerts-home-banner-dark', '/', 'dark', 844, 'You have'],
  ['alerts-light', '/alerts', 'light', 1900, 'Severe weather'],
  ['alerts-dark', '/alerts', 'dark', 1900, 'Severe weather'],
  ['alerts-fs200-light', '/alerts?fs=2', 'light', 4200, 'Severe weather'],
  ['alerts-fs200-dark', '/alerts?fs=2', 'dark', 4200, 'Severe weather'],
  ['alerts-home-banner-fs200-light', '/?fs=2', 'light', 844, 'You have'],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [name, path, colorScheme, height, waitFor] of shots) {
  const page = await browser.newPage({ viewport: { width: 390, height }, colorScheme });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + path, { waitUntil: 'load', timeout: 120000 });
  await page.getByText(waitFor).first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `screenshots/${name}.png` });
  if (errors.length) console.error(name, 'errors:', errors);
  await page.close();
}
await browser.close();
