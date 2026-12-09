// Usage: node scripts/screenshot-home.mjs [baseUrl]. Needs the web build and the seeded emulators running
// (dev-notes/sandbox-setup.md section 6). Shoots the year-round Home, top and scrolled to the end, in light, dark and 200% text.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
const looks = [
  ['light', '', 'light'],
  ['dark', '', 'dark'],
  ['fs200-light', '?fs=2', 'light'],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [suffix, query, colorScheme] of looks) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + '/' + query, { waitUntil: 'load', timeout: 120000 });
  await page.getByText('All News', { exact: true }).first().waitFor({ timeout: 30000 });
  await page.getByText('Camp', { exact: true }).first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `screenshots/home-${suffix}.png` });
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) if (el.scrollHeight > el.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `screenshots/home-scrolled-${suffix}.png` });
  if (errors.length) console.error(suffix, 'errors:', errors);
  await page.close();
}
await browser.close();
