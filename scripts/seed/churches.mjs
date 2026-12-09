/**
 * The `churches` collection, from the church directory CSV (scripts/seed/church-list.csv, a copy of mbc-app's
 * dev-notes/church-list.csv). Doc id = "Organization ID"; shape { orgId, name, city, active: true }, exactly what
 * mbc-app's import-churches script writes for a new church.
 */
import { readFileSync } from 'node:fs';

/** Minimal CSV reader: quoted fields, "" for a quote, a leading BOM. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((f) => f !== '')) rows.push(row);
  return rows;
}

export function buildChurches(csvText = readFileSync(new URL('./church-list.csv', import.meta.url), 'utf8')) {
  const [header, ...rows] = parseCsv(csvText);
  const col = (n) => header.map((h) => h.trim()).indexOf(n);
  const [iName, iCity, iId] = ['Organization Name', 'Organization Physical City', 'Organization ID'].map(col);
  if ([iName, iCity, iId].includes(-1)) throw new Error('church-list.csv: expected Organization Name, Organization Physical City, Organization ID');
  const out = {};
  for (const r of rows) {
    const orgId = r[iId].trim();
    if (!/^\d+$/.test(orgId)) throw new Error(`church-list.csv: bad id "${orgId}"`);
    out[orgId] = { orgId, name: r[iName].trim(), city: r[iCity].trim(), active: true };
  }
  return out;
}

/**
 * One `baptismTotals` doc, exactly the shape firestore.rules requires (orgId, year, total, updateCount, lastUpdatedAt,
 * lastUpdateId; id "{orgId}_{year}"), for First Baptist Church Adrian. Its last update was 3 days ago, so the app's
 * "Recent update received" warning shows for that church.
 */
export function buildBaptismTotals(now = Date.now()) {
  const orgId = '9001845';
  const year = new Date(now).getUTCFullYear();
  return {
    [`${orgId}_${year}`]: { orgId, year, total: 12, updateCount: 2, lastUpdatedAt: now - 3 * 86_400_000, lastUpdateId: 'seed-baptism-update-2' },
  };
}
