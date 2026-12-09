// Usage: node scripts/screenshot-menu.mjs [baseUrl]. Needs the web build running (docs/agents/project.md).
// Opens the drawer by clicking the Menu tab, then shoots it: light, dark and 200% text. Also checks that the
// scrim closes it and that an item navigates.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
const shots = [
  ['menu-drawer-light', '/', 'light'],
  ['menu-drawer-dark', '/', 'dark'],
  ['menu-drawer-fs200-light', '/?fs=2', 'light'],
  ['menu-drawer-fs200-dark', '/?fs=2', 'dark'],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const open = async (page, path) => {
  await page.goto(base + path, { waitUntil: 'load', timeout: 120000 });
  await page.getByRole('tab', { name: 'Menu' }).first().waitFor({ timeout: 30000 });
  await page.getByRole('tab', { name: 'Menu' }).first().click();
  await page.getByText('News').first().waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(800);
};
for (const [name, path, colorScheme] of shots) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await open(page, path);
  console.log(name, 'url after Menu click:', page.url());
  await page.screenshot({ path: `screenshots/${name}.png` });
  if (name === 'menu-drawer-light') {
    await page.mouse.click(30, 400); // scrim, left of the drawer
    await page.waitForTimeout(800);
    console.log('drawer item on screen after scrim tap:', (await page.getByText('News').first().boundingBox()).x < 390);
    await open(page, path);
    await page.getByText('Calendar').first().click();
    await page.waitForTimeout(1000);
    console.log('after selecting Calendar:', page.url(), 'drawer item on screen:', (await page.getByText('Media').first().boundingBox()).x < 390);
    await page.screenshot({ path: 'screenshots/menu-placeholder-light.png' });
  }
  if (errors.length) console.error(name, 'errors:', errors);
  await page.close();
}
await browser.close();
