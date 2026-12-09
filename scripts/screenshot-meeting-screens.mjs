// Usage: node scripts/screenshot-meeting-screens.mjs [baseUrl]. Needs the web build running (no emulators: the data is bundled).
// Shoots Schedule (Annual Meeting, Pastors' Conf., search), Events (Attendees, Committees, Past), Speakers and Sponsors in
// light and dark, plus Schedule and Events at 200% text. The clock is fixed to Oct 25 2026 so Events has upcoming items.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://127.0.0.1:8348';
mkdirSync('screenshots', { recursive: true });
// [name, path, steps (click text / type into search), wait for, viewport height, also at 200%]
const pages = [
  ['schedule-am', '/schedule', [], 'Provisional Program', 1700, true],
  ['schedule-pc', '/schedule', [['click', "Pastors' Conf."]], 'Monday Morning', 1100, false],
  ['schedule-search', '/schedule', [['click', 'Search'], ['type', 'worship']], 'Annual Meeting', 1100, false],
  ['events-attendees', '/events', [], 'Pastors’ Conference', 1700, true],
  ['events-committees', '/events', [['click', 'Committees']], 'working meetings', 1100, false],
  ['events-past', '/events', [['click', 'Past']], 'One Great Day', 900, false],
  ['speakers', '/speakers', [], 'Robert Smith, Jr.', 1700, false],
  ['sponsors', '/sponsors', [], 'Bethlehem Christian Academy', 1700, false],
];
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const [name, path, steps, waitFor, height, big] of pages) {
  for (const [suffix, query, colorScheme, tall] of [['light', '', 'light', 1], ['dark', '', 'dark', 1], ['fs200-light', '?fs=2', 'light', 3]]) {
    if (suffix.startsWith('fs200') && !big) continue;
    const page = await browser.newPage({ viewport: { width: 390, height: height * tall }, colorScheme });
    await page.clock.setFixedTime(new Date('2026-10-25T10:00:00'));
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(base + path + query, { waitUntil: 'load', timeout: 120000 });
    await page.getByLabel('Back').first().waitFor({ timeout: 60000 });
    for (const [kind, arg] of steps) {
      if (kind === 'click') await page.getByText(arg, { exact: true }).first().click();
      else await page.getByLabel('Search the schedule').fill(arg);
    }
    await page.getByText(waitFor).first().waitFor({ timeout: 30000 }).catch(() => errors.push('never saw ' + waitFor));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `screenshots/${name}-${suffix}.png` });
    if (errors.length) console.error(name, suffix, 'errors:', errors);
    await page.close();
  }
}
await browser.close();
