// Usage: node scripts/screenshot-media.mjs [baseUrl]. Needs the web build and the seeded emulators running
// (dev-notes/sandbox-setup.md section 6). Shoots the Media archive (newest year, an older year, search) in light, dark and 200% text.
// vimeo.com is blocked in the sandbox, so the browser never reaches it: requests are aborted and the cards show the placeholder.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
// [name, tab to click first, text to type, wait for, viewport height]
const pages = [
  ['media', null, null, "Executive Director's Address", 1200],
  ['media-2023', '2023', null, 'Executive Director Address', 1300],
  ['media-search', 'Search', 'williams', "President's Address", 1000],
];
const looks = [
  ['light', '', 'light', 1],
  ['dark', '', 'dark', 1],
  ['fs200-light', '?fs=2', 'light', 3],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [name, tab, typed, waitFor, height] of pages) {
  for (const [suffix, query, colorScheme, tall] of looks) {
    const page = await browser.newPage({ viewport: { width: 390, height: height * tall }, colorScheme });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/vimeo/, (r) => r.abort());
    await page.goto(`${base}/media${query}`, { waitUntil: 'load', timeout: 120000 });
    await page.getByText('Audio & Video Archive', { exact: true }).first().waitFor({ timeout: 30000 });
    if (tab) await page.getByRole('tab', { name: tab }).click();
    if (typed) await page.getByLabel('Search the archive').fill(typed);
    await page.getByText(waitFor).first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `screenshots/${name}-${suffix}.png` });
    if (errors.length) console.error(name, suffix, 'errors:', errors);
    await page.close();
  }
}
await browser.close();
