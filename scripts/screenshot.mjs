// Usage: node scripts/screenshot.mjs [url] [name]. Needs the web build running (see docs/agents/project.md).
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const url = process.argv[2] ?? 'http://127.0.0.1:8348/';
const name = process.argv[3] ?? 'home';
mkdirSync('screenshots', { recursive: true });

const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const colorScheme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000); // networkidle never comes with live Firestore listeners
  await page.screenshot({ path: `screenshots/${name}-${colorScheme}.png` });
  if (errors.length) console.error('page errors:', errors);
  await page.close();
}
await browser.close();
