// The rules of the booth scavenger hunt, ported from mbc-app's passport.service.ts. Pure: every function takes the
// saved state and returns the next one (or the same object when nothing changed). No Firebase, no React, no I/O.
import { sha256Hex } from './sha256';

export type SharingMode = 'internal' | 'booths';
export interface PrizeTier { threshold: number; name: string; prize: string }

/** `hunts/{id}`, authored in the admin tool. */
export interface Hunt {
  id: string;
  name: string;
  description: string;
  instructions: string;
  prizeDescription: string;
  prizeTiers?: PrizeTier[];
  redemptionLocation: string;
  image?: string;
  /** Picture description (screen readers), from the dashboard. */
  imageAlt?: string;
  active: boolean;
  startDate?: string;
  endDate?: string;
  sharingMode: SharingMode;
  disclaimerInternal: string;
  disclaimerBooths: string;
}

/** `booths/{id}`. Only `codeHash` = SHA-256 of the raw code is stored. */
export interface Booth {
  id: string;
  name: string;
  description: string;
  location: string;
  image?: string;
  /** Picture description (screen readers), from the dashboard. */
  imageAlt?: string;
  codeHash: string;
  huntIds: string[];
}

/** `runs/{huntId}_{uid}`. */
export interface PassportRun {
  id: string;
  huntId: string;
  uid: string;
  name: string;
  email: string;
  churchName: string;
  churchCity: string;
  churchOrgId: string | null;
  shareConsent: boolean;
  startedAt: string;
  completedAt: string | null;
  tier: string | null;
  visitedCount: number;
  totalBooths: number;
}

/** `scans/{runId}_{boothId}`. */
export interface PassportScan {
  id: string;
  runId: string;
  huntId: string;
  boothId: string;
  uid: string;
  scannedAt: string;
}

/** A queued write. `docId` is deterministic so a resend overwrites itself. */
export interface OutboxItem {
  collection: 'runs' | 'scans';
  docId: string;
  data: PassportRun | PassportScan;
  attempts: number;
  lastAttemptAt: number | null;
}

export interface HuntProgress {
  /** The hunt as last published, pinned so an unpublished hunt never strands a run. */
  hunt: Hunt;
  booths: Booth[];
  startedAt: string;
  /** boothId to ISO time of the visit. */
  visits: Record<string, string>;
  completedAt: string | null;
  /** Tier name latched with `completedAt` (null: no tier reached). */
  tier: string | null;
  /** Per run, never global. Always false when the hunt's mode is 'internal'. */
  shareConsent: boolean;
}

export interface Attendee {
  name: string;
  email: string;
  churchName: string;
  churchCity: string;
  churchOrgId?: string | null;
}

export interface PassportLocalState {
  version: 2;
  uid: string | null;
  attendee: Attendee | null;
  /** Last-known published hunts, so the Home tile and start screen work offline. */
  availableHunts: Hunt[];
  /** Every run the attendee has started, keyed by hunt id. */
  hunts: Record<string, HuntProgress>;
  outbox: OutboxItem[];
}

export interface HuntView {
  hunt: Hunt;
  progress: HuntProgress;
  /** Booths counting toward this hunt, alphabetical. */
  booths: Booth[];
  totalBooths: number;
  visitedCount: number;
  isComplete: boolean;
  hasScanned: boolean;
  scanningOpen: boolean;
  tiers: PrizeTier[];
  currentTier: PrizeTier | null;
  nextTier: PrizeTier | null;
  /** A tier is reached and the hunt is not finished: the attendee may end it and claim that tier. */
  canClaim: boolean;
  shareConsent: boolean;
}

export type ScanResult =
  | { status: 'visited'; booth: Booth; completed: boolean }
  | { status: 'already-visited'; booth: Booth }
  /** The booth counts for other hunts; only hunts the attendee has started are listed. */
  | { status: 'other-hunt'; booth: Booth; otherHunts: { id: string; name: string }[] }
  | { status: 'unrecognised' }
  | { status: 'hunt-not-started' }
  | { status: 'window-closed' }
  /** The run is finished (claimed or every booth): scans no longer count. */
  | { status: 'finished' };

export const PASSPORT_STORAGE_KEY = 'passport.state.v2';
export const BOOTH_QR_PREFIX = 'MBCB1:';
export const COMPLETION_QR_PREFIX = 'MBCP2';

const BACKOFF_BASE_MS = 5_000;
const BACKOFF_CAP_MS = 15 * 60_000;
/** Error codes a retry can never fix: the item is dropped, not requeued. */
const PERMANENT_ERROR_CODES = new Set(['permission-denied', 'invalid-argument', 'failed-precondition']);

/** startRun was asked for a hunt that is not in the published list. Match on `code`, never the message. */
export class HuntUnavailableError extends Error {
  readonly code = 'hunt-unavailable';
  constructor() {
    super('That hunt is no longer available.');
  }
}

// ---- saved state ---------------------------------------------------------------------------

export function emptyState(): PassportLocalState {
  return { version: 2, uid: null, attendee: null, availableHunts: [], hunts: {}, outbox: [] };
}

/** A saved record as state: only version 2 is read; anything else is a fresh start. */
export function parseState(raw: unknown): PassportLocalState {
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 2) return emptyState();
  return { ...emptyState(), ...(raw as PassportLocalState) };
}

export const runIdFor = (huntId: string, uid: string): string => `${huntId}_${uid}`;
export const scanIdFor = (runId: string, boothId: string): string => `${runId}_${boothId}`;

// ---- scanning window -----------------------------------------------------------------------

export type HuntWindow = 'upcoming' | 'open' | 'ended';
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function localDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// A date-only value compares as a local calendar date (new Date('2026-10-27') is UTC midnight, the evening before
// in the meeting's time zone); a full timestamp compares as an instant. Unparseable values never block.
function startInFuture(value: string, now: Date): boolean {
  if (DATE_ONLY.test(value)) return localDateString(now) < value;
  const t = Date.parse(value);
  return Number.isNaN(t) ? false : now.getTime() < t;
}

/** `endDate` is inclusive. */
function endInPast(value: string, now: Date): boolean {
  if (DATE_ONLY.test(value)) return localDateString(now) > value;
  const t = Date.parse(value);
  return Number.isNaN(t) ? false : now.getTime() > t;
}

/** Dates gate scanning only, never whether the hunt is listed. */
export function huntWindowState(hunt: Pick<Hunt, 'startDate' | 'endDate'>, now = new Date()): HuntWindow {
  if (hunt.startDate && startInFuture(hunt.startDate, now)) return 'upcoming';
  if (hunt.endDate && endInPast(hunt.endDate, now)) return 'ended';
  return 'open';
}

// ---- views ---------------------------------------------------------------------------------

const sortedTiers = (hunt: Hunt): PrizeTier[] => [...(hunt.prizeTiers ?? [])].sort((a, b) => a.threshold - b.threshold);
const countingBooths = (booths: Booth[], huntId: string): Booth[] => booths.filter((b) => b.huntIds?.includes(huntId));
const liveHunt = (s: PassportLocalState, huntId: string): Hunt | undefined =>
  s.availableHunts.find((h) => h.id === huntId) ?? s.hunts[huntId]?.hunt;

/** One hunt as a screen needs it, or null when the attendee has no run for it. Prefers the live published hunt. */
export function viewOf(s: PassportLocalState, huntId: string, now = new Date()): HuntView | null {
  const progress = s.hunts[huntId];
  if (!progress) return null;
  const hunt = liveHunt(s, huntId)!;
  const booths = countingBooths(progress.booths, huntId).sort((a, b) => a.name.localeCompare(b.name));
  const visitedCount = booths.filter((b) => !!progress.visits[b.id]).length;
  const tiers = sortedTiers(hunt);
  const isComplete = !!progress.completedAt || (booths.length > 0 && visitedCount >= booths.length);
  const currentTier = tiers.filter((t) => t.threshold <= visitedCount).pop() ?? null;
  return {
    hunt, progress, booths, totalBooths: booths.length, visitedCount,
    // Latched by `completedAt`: stays complete if booths are later added, removed or deactivated.
    isComplete,
    hasScanned: visitedCount > 0,
    scanningOpen: huntWindowState(hunt, now) === 'open',
    tiers,
    currentTier,
    nextTier: tiers.find((t) => t.threshold > visitedCount) ?? null,
    canClaim: !isComplete && currentTier !== null,
    shareConsent: progress.shareConsent,
  };
}

/** The Home tile shows when a hunt is listed or any run is saved, so unpublishing never hides a way back. */
export function featureAvailable(s: PassportLocalState): boolean {
  return s.availableHunts.length > 0 || Object.keys(s.hunts).length > 0;
}

/** Ids the hub lists: started runs (newest first), then hunts not yet started. */
export function listedHuntIds(s: PassportLocalState): string[] {
  const started = Object.keys(s.hunts).sort((a, b) => s.hunts[b].startedAt.localeCompare(s.hunts[a].startedAt));
  return [...new Set([...started, ...s.availableHunts.filter((h) => !s.hunts[h.id]).map((h) => h.id)])];
}

// ---- outbox policy -------------------------------------------------------------------------

/** Wait this long after attempt `n` (1-based) before trying again. */
export function backoffMs(attempts: number): number {
  return Math.min(BACKOFF_BASE_MS * Math.pow(2, Math.max(0, attempts - 1)), BACKOFF_CAP_MS);
}

/** Add an item at the end. One with the same docId is replaced and moves to the end too (keeping its attempt count), so a run update never overtakes earlier scans. */
export function enqueue(outbox: OutboxItem[], item: OutboxItem): OutboxItem[] {
  const old = outbox.find((i) => i.docId === item.docId);
  const rest = outbox.filter((i) => i !== old);
  return [...rest, old ? { ...item, attempts: old.attempts, lastAttemptAt: old.lastAttemptAt } : item];
}

/** Items to try now, in order: never tried, or past their backoff window. Stops at the first item still waiting, so nothing is sent ahead of it. */
export function dueItems(outbox: OutboxItem[], nowMs: number): OutboxItem[] {
  const waiting = outbox.findIndex((i) => i.lastAttemptAt !== null && nowMs - i.lastAttemptAt < backoffMs(i.attempts));
  return waiting < 0 ? outbox : outbox.slice(0, waiting);
}

export function recordFailure(outbox: OutboxItem[], docId: string, nowMs: number): OutboxItem[] {
  return outbox.map((i) => (i.docId === docId ? { ...i, attempts: i.attempts + 1, lastAttemptAt: nowMs } : i));
}

/** Removes by object identity, not docId: a newer item re-queued under the same docId while the write was in flight stays. */
export function removeSent(outbox: OutboxItem[], sent: OutboxItem): OutboxItem[] {
  return outbox.filter((i) => i !== sent);
}

export function isPermanentError(err: unknown): boolean {
  const code = (err as { code?: unknown } | null | undefined)?.code;
  return typeof code === 'string' && PERMANENT_ERROR_CODES.has(code);
}

// ---- transitions ---------------------------------------------------------------------------

const cleanIdentity = (a: Attendee): Attendee => ({
  name: a.name.trim(), email: a.email.trim(),
  churchName: (a.churchName ?? '').trim(), churchCity: (a.churchCity ?? '').trim(),
  churchOrgId: a.churchOrgId ?? null,
});

/** The whole run document from local progress, so a re-queue can never overwrite a completed run with an open one. */
function runFor(huntId: string, uid: string, attendee: Attendee, progress: HuntProgress): PassportRun {
  const counted = countingBooths(progress.booths, huntId);
  return {
    id: runIdFor(huntId, uid), huntId, uid,
    name: attendee.name, email: attendee.email,
    churchName: attendee.churchName ?? '', churchCity: attendee.churchCity ?? '',
    churchOrgId: attendee.churchOrgId ?? null,
    shareConsent: progress.shareConsent,
    startedAt: progress.startedAt,
    completedAt: progress.completedAt,
    tier: progress.tier ?? null,
    visitedCount: counted.filter((b) => !!progress.visits[b.id]).length,
    totalBooths: counted.length,
  };
}

const queueRun = (outbox: OutboxItem[], run: PassportRun): OutboxItem[] =>
  enqueue(outbox, { collection: 'runs', docId: run.id, data: run, attempts: 0, lastAttemptAt: null });

/** Begin a run (the caller has signed in and fetched the booths). Starting twice is a no-op. */
export function startRun(
  s: PassportLocalState,
  p: { huntId: string; uid: string; attendee: Attendee; booths: Booth[]; shareConsent: boolean; now: Date },
): PassportLocalState {
  const hunt = s.availableHunts.find((h) => h.id === p.huntId);
  if (!hunt) throw new HuntUnavailableError();
  if (s.hunts[p.huntId]) return s;
  const identity = cleanIdentity(p.attendee);
  const progress: HuntProgress = {
    hunt, booths: p.booths, startedAt: p.now.toISOString(), visits: {}, completedAt: null, tier: null,
    // Consent only means anything where the hunt shares; never store a stray true.
    shareConsent: hunt.sharingMode === 'booths' && p.shareConsent,
  };
  return {
    ...s, uid: p.uid, attendee: identity,
    hunts: { ...s.hunts, [p.huntId]: progress },
    outbox: queueRun(s.outbox, runFor(p.huntId, p.uid, identity, progress)),
  };
}

/** Re-queues EVERY run with the new identity; each run keeps its own consent. */
export function updateAttendee(s: PassportLocalState, attendee: Attendee): PassportLocalState {
  if (!s.uid) throw new Error('Not signed in.');
  if (Object.keys(s.hunts).length === 0) throw new Error('No hunt in progress.');
  const identity = cleanIdentity(attendee);
  let outbox = s.outbox;
  for (const huntId of Object.keys(s.hunts)) outbox = queueRun(outbox, runFor(huntId, s.uid, identity, s.hunts[huntId]));
  return { ...s, attendee: identity, outbox };
}

/** Change sharing consent for one run only. */
export function setShareConsent(s: PassportLocalState, huntId: string, shareConsent: boolean): PassportLocalState {
  const progress = s.hunts[huntId];
  if (!progress || !s.uid || !s.attendee) throw new Error('No run for that hunt.');
  const consent = liveHunt(s, huntId)!.sharingMode === 'booths' && shareConsent;
  if (consent === progress.shareConsent) return s;
  const next = { ...progress, shareConsent: consent };
  return {
    ...s, hunts: { ...s.hunts, [huntId]: next },
    outbox: queueRun(s.outbox, runFor(huntId, s.uid, s.attendee, next)),
  };
}

/**
 * Latches completion where the condition first becomes true (a scan, or a booth-list change that leaves every
 * remaining booth visited): sets `completedAt` and the tier, and queues the run update. Idempotent.
 */
function latchCompletion(
  s: PassportLocalState, huntId: string, booths: Booth[], visits: Record<string, string>, at: Date,
): PassportLocalState {
  const progress = s.hunts[huntId];
  if (!progress || progress.completedAt || !s.uid || !s.attendee) return s;
  const counted = countingBooths(booths, huntId);
  const visited = counted.filter((b) => !!visits[b.id]).length;
  if (!(counted.length > 0 && visited >= counted.length)) return s;
  const tier = sortedTiers(liveHunt(s, huntId)!).filter((t) => t.threshold <= visited).pop()?.name ?? null;
  const latched: HuntProgress = { ...progress, completedAt: at.toISOString(), tier };
  return {
    ...s, hunts: { ...s.hunts, [huntId]: latched },
    outbox: queueRun(s.outbox, runFor(huntId, s.uid, s.attendee, { ...latched, booths, visits })),
  };
}

/** The attendee ends the hunt and claims the highest tier reached. Refused (state unchanged) unless `canClaim`. */
export function claimTier(s: PassportLocalState, huntId: string, now: Date): PassportLocalState {
  const v = viewOf(s, huntId, now);
  if (!v || !v.canClaim || !s.uid || !s.attendee) return s;
  const latched: HuntProgress = { ...v.progress, completedAt: now.toISOString(), tier: v.currentTier!.name };
  return {
    ...s, hunts: { ...s.hunts, [huntId]: latched },
    outbox: queueRun(s.outbox, runFor(huntId, s.uid, s.attendee, latched)),
  };
}

/** Typed codes: prefix optional, any case, dashes and spaces optional; 16 characters regroup as XXXX-XXXX-XXXX-XXXX. */
export function normalizeManualCode(raw: string): string {
  let code = raw.trim().toUpperCase();
  if (code.startsWith(BOOTH_QR_PREFIX)) code = code.slice(BOOTH_QR_PREFIX.length);
  const compact = code.replace(/[\s-]/g, '');
  return compact.length === 16 ? compact.match(/.{4}/g)!.join('-') : code.trim();
}

/**
 * Resolve scanned (or typed, as `MBCB1:` + normalizeManualCode) text against this hunt's booths and record the
 * visit. Scoped to one hunt: a booth shared with another hunt counts only where it was scanned.
 */
export function scan(
  s: PassportLocalState, huntId: string, text: string, now: Date,
): { result: ScanResult; state: PassportLocalState } {
  const same = (result: ScanResult) => ({ result, state: s });
  const v = viewOf(s, huntId, now);
  if (!v || !s.uid) return same({ status: 'hunt-not-started' });
  if (v.isComplete) return same({ status: 'finished' });
  if (!v.scanningOpen) return same({ status: 'window-closed' });

  const trimmed = (text ?? '').trim();
  if (!trimmed.startsWith(BOOTH_QR_PREFIX)) return same({ status: 'unrecognised' });
  const hash = sha256Hex(trimmed.slice(BOOTH_QR_PREFIX.length).trim());
  const booth = v.progress.booths.find((b) => b.codeHash === hash);
  if (!booth) return same({ status: 'unrecognised' });
  if (!booth.huntIds?.includes(huntId)) {
    // Only hunts the attendee has started: pointing them at one they have not joined is noise.
    const otherHunts = (booth.huntIds ?? [])
      .filter((id) => !!s.hunts[id])
      .map((id) => ({ id, name: liveHunt(s, id)!.name }));
    return same({ status: 'other-hunt', booth, otherHunts });
  }
  if (v.progress.visits[booth.id]) return same({ status: 'already-visited', booth });

  const scannedAt = now.toISOString();
  const runId = runIdFor(huntId, s.uid);
  const record: PassportScan = { id: scanIdFor(runId, booth.id), runId, huntId, boothId: booth.id, uid: s.uid, scannedAt };
  const visits = { ...v.progress.visits, [booth.id]: scannedAt };
  const completed = v.totalBooths > 0 && v.booths.filter((b) => !!visits[b.id]).length >= v.totalBooths;
  const withVisit: PassportLocalState = {
    ...s,
    outbox: enqueue(s.outbox, { collection: 'scans', docId: record.id, data: record, attempts: 0, lastAttemptAt: null }),
    hunts: { ...s.hunts, [huntId]: { ...s.hunts[huntId], visits } },
  };
  return { result: { status: 'visited', booth, completed }, state: latchCompletion(withVisit, huntId, v.progress.booths, visits, now) };
}

/**
 * The live booth list replaces every run's list; `visits` stays. An empty list is ignored (it would zero the
 * denominator and make the hunt uncompletable). Latches completion for any run the new list completes.
 */
export function applyBooths(s: PassportLocalState, booths: Booth[], now: Date): PassportLocalState {
  const ids = Object.keys(s.hunts);
  if (booths.length === 0 || ids.length === 0) return s;
  const incoming = JSON.stringify(booths);
  if (ids.every((id) => JSON.stringify(s.hunts[id].booths) === incoming)) return s;
  const replaced: Record<string, HuntProgress> = {};
  for (const id of ids) replaced[id] = { ...s.hunts[id], booths };
  let next: PassportLocalState = { ...s, hunts: replaced };
  for (const id of ids) next = latchCompletion(next, id, booths, s.hunts[id].visits, now);
  return next;
}

/** The live published hunts replace the list and refresh each run's pinned copy. An empty list from cache never wipes a known one. */
export function applyHunts(s: PassportLocalState, hunts: Hunt[], fromCache: boolean): PassportLocalState {
  if (hunts.length === 0 && fromCache && s.availableHunts.length > 0) return s;
  const repinned: Record<string, HuntProgress> = {};
  let pinChanged = false;
  for (const id of Object.keys(s.hunts)) {
    const live = hunts.find((h) => h.id === id);
    if (live && JSON.stringify(live) !== JSON.stringify(s.hunts[id].hunt)) {
      repinned[id] = { ...s.hunts[id], hunt: live };
      pinChanged = true;
    } else {
      repinned[id] = s.hunts[id];
    }
  }
  if (!pinChanged && JSON.stringify(hunts) === JSON.stringify(s.availableHunts)) return s;
  return { ...s, availableHunts: hunts, hunts: repinned };
}

// ---- completion ----------------------------------------------------------------------------

const MAX_BOOTH_TOKENS = 100;
const MIN_TOKEN = 5;
const MAX_TOKEN_LENGTH = 100;
const MAX_CHURCH_NAME = 160;
/** The `runs` rule's limits: a longer value makes the write refuse, and a refused write is dropped for good. */
export const MAX_NAME = 120;
export const MAX_EMAIL = 254;

/** The shortest start of `id`, at least 5 characters, that no other known id starts with; the whole id if none is. */
function boothToken(id: string, known: string[]): string {
  for (let n = Math.min(MIN_TOKEN, id.length); n < id.length; n++) {
    const prefix = id.slice(0, n);
    if (!known.some((o) => o !== id && o.startsWith(prefix))) return prefix;
  }
  return id;
}

/** Field 9: booth tokens of the visited booths, oldest visit first, each once, the oldest 100. */
function visitedTokens(s: PassportLocalState, p: HuntProgress): string {
  const known = new Set<string>(Object.keys(p.visits));
  for (const h of Object.values(s.hunts)) for (const b of h.booths) known.add(b.id);
  const all = [...known];
  return Object.entries(p.visits)
    .sort(([, a], [, b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([id]) => id)
    .filter((id) => !/[|,]/.test(id))
    .map((id) => boothToken(id, all))
    .filter((t) => t.length <= MAX_TOKEN_LENGTH)
    .slice(0, MAX_BOOTH_TOKENS)
    .join(',');
}

/** Text for the completion QR (MBCP2). Null until the hunt is complete. Uses the tier latched at completion. */
export function completionPayload(s: PassportLocalState, huntId: string): string | null {
  const p = s.hunts[huntId];
  if (!p?.completedAt || !s.attendee || !s.uid) return null;
  const clean = (x: string) => x.replace(/[|\u0000-\u001f\u007f\u0085\u2028\u2029]/g, ' ').trim();
  const orgId = /^\d{1,20}$/.test(s.attendee.churchOrgId ?? '') ? s.attendee.churchOrgId! : '';
  const typed = orgId ? '' : clean(s.attendee.churchName ?? '').slice(0, MAX_CHURCH_NAME).trim();
  return [
    COMPLETION_QR_PREFIX, huntId, s.uid, clean(s.attendee.name), clean(s.attendee.email),
    p.shareConsent ? '1' : '0', p.tier ?? '', p.completedAt, visitedTokens(s, p), orgId, typed,
  ].join('|');
}

/** The prize-desk code: first 6 hex of SHA-256 of `huntId_uid`, uppercased. Null until the hunt is complete. */
export function completionCode(s: PassportLocalState, huntId: string): string | null {
  if (!s.uid || !s.hunts[huntId]?.completedAt) return null;
  return sha256Hex(runIdFor(huntId, s.uid)).slice(0, 6).toUpperCase();
}
