// Usage: node scripts/offline-check.mjs online|offline [baseUrl]
// Needs the web build (Metro on 8348). `online` also needs the seeded emulators (dev-notes/sandbox-setup.md section 6).
//   online : loads the app once, then reports the dev read counter for a cold start and for a background/resume.
//   offline: run after stopping the emulators. Reloads the app with the same browser profile (so the same
//            localStorage cache) and shoots Home, Alerts, News and Calendar. Screenshots land in screenshots/offline-*.png.
//   AGE_HOURS=2 (offline only) first ages the saved copies by that many hours, as after a day away.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const phase = process.argv[2];
const base = process.argv[3] ?? 'http://127.0.0.1:8348';
const profile = process.env.PROFILE_DIR ?? '/tmp/mbc-offline-profile';
mkdirSync('screenshots', { recursive: true });

const ctx = await chromium.launchPersistentContext(profile, {
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox'],
  viewport: { width: 390, height: 844 },
});
const page = ctx.pages()[0] ?? (await ctx.newPage());
const logs = [];
page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`${m.type()}: ${m.text().slice(0, 200)}`));

const reads = () => page.evaluate(() => globalThis.__mbcReads());
const setVisible = (visible) =>
  page.evaluate((v) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'visible' : 'hidden') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, visible);

if (phase === 'online') {
  await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(8000); // flags, alerts, news (3 listeners) and the two one-shot fetches have answered
  console.log('cold start (Home)', JSON.stringify(await reads()));
  await page.evaluate(() => globalThis.__mbcReadsReset());
  await setVisible(false);
  await page.waitForTimeout(500);
  await setVisible(true);
  await page.waitForTimeout(6000);
  console.log('resume (menu and calendar still fresh)', JSON.stringify(await reads()));
  await page.evaluate(() => globalThis.__mbcReadsReset());
  await page.goto(base + '/alerts', { waitUntil: 'load' });
  await page.waitForTimeout(500);
} else if (phase === 'offline') {
  // AGE_HOURS=2 makes every saved copy two hours old first: 2 is past the calendar's one-hour age.
  const age = Number(process.env.AGE_HOURS ?? 0);
  const tag = age ? `offline-aged${age}h` : 'offline-recent';
  if (age) {
    await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
    await page.evaluate((ms) => {
      for (const k of Object.keys(localStorage).filter((k) => k.startsWith('content.'))) {
        const v = JSON.parse(localStorage.getItem(k));
        localStorage.setItem(k, JSON.stringify({ ...v, fetchedAt: v.fetchedAt - ms }));
      }
    }, age * 3_600_000);
  }
  const shots = [
    [`${tag}-home`, '/', 'Showing', 844],
    [`${tag}-alerts`, '/alerts', 'Severe weather', 1100],
    [`${tag}-news`, '/news', 'Showing', 1100],
    [`${tag}-calendar`, '/calendar', 'Showing', 1100],
  ];
  for (const [name, path, waitFor, height] of shots) {
    await page.setViewportSize({ width: 390, height });
    await page.goto(base + path, { waitUntil: 'load', timeout: 120000 });
    await page.getByText(waitFor).first().waitFor({ timeout: 20000 }).catch(() => console.log(name, 'did not find text:', waitFor));
    await page.waitForTimeout(7000); // past the grace period, so the stale notice has had its chance to appear
    await page.screenshot({ path: `screenshots/${name}.png` });
    console.log(name, 'shot');
  }
}
console.log('console errors and warnings:', logs.length ? logs : 'none');
await ctx.close();
