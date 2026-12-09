// Usage: node scripts/screenshot-news.mjs [baseUrl]. Needs the web build and the seeded emulators running
// (dev-notes/sandbox-setup.md section 6). Shoots News: Current, a category tab and a story detail, in light, dark and 200% text.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
// [name, path, tab to click first, wait for, viewport height]
const pages = [
  ['news-current', '/news', null, 'Seed news 01', 1900],
  ['news-category', '/news', 'Missions', 'Seed news 06', 1100],
  ['news-detail', '/news/seed-news-01', null, 'Seed news 01', 1100],
];
const looks = [
  ['light', '', 'light', 1],
  ['dark', '', 'dark', 1],
  ['fs200-light', '?fs=2', 'light', 3],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [name, path, tab, waitFor, height] of pages) {
  for (const [suffix, query, colorScheme, tall] of looks) {
    const page = await browser.newPage({ viewport: { width: 390, height: height * tall }, colorScheme });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(base + path + query, { waitUntil: 'load', timeout: 120000 });
    await page.getByText(waitFor).first().waitFor({ timeout: 30000 });
    if (tab) {
      await page.getByText(tab, { exact: true }).first().click();
      await page.getByText('Seed news 06').first().waitFor({ timeout: 30000 });
    }
    await page.waitForTimeout(800);
    await page.screenshot({ path: `screenshots/${name}-${suffix}.png` });
    if (errors.length) console.error(name, suffix, 'errors:', errors);
    await page.close();
  }
}
await browser.close();
