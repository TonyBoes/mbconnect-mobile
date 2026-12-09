#!/usr/bin/env node
/**
 * Seeds the Firestore emulator (project demo-mbc) with flags, alerts, menu buttons, bulletins, media, news categories, news and
 * calendar events, through the emulator's REST API. No admin SDK, no credentials: the `Bearer owner` header makes
 * the emulator skip the security rules. Only the fixed ids below are written, so a rerun overwrites them.
 *
 * It also writes two Booth Passport hunts and their booths (scanning open around now). Booth codes come from
 * `--seed` (default `mbc-passport-test`, so they are always the same); the raw codes are written to
 * screenshots/booth-codes.csv (gitignored) for typing into the app.
 *
 * Usage (FIRESTORE_EMULATOR_HOST is required, e.g. 127.0.0.1:8349):
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8349 node scripts/seed/seed.mjs [--dry-run] [--set-mode auto|meeting|yearRound] [--seed text] [--only passport]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAlerts, buildBulletins, buildFlags, buildMedia, buildMenuButtons } from './app-content.mjs';
import { buildBaptismTotals, buildChurches } from './churches.mjs';
import { buildPassport, codesCsv } from './passport.mjs';
import { buildCalendar, buildNews, buildNewsCategories } from './content.mjs';

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host) {
  console.error(
    'Refusing to run: FIRESTORE_EMULATOR_HOST is not set (for example 127.0.0.1:8349).\n' +
      'This seed is test data and only ever goes to the emulator.'
  );
  process.exit(1);
}

const PROJECT_ID = 'demo-mbc';
const TIME_FIELDS = new Set(['publishAt', 'expiresAt', 'start', 'end', 'lastUpdatedAt']);

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const modeAt = args.indexOf('--set-mode');
const mode = modeAt >= 0 ? args[modeAt + 1] : undefined;
if (modeAt >= 0 && !['auto', 'meeting', 'yearRound'].includes(mode)) {
  console.error('--set-mode needs auto, meeting or yearRound');
  process.exit(1);
}

/** Firestore REST value encoding. Time fields hold epoch ms in the builders and become timestamps. */
function encode(value, key) {
  if (TIME_FIELDS.has(key)) return { timestampValue: new Date(value).toISOString() };
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map((v) => encode(v, key)) } };
  if (typeof value === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v, k)])) } };
  throw new Error(`cannot encode ${key}: ${typeof value}`);
}
const toFields = (doc) => ({ fields: Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, encode(v, k)])) });

const seedAt = args.indexOf('--seed');
const passportSeed = seedAt >= 0 ? args[seedAt + 1] : 'mbc-passport-test';
if (!passportSeed) {
  console.error('--seed needs a text');
  process.exit(1);
}
const now = Date.now();
const passport = buildPassport({ seed: passportSeed, now });
const flags = buildFlags();
if (mode) flags.current.appMode = mode;
const onlyPassport = args.includes('--only') && args[args.indexOf('--only') + 1] === 'passport';
const fullPlan = [
  ['flags', flags],
  ['alerts', buildAlerts()],
  ['menuButtons', buildMenuButtons()],
  ['bulletins', buildBulletins()],
  ['media', buildMedia()],
  ['newsCategories', buildNewsCategories()],
  ['news', buildNews(now)],
  ['calendarEvents', buildCalendar(now)],
  ['baptismTotals', buildBaptismTotals(now)],
  ['hunts', passport.hunts],
  ['booths', passport.booths]
];
// `--only passport` writes just the hunts and booths, leaving flags, news and the rest as they are.
const plan = onlyPassport ? fullPlan.filter(([col]) => col === 'hunts' || col === 'booths') : fullPlan;

const churches = onlyPassport ? {} : buildChurches();
const CHURCH_BATCH = 500; // Firestore's limit per commit

if (dryRun) {
  console.log(`[DRY RUN] emulator ${host}, project ${PROJECT_ID}`);
  for (const [col, docs] of plan) for (const [id, d] of Object.entries(docs)) console.log(`  ${col}/${id} - "${d.title ?? d.label ?? d.name ?? ''}"`);
  const ids = Object.keys(churches);
  for (const id of ids.slice(0, 3)) console.log(`  churches/${id} - "${churches[id].name}"`);
  console.log(`  ...churches: ${ids.length} docs in batches of ${CHURCH_BATCH}`);
  process.exit(0);
}

const codesFile = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'screenshots', 'booth-codes.csv');
mkdirSync(path.dirname(codesFile), { recursive: true });
writeFileSync(codesFile, codesCsv(passport.codes));
console.log(`Booth codes (seed "${passportSeed}") written to ${codesFile}`);

console.log(`Writing to the emulator at ${host}, project ${PROJECT_ID}...`);
for (const [col, docs] of plan) {
  for (const [id, d] of Object.entries(docs)) {
    // PATCH without an update mask creates the document or replaces it whole: idempotent.
    const url = `http://${host}/v1/projects/${PROJECT_ID}/databases/(default)/documents/${col}/${encodeURIComponent(id)}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify(toFields(d))
    });
    if (!res.ok) {
      console.error(`FAILED ${col}/${id}: ${res.status} ${await res.text()}`);
      process.exit(1);
    }
  }
  console.log(`  ${col}: ${Object.keys(docs).length} docs`);
}

// The church list is ~1,700 docs: written in batched commits instead of one request each.
const dbPath = `projects/${PROJECT_ID}/databases/(default)/documents`;
const churchDocs = Object.values(churches);
for (let i = 0; i < churchDocs.length; i += CHURCH_BATCH) {
  const writes = churchDocs.slice(i, i + CHURCH_BATCH).map((d) => ({ update: { name: `${dbPath}/churches/${d.orgId}`, ...toFields(d) } }));
  const res = await fetch(`http://${host}/v1/${dbPath.replace('/documents', '')}/documents:commit`, {
    method: 'POST',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes })
  });
  if (!res.ok) {
    console.error(`FAILED churches batch at ${i}: ${res.status} ${await res.text()}`);
    process.exit(1);
  }
}
console.log(`  churches: ${churchDocs.length} docs`);
