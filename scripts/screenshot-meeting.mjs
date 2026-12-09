// Usage: node scripts/screenshot-meeting.mjs [baseUrl]. Needs the web build and the seeded emulators running with appMode = meeting
// (dev-notes/sandbox-setup.md section 6). Shoots the meeting Home banner slide and a sponsor slide in light, dark and 200% text.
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
  // reducedMotion: the carousel must not autoplay while we shoot the banner slide.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + '/' + query, { waitUntil: 'load', timeout: 120000 });
  await page.getByText('Sponsors', { exact: true }).first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `screenshots/meeting-banner-${suffix}.png` });
  await page.getByTestId('carousel-list').evaluate((el) => { el.scrollLeft = el.clientWidth * 3; });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `screenshots/meeting-sponsor-${suffix}.png` });
  if (suffix === 'light') {
    await page.evaluate(() => {
      for (const el of document.querySelectorAll('*')) if (el.scrollHeight > el.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight;
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `screenshots/meeting-scrolled-${suffix}.png` });
  }
  if (errors.length) console.error(suffix, 'errors:', errors);
  await page.close();
}
await browser.close();
