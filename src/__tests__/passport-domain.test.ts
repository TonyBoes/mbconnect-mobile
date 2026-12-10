import { describe, expect, it } from '@jest/globals';

import {
  HuntUnavailableError, applyBooths, applyHunts, backoffMs, completionCode, completionPayload, dueItems, emptyState,
  enqueue, featureAvailable, huntWindowState, isPermanentError, listedHuntIds, normalizeManualCode, recordFailure,
  claimTier, removeSent, runIdFor, scan, scanIdFor, setShareConsent, startRun, updateAttendee, viewOf, type Booth, type Hunt,
  type OutboxItem, type PassportLocalState, type PassportRun,
} from '../domain/passport';
import { sha256Hex } from '../domain/sha256';

const NOW = new Date('2026-10-27T15:00:00.000Z');
const hunt: Hunt = {
  id: 'h1', name: 'Hunt', description: 'Test hunt', instructions: 'Scan booths', prizeDescription: 'Prizes',
  redemptionLocation: 'Info desk', active: true, sharingMode: 'booths', disclaimerInternal: 'i', disclaimerBooths: 'b',
  prizeTiers: [{ threshold: 2, name: 'Gold', prize: 'Mug' }, { threshold: 1, name: 'Bronze', prize: 'Pin' }],
};
const hunt2: Hunt = { ...hunt, id: 'h2', name: 'Second', sharingMode: 'internal', prizeTiers: undefined };
const booth = (id: string, name: string, code: string, huntIds: string[]): Booth => ({
  id, name, description: '', location: '', codeHash: sha256Hex(code), huntIds,
});
// b2 sorts before b1 by name, so tests can tell "sorted by name" from insertion order.
const b1 = booth('b1', 'Sunrise Booth', 'CODE-A', ['h1']);
const b2 = booth('b2', 'Acorn Booth', 'CODE-B', ['h1']);
const b3 = booth('b3', 'Mystery Booth', 'CODE-C', ['h2']);
const attendee = { name: 'Ann', email: 'ann@example.com', churchName: 'First Church', churchCity: 'Springfield' };

function started(huntId = 'h1', consent = true, hunts: Hunt[] = [hunt, hunt2]): PassportLocalState {
  const s = applyHunts(emptyState(), hunts, false);
  return startRun(s, { huntId, uid: 'uid1', attendee, booths: [b1, b2, b3], shareConsent: consent, now: NOW });
}
const at = (n: number) => new Date(NOW.getTime() + n * 60_000);

describe('ids, backoff, listing', () => {
  it('builds deterministic ids', () => {
    expect(runIdFor('h1', 'uid1')).toBe('h1_uid1');
    expect(scanIdFor('h1_uid1', 'b1')).toBe('h1_uid1_b1');
  });
  it('backoff doubles from 5 s and caps at 15 minutes', () => {
    expect([1, 2, 4, 20].map(backoffMs)).toEqual([5000, 10000, 40000, 900000]);
  });
});

describe('normalizeManualCode', () => {
  it('regroups a bare 16-character code, any case, with or without dashes and spaces', () => {
    for (const raw of ['fb74ct6rwcm6naqh', 'FB74-CT6R-WCM6-NAQH', ' fb74 ct6r wcm6 naqh ', 'MBCB1:fb74ct6rwcm6naqh', 'mbcb1:FB74-CT6R-WCM6-NAQH']) {
      expect(normalizeManualCode(raw)).toBe('FB74-CT6R-WCM6-NAQH');
    }
  });
  it('leaves anything that is not 16 characters uppercased and trimmed', () => {
    expect(normalizeManualCode(' code-a ')).toBe('CODE-A');
    expect(normalizeManualCode('abc')).toBe('ABC');
  });
});

describe('huntWindowState', () => {
  const w = (startDate?: string, endDate?: string, now = new Date(2026, 9, 27, 12)) => huntWindowState({ startDate, endDate }, now);
  it('is open with no dates', () => expect(w()).toBe('open'));
  it('date-only start: tomorrow upcoming, today and yesterday open', () => {
    expect([w('2026-10-28'), w('2026-10-27'), w('2026-10-26')]).toEqual(['upcoming', 'open', 'open']);
  });
  it('date-only end is inclusive: tomorrow and today open, yesterday ended', () => {
    expect([w(undefined, '2026-10-28'), w(undefined, '2026-10-27'), w(undefined, '2026-10-26')]).toEqual(['open', 'open', 'ended']);
  });
  it('between, before and after both dates', () => {
    expect([w('2026-10-26', '2026-10-28'), w('2026-10-28', '2026-10-30'), w('2026-10-20', '2026-10-25')]).toEqual(['open', 'upcoming', 'ended']);
  });
  it('full timestamps compare as instants', () => {
    const now = new Date('2026-10-27T12:00:00Z');
    expect([
      w('2026-10-27T13:00:00Z', undefined, now), w('2026-10-27T11:00:00Z', undefined, now),
      w(undefined, '2026-10-27T13:00:00Z', now), w(undefined, '2026-10-27T11:00:00Z', now),
    ]).toEqual(['upcoming', 'open', 'open', 'ended']);
  });
  it('unparseable values never hide a running hunt', () => {
    expect([w('garbage'), w(undefined, 'garbage')]).toEqual(['open', 'open']);
  });
});

describe('startRun and the view', () => {
  it('records the run, the sorted booths, the identity, and queues one run write', () => {
    const s = started();
    expect(s.uid).toBe('uid1');
    expect(s.attendee).toEqual({ ...attendee, churchOrgId: null });
    const v = viewOf(s, 'h1', NOW)!;
    expect(v.booths.map((b) => b.id)).toEqual(['b2', 'b1']);
    expect([v.totalBooths, v.visitedCount, v.isComplete, v.hasScanned, v.scanningOpen]).toEqual([2, 0, false, false, true]);
    expect(s.outbox).toHaveLength(1);
    expect(s.outbox[0]).toMatchObject({ collection: 'runs', docId: 'h1_uid1', attempts: 0, lastAttemptAt: null });
    expect(s.outbox[0].data).toEqual({
      id: 'h1_uid1', huntId: 'h1', uid: 'uid1', name: 'Ann', email: 'ann@example.com', churchName: 'First Church',
      churchCity: 'Springfield', churchOrgId: null, shareConsent: true, startedAt: NOW.toISOString(),
      completedAt: null, tier: null, visitedCount: 0, totalBooths: 2,
    });
  });
  it('writes the picked church id, trims identity', () => {
    const s = startRun(applyHunts(emptyState(), [hunt], false), {
      huntId: 'h1', uid: 'u', booths: [b1], shareConsent: false, now: NOW,
      attendee: { name: ' Ann ', email: ' a@b.c ', churchName: ' First ', churchCity: '', churchOrgId: '123' },
    });
    expect(s.attendee).toEqual({ name: 'Ann', email: 'a@b.c', churchName: 'First', churchCity: '', churchOrgId: '123' });
    expect((s.outbox[0].data as PassportRun).churchOrgId).toBe('123');
  });
  it('stores consent only for a hunt that shares with booths', () => {
    expect(started('h2', true).hunts['h2'].shareConsent).toBe(false);
    expect(started('h1', true).hunts['h1'].shareConsent).toBe(true);
    expect(started('h1', false).hunts['h1'].shareConsent).toBe(false);
  });
  it('throws when the hunt is not in the available list', () => {
    expect(() => startRun(emptyState(), { huntId: 'h1', uid: 'u', attendee, booths: [b1], shareConsent: true, now: NOW }))
      .toThrow(HuntUnavailableError);
  });
  it('starting a hunt twice changes nothing', () => {
    const s = started();
    expect(startRun(s, { huntId: 'h1', uid: 'uid1', attendee, booths: [b1], shareConsent: false, now: at(5) })).toBe(s);
  });
  it('counts only booths listing the hunt, and runs are independent', () => {
    const s = startRun(started('h1'), { huntId: 'h2', uid: 'uid1', attendee, booths: [b1, b2, b3], shareConsent: false, now: NOW });
    expect(viewOf(s, 'h2')!.totalBooths).toBe(1);
    expect(viewOf(s, 'h1')!.totalBooths).toBe(2);
    expect(viewOf(s, 'nope')).toBeNull();
  });
  it('a started run survives its hunt being unpublished (pinned hunt)', () => {
    const s = applyHunts(started(), [], false);
    expect(viewOf(s, 'h1')!.hunt.id).toBe('h1');
    expect(featureAvailable(s)).toBe(true);
  });
});

describe('listing', () => {
  it('featureAvailable is false with no hunts and no run, true with either', () => {
    expect(featureAvailable(emptyState())).toBe(false);
    expect(featureAvailable(applyHunts(emptyState(), [hunt], false))).toBe(true);
  });
  it('listedHuntIds: started (newest first) then available, de-duplicated', () => {
    const s0 = applyHunts(emptyState(), [hunt, hunt2, { ...hunt, id: 'h3' }], false);
    const s1 = startRun(s0, { huntId: 'h2', uid: 'u', attendee, booths: [b3], shareConsent: false, now: NOW });
    expect(listedHuntIds(s1)).toEqual(['h2', 'h1', 'h3']);
  });
});

describe('tiers', () => {
  it('current and next tier track the visited count, tiers sorted by threshold', () => {
    let s = started();
    expect(viewOf(s, 'h1')!.tiers.map((t) => t.name)).toEqual(['Bronze', 'Gold']);
    expect([viewOf(s, 'h1')!.currentTier, viewOf(s, 'h1')!.nextTier?.name]).toEqual([null, 'Bronze']);
    s = scan(s, 'h1', 'MBCB1:CODE-A', at(1)).state;
    expect([viewOf(s, 'h1')!.currentTier?.name, viewOf(s, 'h1')!.nextTier?.name]).toEqual(['Bronze', 'Gold']);
    s = scan(s, 'h1', 'MBCB1:CODE-B', at(2)).state;
    expect([viewOf(s, 'h1')!.currentTier?.name, viewOf(s, 'h1')!.nextTier]).toEqual(['Gold', null]);
  });
});

describe('scan', () => {
  it('not started: no run for the hunt', () => {
    expect(scan(applyHunts(emptyState(), [hunt], false), 'h1', 'MBCB1:CODE-A', NOW).result).toEqual({ status: 'hunt-not-started' });
  });
  it('window closed: upcoming or ended records nothing', () => {
    for (const d of [{ startDate: '2999-01-01' }, { endDate: '2000-01-01' }]) {
      const s = started('h1', true, [{ ...hunt, ...d }, hunt2]);
      const out = scan(s, 'h1', 'MBCB1:CODE-A', NOW);
      expect(out.result).toEqual({ status: 'window-closed' });
      expect(out.state).toBe(s);
    }
  });
  it('unrecognised: no prefix, wrong code, empty', () => {
    const s = started();
    for (const t of ['hello', 'MBCB1:WRONG', 'CODE-A', '', 'MBCB1:']) {
      const out = scan(s, 'h1', t, NOW);
      expect(out.result).toEqual({ status: 'unrecognised' });
      expect(out.state).toBe(s);
    }
  });
  it('other-hunt: names only hunts the attendee has started', () => {
    const shared = booth('b9', 'Shared', 'CODE-S', ['h2', 'h3']);
    const s0 = applyHunts(emptyState(), [hunt, hunt2], false);
    const s1 = startRun(s0, { huntId: 'h1', uid: 'u', attendee, booths: [b1, shared], shareConsent: false, now: NOW });
    expect(scan(s1, 'h1', 'MBCB1:CODE-S', NOW).result).toMatchObject({ status: 'other-hunt', otherHunts: [] });
    const s2 = startRun(s1, { huntId: 'h2', uid: 'u', attendee, booths: [b1, shared], shareConsent: false, now: NOW });
    const out = scan(s2, 'h1', 'MBCB1:CODE-S', NOW);
    expect(out.result).toMatchObject({ status: 'other-hunt', booth: { id: 'b9' }, otherHunts: [{ id: 'h2', name: 'Second' }] });
    expect(out.state).toBe(s2);
  });
  it('visited: records the visit and queues a scan write with a deterministic id', () => {
    const out = scan(started(), 'h1', ' MBCB1:CODE-A ', at(1));
    expect(out.result).toMatchObject({ status: 'visited', completed: false, booth: { id: 'b1' } });
    expect(viewOf(out.state, 'h1')!.visitedCount).toBe(1);
    const item = out.state.outbox.find((i) => i.docId === 'h1_uid1_b1')!;
    expect(item).toMatchObject({ collection: 'scans', attempts: 0 });
    expect(item.data).toEqual({
      id: 'h1_uid1_b1', runId: 'h1_uid1', huntId: 'h1', boothId: 'b1', uid: 'uid1', scannedAt: at(1).toISOString(),
    });
  });
  it('already-visited: nothing changes', () => {
    const s = scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state;
    const out = scan(s, 'h1', 'MBCB1:CODE-A', at(2));
    expect(out.result).toMatchObject({ status: 'already-visited', booth: { id: 'b1' } });
    expect(out.state).toBe(s);
  });
  it('a typed code, normalised, matches the stored hash', () => {
    const b = booth('bx', 'X', 'FB74-CT6R-WCM6-NAQH', ['h1']);
    const s = startRun(applyHunts(emptyState(), [hunt], false), { huntId: 'h1', uid: 'u', attendee, booths: [b], shareConsent: false, now: NOW });
    expect(scan(s, 'h1', `MBCB1:${normalizeManualCode('fb74 ct6r wcm6 naqh')}`, NOW).result).toMatchObject({ status: 'visited', completed: true });
  });
  it('the last booth completes: latched completedAt and tier, one run update replacing the queued run', () => {
    let s = scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state;
    const out = scan(s, 'h1', 'MBCB1:CODE-B', at(2));
    s = out.state;
    expect(out.result).toMatchObject({ status: 'visited', completed: true });
    expect(s.hunts['h1']).toMatchObject({ completedAt: at(2).toISOString(), tier: 'Gold' });
    expect(viewOf(s, 'h1')!.isComplete).toBe(true);
    expect(s.outbox.map((i) => i.docId)).toEqual(['h1_uid1_b1', 'h1_uid1_b2', 'h1_uid1']);
    expect(s.outbox[2].data).toMatchObject({ completedAt: at(2).toISOString(), tier: 'Gold', visitedCount: 2, totalBooths: 2 });
  });
  it('a booth shared with another hunt credits only the hunt it was scanned from', () => {
    const shared = booth('bs', 'Shared', 'CODE-S', ['h1', 'h2']);
    const s0 = applyHunts(emptyState(), [hunt, hunt2], false);
    let s = startRun(s0, { huntId: 'h1', uid: 'u', attendee, booths: [shared], shareConsent: false, now: NOW });
    s = startRun(s, { huntId: 'h2', uid: 'u', attendee, booths: [shared], shareConsent: false, now: NOW });
    s = scan(s, 'h1', 'MBCB1:CODE-S', at(1)).state;
    expect(viewOf(s, 'h1')!.isComplete).toBe(true);
    expect(viewOf(s, 'h2')!.visitedCount).toBe(0);
    expect(viewOf(s, 'h2')!.isComplete).toBe(false);
  });
});

describe('completion latch after a booth-list change', () => {
  const done = (): PassportLocalState => scan(scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state, 'h1', 'MBCB1:CODE-B', at(2)).state;
  const b4 = booth('b4', 'Zebra', 'CODE-D', ['h1']);

  it('a completed run stays complete after the booth list grows', () => {
    const s = applyBooths(done(), [b1, b2, b3, b4], at(3));
    expect(viewOf(s, 'h1')!.totalBooths).toBe(3);
    expect(viewOf(s, 'h1')!.isComplete).toBe(true);
  });
  it('the stored tier survives a visited booth being removed', () => {
    const s = applyBooths(done(), [b1], at(3));
    expect(viewOf(s, 'h1')!.currentTier?.name).toBe('Bronze');
    expect(s.hunts['h1'].tier).toBe('Gold');
    expect(completionPayload(s, 'h1')!.split('|')[6]).toBe('Gold');
  });
  it('removing an unvisited booth latches completion, tier and a run update', () => {
    let s = scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state;
    s = applyBooths(s, [b1, b3], at(2));
    expect(s.hunts['h1']).toMatchObject({ completedAt: at(2).toISOString(), tier: 'Bronze' });
    expect(s.outbox.find((i) => i.docId === 'h1_uid1')!.data).toMatchObject({ completedAt: at(2).toISOString(), tier: 'Bronze', visitedCount: 1, totalBooths: 1 });
    expect(completionPayload(s, 'h1')).not.toBeNull();
    expect(completionCode(s, 'h1')).not.toBeNull();
  });
  it('does not latch when not actually complete, and never re-latches', () => {
    const s0 = scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state;
    expect(applyBooths(s0, [b1, b2, b4], at(2)).hunts['h1'].completedAt).toBeNull();
    const latched = applyBooths(s0, [b1], at(2));
    const again = applyBooths(latched, [b1, b3], at(9));
    expect(again.hunts['h1'].completedAt).toBe(at(2).toISOString());
    expect(again.outbox).toEqual(latched.outbox);
  });
  it('ignores an empty list; replaces each run list; keeps visits for removed booths; same list is the same state', () => {
    const s = scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state;
    expect(applyBooths(s, [], at(2))).toBe(s);
    expect(applyBooths(s, [b1, b2, b3], at(2))).toBe(s);
    const removed = applyBooths(s, [b2, b3], at(2));
    expect(removed.hunts['h1'].visits['b1']).toBeDefined();
    expect(viewOf(removed, 'h1')!.visitedCount).toBe(0);
  });
  it('a changed codeHash lets the new code scan', () => {
    const regen = booth('b1', 'Sunrise Booth', 'NEW', ['h1']);
    const s = applyBooths(started(), [regen, b2, b3], at(1));
    expect(scan(s, 'h1', 'MBCB1:CODE-A', at(2)).result.status).toBe('unrecognised');
    expect(scan(s, 'h1', 'MBCB1:NEW', at(2)).result.status).toBe('visited');
  });
  it('does not rewrite the queued run when only the denominator changes', () => {
    const s = started();
    expect(applyBooths(s, [b1, b2, b3, b4], at(1)).outbox).toEqual(s.outbox);
  });
  it('one list that completes two runs latches both', () => {
    const shared = booth('bs', 'Shared', 'CODE-S', ['h1', 'h2']);
    const s0 = applyHunts(emptyState(), [hunt, hunt2], false);
    let s = startRun(s0, { huntId: 'h1', uid: 'u', attendee, booths: [shared, b2], shareConsent: false, now: NOW });
    s = startRun(s, { huntId: 'h2', uid: 'u', attendee, booths: [shared, b3], shareConsent: false, now: NOW });
    s = scan(scan(s, 'h1', 'MBCB1:CODE-S', at(1)).state, 'h2', 'MBCB1:CODE-S', at(1)).state;
    s = applyBooths(s, [shared], at(2));
    expect([s.hunts['h1'].completedAt, s.hunts['h2'].completedAt]).toEqual([at(2).toISOString(), at(2).toISOString()]);
  });
});

describe('applyHunts', () => {
  it('replaces the list; an identical list is the same state', () => {
    const s = applyHunts(emptyState(), [hunt], false);
    expect(s.availableHunts).toEqual([hunt]);
    expect(applyHunts(s, [hunt], false)).toBe(s);
  });
  it('an empty list from cache never wipes a non-empty one; a server-confirmed empty clears it', () => {
    const s = applyHunts(emptyState(), [hunt], false);
    expect(applyHunts(s, [], true)).toBe(s);
    expect(applyHunts(s, [], false).availableHunts).toEqual([]);
  });
  it('refreshes every run\'s pinned hunt to the latest published version', () => {
    const s = started();
    const edited = { ...hunt, name: 'Renamed' };
    const out = applyHunts(s, [edited, hunt2], false);
    expect(out.hunts['h1'].hunt.name).toBe('Renamed');
  });
  it('lists as available only hunts with no run', () => {
    expect(listedHuntIds(started())).toEqual(['h1', 'h2']);
    expect(Object.keys(started().hunts)).toEqual(['h1']);
  });
});

describe('identity and consent', () => {
  it('updateAttendee re-queues every run with the new identity, each keeping its own consent, and keeps attempts', () => {
    let s = startRun(started('h1', true), { huntId: 'h2', uid: 'uid1', attendee, booths: [b3], shareConsent: false, now: NOW });
    s = { ...s, outbox: s.outbox.map((i) => ({ ...i, attempts: 3, lastAttemptAt: 99 })) };
    const out = updateAttendee(s, { name: 'Annie', email: 'annie@example.com', churchName: '', churchCity: '', churchOrgId: '7' });
    expect(out.attendee?.name).toBe('Annie');
    const runs = out.outbox.filter((i) => i.collection === 'runs');
    expect(runs.map((r) => r.data)).toEqual([
      expect.objectContaining({ id: 'h1_uid1', name: 'Annie', churchOrgId: '7', shareConsent: true }),
      expect.objectContaining({ id: 'h2_uid1', name: 'Annie', shareConsent: false }),
    ]);
    expect(runs.map((r) => [r.attempts, r.lastAttemptAt])).toEqual([[3, 99], [3, 99]]);
  });
  it('an edit after completion does not reset the completion', () => {
    let s = scan(scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state, 'h1', 'MBCB1:CODE-B', at(2)).state;
    s = { ...s, outbox: [] }; // already flushed
    s = updateAttendee(s, { ...attendee, name: 'Annie' });
    expect(s.outbox[0].data).toMatchObject({ name: 'Annie', completedAt: at(2).toISOString(), tier: 'Gold', visitedCount: 2 });
  });
  it('updateAttendee needs a signed-in attendee with a run', () => {
    expect(() => updateAttendee(emptyState(), attendee)).toThrow('Not signed in.');
    expect(() => updateAttendee({ ...emptyState(), uid: 'u' }, attendee)).toThrow('No hunt in progress.');
  });
  it('setShareConsent changes only the named run, and only where the hunt shares with booths', () => {
    const s = startRun(started('h1', true), { huntId: 'h2', uid: 'uid1', attendee, booths: [b3], shareConsent: false, now: NOW });
    const out = setShareConsent(s, 'h1', false);
    expect([out.hunts['h1'].shareConsent, out.hunts['h2'].shareConsent]).toEqual([false, false]);
    expect(out.outbox.find((i) => i.docId === 'h1_uid1')!.data).toMatchObject({ shareConsent: false });
    expect(setShareConsent(s, 'h1', true)).toBe(s);
    expect(setShareConsent(s, 'h2', true)).toBe(s);
    expect(() => setShareConsent(s, 'zzz', true)).toThrow('No run for that hunt.');
  });
});

describe('completion payload and code', () => {
  const done = (): PassportLocalState => scan(scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state, 'h1', 'MBCB1:CODE-B', at(2)).state;
  it('are null before completion and for a hunt with no run', () => {
    expect(completionPayload(started(), 'h1')).toBeNull();
    expect(completionCode(started(), 'h1')).toBeNull();
    expect(completionPayload(done(), 'h2')).toBeNull();
  });
  it('payload is eleven pipe-separated parts; fields 1-8 as before, then booths and church', () => {
    // visit order: b1 (CODE-A) at +1, b2 (CODE-B) at +2; no church fields filled for this attendee type? church is typed here
    expect(completionPayload(done(), 'h1')).toBe(`MBCP2|h1|uid1|Ann|ann@example.com|1|Gold|${at(2).toISOString()}|b1,b2||First Church`);
  });
  it('payload strips pipes from name and email, and writes "" for no tier and 0 for no consent', () => {
    const s0 = started('h1', false, [{ ...hunt, prizeTiers: [] }, hunt2]);
    let s = updateAttendee(s0, { ...attendee, name: 'A|nn', email: 'a|@b.c' });
    s = scan(scan(s, 'h1', 'MBCB1:CODE-A', at(1)).state, 'h1', 'MBCB1:CODE-B', at(2)).state;
    expect(completionPayload(s, 'h1')).toBe(`MBCP2|h1|uid1|A nn|a @b.c|0||${at(2).toISOString()}|b1,b2||First Church`);
  });
  it('code is the first 6 hex of SHA-256 of huntId_uid, uppercased', () => {
    expect(completionCode(done(), 'h1')).toBe('3444B5');
  });
});

describe('outbox policy', () => {
  const run = (docId: string, extra: Partial<OutboxItem> = {}): OutboxItem => ({
    collection: 'runs', docId, data: { id: docId } as unknown as PassportRun, attempts: 0, lastAttemptAt: null, ...extra,
  });
  it('enqueue appends a new doc id', () => {
    expect(enqueue([run('a')], run('b')).map((i) => i.docId)).toEqual(['a', 'b']);
  });
  it('enqueue replaces the same doc id in place, keeping attempts and last attempt', () => {
    const next = { ...run('a'), data: { id: 'new' } as unknown as PassportRun };
    const out = enqueue([run('x'), run('a', { attempts: 4, lastAttemptAt: 1000 })], next);
    expect(out.map((i) => i.docId)).toEqual(['x', 'a']);
    expect(out[1]).toMatchObject({ data: { id: 'new' }, attempts: 4, lastAttemptAt: 1000 });
  });
  it('dueItems: nothing behind an item that is waiting out its backoff', () => {
    const items = [run('waiting', { attempts: 1, lastAttemptAt: 10_000 }), run('fresh')];
    expect(dueItems(items, 12_000)).toEqual([]);
    expect(dueItems(items, 15_000).map((i) => i.docId)).toEqual(['waiting', 'fresh']);
  });
  it('dueItems: never tried is due; inside the backoff window is not; after it is', () => {
    const items = [run('fresh'), run('waiting', { attempts: 1, lastAttemptAt: 10_000 })];
    expect(dueItems(items, 10_000 + 4_999).map((i) => i.docId)).toEqual(['fresh']);
    expect(dueItems(items, 10_000 + 5_000).map((i) => i.docId)).toEqual(['fresh', 'waiting']);
    expect(dueItems([run('w', { attempts: 3, lastAttemptAt: 0 })], 19_999)).toEqual([]);
    expect(dueItems([run('w', { attempts: 3, lastAttemptAt: 0 })], 20_000)).toHaveLength(1);
  });
  it('recordFailure bumps attempts and stamps the time for that doc only', () => {
    const out = recordFailure([run('a'), run('b')], 'a', 5000);
    expect(out[0]).toMatchObject({ attempts: 1, lastAttemptAt: 5000 });
    expect(out[1]).toMatchObject({ attempts: 0, lastAttemptAt: null });
  });
  it('removeSent removes by object identity: a newer item re-queued under the same doc id survives', () => {
    const sent = run('a');
    const replacement = enqueue([sent], { ...run('a'), data: { id: 'newer' } as unknown as PassportRun })[0];
    expect(removeSent([replacement], sent)).toEqual([replacement]);
    expect(removeSent([sent, run('b')], sent).map((i) => i.docId)).toEqual(['b']);
  });
  it('drops permission-denied, invalid-argument and failed-precondition, and nothing else', () => {
    for (const code of ['permission-denied', 'invalid-argument', 'failed-precondition']) {
      expect(isPermanentError({ code })).toBe(true);
    }
    for (const e of [{ code: 'unavailable' }, { code: 'timeout' }, new Error('x'), null, undefined, 'x']) {
      expect(isPermanentError(e)).toBe(false);
    }
  });
});

describe('completion payload MBCP2 booths and church', () => {
  const H = { ...hunt, prizeTiers: undefined };
  const mk = (ids: string[], extra: string[] = [], att: Partial<typeof attendee & { churchOrgId: string | null }> = {}, visitIds = ids) => {
    const all = [...ids, ...extra].map((id) => booth(id, id, `C-${id}`, ['h1']));
    let s = applyHunts(emptyState(), [H], false);
    s = startRun(s, { huntId: 'h1', uid: 'uid1', attendee: { ...attendee, ...att }, booths: all, shareConsent: true, now: NOW });
    visitIds.forEach((id, i) => { s = scan(s, 'h1', `MBCB1:C-${id}`, at(i + 1)).state; });
    return s;
  };
  const f = (s: PassportLocalState) => completionPayload(s, 'h1')!.split('|');
  const toks = (s: PassportLocalState) => f(s)[8];

  it('has 11 fields, fields 9 empty with no visits, 10 and 11 empty with no church', () => {
    const s = mk(['Xq3vTaaaa'], [], { churchName: '', churchCity: '' }, []);
    s.hunts['h1'].completedAt = at(5).toISOString();
    expect(completionPayload(s, 'h1')!.endsWith(`|${at(5).toISOString()}|||`)).toBe(true);
    expect(f(s)).toHaveLength(11);
  });
  it('uses 5-character tokens when unique, in visit order, each once', () => {
    const s = mk(['zzzzzAAAAA', 'aaaaaBBBBB', 'mmmmmCCCCC'], [], {}, ['zzzzzAAAAA', 'aaaaaBBBBB', 'mmmmmCCCCC']);
    s.hunts['h1'].visits['aaaaaBBBBB'] = at(10).toISOString();
    expect(toks(s)).toBe('zzzzz,mmmmm,aaaaa');
  });
  it('grows a token on a shared start, one character at a time', () => {
    const s = mk(['abcdeX1111', 'abcdeY2222', 'abcdeY3333'], []);
    expect(toks(s)).toBe('abcdeX,abcdeY2,abcdeY3');
  });
  it('uses the whole id for booth1 beside booth10, and whole ids shorter than 5', () => {
    expect(toks(mk(['booth1', 'booth10']))).toBe('booth1,booth10');
    expect(toks(mk(['ab', 'abc12345']))).toBe('ab,abc12');
  });
  it('is unique against booths the app holds but the attendee did not visit', () => {
    const s = mk(['abcdeX1111'], ['abcdeY2222']);
    s.hunts['h1'].visits = { abcdeX1111: at(1).toISOString() };
    s.hunts['h1'].completedAt = at(2).toISOString();
    expect(toks(s)).toBe('abcdeX');
  });
  it('is unique against booths of other hunts the app holds', () => {
    const s = mk(['abcdeX1111'], []);
    s.hunts['h2'] = { ...s.hunts['h1'], booths: [booth('abcdeY2222', 'o', 'o', ['h2'])], visits: {} };
    expect(toks(s)).toBe('abcdeX');
  });
  it('leaves out ids with a pipe or comma', () => {
    expect(toks(mk(['ab|cdefgh', 'ab,cdefgh', 'okok1234']))).toBe('okok1');
  });
  it('keeps the oldest 100 tokens', () => {
    const ids = Array.from({ length: 105 }, (_, i) => `b${String(i).padStart(3, '0')}xxxxxxxx`);
    const t = toks(mk(ids)).split(',');
    expect(t).toHaveLength(100);
    expect(t[0]).toBe('b000x');
    expect(t[99]).toBe('b099x');
  });
  it('a picked church gives only field 10', () => {
    const s = mk(['b1'], [], { churchOrgId: '1234567890', churchName: 'Pick' });
    expect(f(s).slice(9)).toEqual(['1234567890', '']);
  });
  it('a church id that is not 1 to 20 digits is not sent; the typed name is', () => {
    expect(f(mk(['b1'], [], { churchOrgId: 'abc', churchName: 'Typed' })).slice(9)).toEqual(['', 'Typed']);
    expect(f(mk(['b1'], [], { churchOrgId: '1'.repeat(21), churchName: 'Typed' })).slice(9)).toEqual(['', 'Typed']);
    expect(f(mk(['b1'], [], { churchOrgId: '1'.repeat(20), churchName: 'Typed' })).slice(9)).toEqual(['1'.repeat(20), '']);
  });
  it('a booth id whose token would be over 100 characters is left out', () => {
    // Two ids sharing 100 characters need a 101-character token each to tell them apart.
    const x = `${'a'.repeat(100)}x`;
    const y = `${'a'.repeat(100)}y`;
    expect(toks(mk(['b1', x, y]))).toBe('b1');
  });
  it('a typed church gives only field 11: pipes become spaces, trimmed, cut to 160', () => {
    expect(f(mk(['b1'], [], { churchName: '  A|B  ' })).slice(9)).toEqual(['', 'A B']);
    expect(f(mk(['b1'], [], { churchName: 'x'.repeat(200) }))[10]).toHaveLength(160);
  });
  it('reproduces the handoff examples', () => {
    const ids = ['Xq3vTaaaaaaaaaaaaaaa', 'b7KpRbbbbbbbbbbbbbbb', 'M2nwzccccccccccccccc'];
    const mkH = (att: object) => {
      const all = ids.map((id) => booth(id, id, `C-${id}`, ['h1']));
      let s = applyHunts(emptyState(), [{ ...hunt, id: 'h8sK2pQ1vX9cRt4LmN0a' }], false);
      s = startRun(s, { huntId: 'h8sK2pQ1vX9cRt4LmN0a', uid: 'Zk3QpL9vR2tY8wXc1mN4bA7sD0eF', attendee: { name: 'Jordan Sample', email: 'jordan.sample@example.com', churchName: '', churchCity: '', ...att }, booths: all, shareConsent: true, now: NOW });
      const p = s.hunts['h8sK2pQ1vX9cRt4LmN0a'];
      ids.forEach((id, i) => { p.visits[id] = at(i).toISOString(); });
      p.completedAt = '2026-03-15T16:42:07.123Z';
      p.tier = 'Silver';
      return completionPayload(s, 'h8sK2pQ1vX9cRt4LmN0a');
    };
    const head = 'MBCP2|h8sK2pQ1vX9cRt4LmN0a|Zk3QpL9vR2tY8wXc1mN4bA7sD0eF|Jordan Sample|jordan.sample@example.com|1|Silver|2026-03-15T16:42:07.123Z|Xq3vT,b7KpR,M2nwz|';
    expect(mkH({ churchOrgId: '1234567890' })).toBe(`${head}1234567890|`);
    expect(mkH({ churchName: 'Iglesia Bautista Nueva Vida, Sedalia' })).toBe(`${head}|Iglesia Bautista Nueva Vida, Sedalia`);
  });
});

describe('claiming a reached tier', () => {
  const oneVisit = () => scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state;
  it('ends the hunt with the highest tier reached and queues the run', () => {
    const s = claimTier(oneVisit(), 'h1', at(2));
    expect(s.hunts.h1.completedAt).toBe(at(2).toISOString());
    expect(s.hunts.h1.tier).toBe('Bronze');
    expect(s.outbox.find((i) => i.docId === 'h1_uid1')?.data).toMatchObject({ completedAt: at(2).toISOString(), tier: 'Bronze', visitedCount: 1 });
    expect(viewOf(s, 'h1')!.isComplete).toBe(true);
  });
  it('is refused when no tier is reached', () => {
    const s = started();
    expect(claimTier(s, 'h1', at(2))).toBe(s);
  });
  it('is refused when the hunt has no tiers', () => {
    const s = scan(started('h2'), 'h2', 'MBCB1:CODE-C', at(1)).state;
    const before = viewOf(s, 'h2')!;
    expect(before.canClaim).toBe(false);
    expect(claimTier(s, 'h2', at(2))).toBe(s);
  });
  it('is refused when already finished', () => {
    const once = claimTier(oneVisit(), 'h1', at(2));
    expect(claimTier(once, 'h1', at(3))).toBe(once);
    expect(viewOf(once, 'h1')!.canClaim).toBe(false);
  });
  it('canClaim is true with a tier reached and the hunt open', () => {
    expect(viewOf(oneVisit(), 'h1')!.canClaim).toBe(true);
    expect(viewOf(started(), 'h1')!.canClaim).toBe(false);
  });
});

describe('a finished run takes no more scans', () => {
  it('returns finished, records no visit, queues nothing', () => {
    const done = claimTier(scan(started(), 'h1', 'MBCB1:CODE-A', at(1)).state, 'h1', at(2));
    const r = scan(done, 'h1', 'MBCB1:CODE-B', at(3));
    expect(r.result).toEqual({ status: 'finished' });
    expect(r.state).toBe(done);
    expect(r.state.hunts.h1.visits.b2).toBeUndefined();
    expect(r.state.outbox.some((i) => i.docId === 'h1_uid1_b2')).toBe(false);
  });
});

describe('outbox order', () => {
  it('a run update queued while scans wait is sent after them', () => {
    let s = started();
    s = scan(s, 'h1', 'MBCB1:CODE-A', at(1)).state;
    s = claimTier(s, 'h1', at(2));
    expect(s.outbox.map((i) => i.docId)).toEqual(['h1_uid1_b1', 'h1_uid1']);
  });
  it('enqueue moves a replaced item to the end, keeping attempts', () => {
    const it = (docId: string, attempts = 0): OutboxItem => ({ collection: 'runs', docId, data: { id: docId } as unknown as PassportRun, attempts, lastAttemptAt: attempts ? 7 : null });
    const out = enqueue([it('a', 3), it('b')], it('a'));
    expect(out.map((i) => i.docId)).toEqual(['b', 'a']);
    expect(out[1]).toMatchObject({ attempts: 3, lastAttemptAt: 7 });
  });
});
