// Usage: node scripts/screenshot-dev.mjs [baseUrl]. Needs the web build running. Shoots the dev primitives page
// (light, dark, 200% text) and the tab bar on Home (light, dark) into screenshots/.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
const shots = [
  ['dev-light', '/dev', 'light', 2600],
  ['dev-dark', '/dev', 'dark', 2600],
  ['dev-fs200-light', '/dev?fs=2', 'light', 4200],
  ['dev-fs200-dark', '/dev?fs=2', 'dark', 4200],
  ['tabbar-light', '/', 'light', 844],
  ['tabbar-dark', '/', 'dark', 844],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [name, path, colorScheme, height] of shots) {
  const page = await browser.newPage({ viewport: { width: 390, height }, colorScheme });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + path, { waitUntil: 'networkidle', timeout: 120000 });
  await page.screenshot({ path: `screenshots/${name}.png` });
  if (errors.length) console.error(name, 'errors:', errors);
  await page.close();
}
await browser.close();
