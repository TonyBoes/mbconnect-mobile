// Firestore security-rules tests for ../../firestore.rules, run against the local emulator.
// See README.md for how to start the emulator and run this suite.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { before, after, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';

import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from './rules-unit-testing-shim.mjs';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, orderBy, limit,
  writeBatch, serverTimestamp, Timestamp,
} from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rulesPath = process.env.RULES_FILE || join(__dirname, '..', '..', 'firestore.rules');

const PROJECT_ID = 'demo-mbc';
const ADMIN_UID = 'adminUid';
const ATTENDEE1 = 'attendee1';
const ATTENDEE2 = 'attendee2';
const WORKER_UID = 'workerUid';

/** A payload that satisfies `validRun()` in firestore.rules exactly. */
function validRunPayload(overrides = {}) {
  return {
    id: 'h1_attendee1',
    huntId: 'h1',
    uid: 'attendee1',
    name: 'Test Attendee',
    email: 'attendee1@example.com',
    churchName: 'Test Church',
    churchCity: 'Test City',
    shareConsent: true,
    startedAt: '2026-09-20T12:00:00.000Z',
    completedAt: null,
    tier: null,
    visitedCount: 0,
    totalBooths: 12,
    ...overrides,
  };
}

/** A record shaped like the one the dashboard writes when it removes a worker or admin. */
function validFormerStaffPayload(overrides = {}) {
  return {
    uid: 'oldWorker',
    email: 'old@example.com',
    removedAt: '2026-10-05T12:00:00.000Z',
    removedBy: 'adminUid',
    lastRole: 'worker',
    ...overrides,
  };
}

/** A payload that satisfies `validScan()` in firestore.rules exactly. */
function validScanPayload(overrides = {}) {
  return {
    id: 'h1_attendee1_b1',
    runId: 'h1_attendee1',
    huntId: 'h1',
    boothId: 'b1',
    uid: 'attendee1',
    scannedAt: '2026-09-20T12:05:00.000Z',
    ...overrides,
  };
}

let testEnv;
let unauthedDb;
let adminDb;
let attendee1Db;
let attendee2Db;
let workerDb;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      host: '127.0.0.1',
      port: Number(process.env.RULES_PORT || 8356),
      rules: readFileSync(rulesPath, 'utf8'),
    },
  });

  unauthedDb = testEnv.unauthenticatedContext().firestore();
  adminDb = testEnv.authenticatedContext(ADMIN_UID).firestore();
  attendee1Db = testEnv.authenticatedContext(ATTENDEE1).firestore();
  attendee2Db = testEnv.authenticatedContext(ATTENDEE2).firestore();
  workerDb = testEnv.authenticatedContext(WORKER_UID).firestore();
});

after(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  // Seed the admin roster doc that isAdmin() checks for. No admins/{uid} docs exist for
  // attendee1/attendee2 - they are ordinary signed-in (anonymous) attendees.
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc(`admins/${ADMIN_UID}`).set({ note: 'seeded for tests' });
    // Booth worker roster entry that isWorker() checks for. Lower privilege than admin.
    await ctx.firestore().doc(`workers/${WORKER_UID}`).set({ note: 'seeded for tests' });
  });
});

// ---- Public content (media, bulletins, alerts, flags, hunts, booths) ------------------------

const PUBLIC_COLLECTIONS = ['media', 'bulletins', 'alerts', 'flags', 'hunts', 'booths', 'menuButtons', 'calendarEvents', 'newsCategories'];

describe('public content collections', () => {
  for (const col of PUBLIC_COLLECTIONS) {
    describe(col, () => {
      test(`unauthenticated CAN read ${col}`, async () => {
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
          await ctx.firestore().doc(`${col}/seeded`).set({ foo: 'bar' });
        });
        await assertSucceeds(getDoc(doc(unauthedDb, col, 'seeded')));
      });

      test(`unauthenticated CANNOT write ${col}`, async () => {
        await assertFails(setDoc(doc(unauthedDb, col, 'x'), { foo: 'bar' }));
      });

      test(`signed-in non-admin CANNOT write ${col}`, async () => {
        await assertFails(setDoc(doc(attendee1Db, col, 'x'), { foo: 'bar' }));
      });

      test(`admin CAN write ${col}`, async () => {
        await assertSucceeds(setDoc(doc(adminDb, col, 'x'), { foo: 'bar' }));
      });
    });
  }
});

// The loop above covers menuButtons' public read, unauthenticated/attendee denial and admin create.
// These cover what it does not: attendee read, worker denial, and admin update/delete.
describe('menuButtons (beyond the public-content loop)', () => {
  test('signed-in attendee CAN read menuButtons', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('menuButtons/seeded').set({ foo: 'bar' });
    });
    await assertSucceeds(getDoc(doc(attendee1Db, 'menuButtons', 'seeded')));
  });

  test('booth worker CANNOT write menuButtons', async () => {
    await assertFails(setDoc(doc(workerDb, 'menuButtons', 'x'), { foo: 'bar' }));
  });

  test('admin CAN update menuButtons', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('menuButtons/seeded').set({ foo: 'bar' });
    });
    await assertSucceeds(setDoc(doc(adminDb, 'menuButtons', 'seeded'), { foo: 'baz' }));
  });

  test('admin CAN delete menuButtons', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('menuButtons/seeded').set({ foo: 'bar' });
    });
    await assertSucceeds(deleteDoc(doc(adminDb, 'menuButtons', 'seeded')));
  });

  test('attendee and unauthenticated CANNOT update or delete menuButtons', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('menuButtons/seeded').set({ foo: 'bar' });
    });
    await assertFails(setDoc(doc(attendee1Db, 'menuButtons', 'seeded'), { foo: 'baz' }));
    await assertFails(deleteDoc(doc(attendee1Db, 'menuButtons', 'seeded')));
    await assertFails(setDoc(doc(unauthedDb, 'menuButtons', 'seeded'), { foo: 'baz' }));
    await assertFails(deleteDoc(doc(unauthedDb, 'menuButtons', 'seeded')));
  });
});

// ---- news (scheduled publishing) / newsDrafts ---------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;
const tsFromNow = (ms) => Timestamp.fromMillis(Date.now() + ms);

describe('news', () => {
  const PUBLISHED = 'published';
  const SCHEDULED = 'scheduled';

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.doc(`news/${PUBLISHED}`).set({
        title: 'Out now', summary: 's', body: 'b', pinned: true, category: 'missions', publishAt: tsFromNow(-DAY_MS),
      });
      await db.doc(`news/${SCHEDULED}`).set({
        title: 'Later', summary: 's', body: 'b', category: 'missions', publishAt: tsFromNow(DAY_MS),
      });
    });
  });

  // The app's queries; `bound` is the device clock minus five minutes.
  const recentQuery = (db, bound = tsFromNow(-5 * 60_000)) => query(
    collection(db, 'news'), where('publishAt', '<=', bound), orderBy('publishAt', 'desc'), limit(30));
  const pinnedQuery = (db, bound = tsFromNow(-5 * 60_000)) => query(
    collection(db, 'news'), where('pinned', '==', true), where('publishAt', '<=', bound),
    orderBy('publishAt', 'desc'), limit(10));

  for (const [who, getDb] of [['unauthenticated', () => unauthedDb], ['attendee', () => attendee1Db]]) {
    describe(who, () => {
      test('the recent query succeeds and returns only the published item', async () => {
        const snap = await assertSucceeds(getDocs(recentQuery(getDb())));
        assert.deepEqual(snap.docs.map((d) => d.id), [PUBLISHED]);
      });

      test('the pinned query succeeds and returns the published item', async () => {
        const snap = await assertSucceeds(getDocs(pinnedQuery(getDb())));
        assert.deepEqual(snap.docs.map((d) => d.id), [PUBLISHED]);
      });

      test('a category query with the publishAt bound succeeds and hides the scheduled item; without the bound it is REFUSED', async () => {
        const byCategory = (bound) => query(collection(getDb(), 'news'), where('category', '==', 'missions'),
          ...(bound ? [where('publishAt', '<=', bound)] : []), orderBy('publishAt', 'desc'), limit(30));
        const snap = await assertSucceeds(getDocs(byCategory(tsFromNow(-5 * 60_000))));
        assert.deepEqual(snap.docs.map((d) => d.id), [PUBLISHED]);
        await assertFails(getDocs(byCategory(null)));
      });

      test('a query whose bound is in the future is REFUSED', async () => {
        await assertFails(getDocs(recentQuery(getDb(), tsFromNow(2 * DAY_MS))));
        await assertFails(getDocs(pinnedQuery(getDb(), tsFromNow(2 * DAY_MS))));
      });

      test('a query with no publishAt constraint is REFUSED', async () => {
        await assertFails(getDocs(collection(getDb(), 'news')));
        await assertFails(getDocs(query(collection(getDb(), 'news'), where('pinned', '==', true))));
      });

      test('get of a published item succeeds; get of a scheduled item is REFUSED', async () => {
        await assertSucceeds(getDoc(doc(getDb(), 'news', PUBLISHED)));
        await assertFails(getDoc(doc(getDb(), 'news', SCHEDULED)));
      });
    });
  }

  test('an admin CAN get a scheduled item and list without a publishAt constraint', async () => {
    await assertSucceeds(getDoc(doc(adminDb, 'news', SCHEDULED)));
    const snap = await assertSucceeds(getDocs(collection(adminDb, 'news')));
    assert.equal(snap.size, 2);
  });

  test('an admin CAN create, update and delete news', async () => {
    const data = { title: 'T', summary: 's', body: 'b', publishAt: tsFromNow(0) };
    await assertSucceeds(setDoc(doc(adminDb, 'news', 'new1'), data));
    await assertSucceeds(updateDoc(doc(adminDb, 'news', 'new1'), { title: 'T2' }));
    await assertSucceeds(deleteDoc(doc(adminDb, 'news', 'new1')));
  });

  test('unauthenticated, attendee and worker CANNOT create or update news', async () => {
    const data = { title: 'T', summary: 's', body: 'b', publishAt: tsFromNow(0) };
    for (const db of [unauthedDb, attendee1Db, workerDb]) {
      await assertFails(setDoc(doc(db, 'news', 'new1'), data));
      await assertFails(updateDoc(doc(db, 'news', PUBLISHED), { title: 'Tampered' }));
      await assertFails(deleteDoc(doc(db, 'news', PUBLISHED)));
    }
  });
});

describe('newsDrafts', () => {
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('newsDrafts/d1').set({ title: 'Draft' });
    });
  });

  test('an admin CAN read and write', async () => {
    await assertSucceeds(getDoc(doc(adminDb, 'newsDrafts', 'd1')));
    await assertSucceeds(getDocs(collection(adminDb, 'newsDrafts')));
    await assertSucceeds(setDoc(doc(adminDb, 'newsDrafts', 'd2'), { title: 'Another' }));
    await assertSucceeds(deleteDoc(doc(adminDb, 'newsDrafts', 'd2')));
  });

  test('unauthenticated, attendee and worker CANNOT read or write', async () => {
    for (const db of [unauthedDb, attendee1Db, workerDb]) {
      await assertFails(getDoc(doc(db, 'newsDrafts', 'd1')));
      await assertFails(getDocs(collection(db, 'newsDrafts')));
      await assertFails(setDoc(doc(db, 'newsDrafts', 'd2'), { title: 'x' }));
      await assertFails(updateDoc(doc(db, 'newsDrafts', 'd1'), { title: 'x' }));
      await assertFails(deleteDoc(doc(db, 'newsDrafts', 'd1')));
    }
  });
});

// ---- admins -----------------------------------------------------------------------------------

describe('admins', () => {
  test('a user CAN read their own admins/{ownUid}', async () => {
    await assertSucceeds(getDoc(doc(attendee1Db, 'admins', ATTENDEE1)));
  });

  test('a user CANNOT read another uid\'s admins doc', async () => {
    await assertFails(getDoc(doc(attendee1Db, 'admins', ADMIN_UID)));
  });

  test('an admin CAN read another uid\'s admins doc (roster management page)', async () => {
    await assertSucceeds(getDoc(doc(adminDb, 'admins', ATTENDEE1)));
  });

  test('an admin CAN create another admin', async () => {
    await assertSucceeds(setDoc(doc(adminDb, 'admins', 'newAdmin'), { email: 'new@example.com' }));
  });

  test('an admin CANNOT write their OWN admins doc (last-admin lockout guard)', async () => {
    await assertFails(setDoc(doc(adminDb, 'admins', ADMIN_UID), { note: 'overwrite' }));
  });

  test('an admin CANNOT delete their OWN admins doc (last-admin lockout guard)', async () => {
    await assertFails(deleteDoc(doc(adminDb, 'admins', ADMIN_UID)));
  });

  test('an admin CAN delete a DIFFERENT admin', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('admins/otherAdmin').set({ email: 'other@example.com' });
    });
    await assertSucceeds(deleteDoc(doc(adminDb, 'admins', 'otherAdmin')));
  });

  test('a non-admin CANNOT write admins/*', async () => {
    await assertFails(setDoc(doc(attendee1Db, 'admins', ATTENDEE1), { x: true }));
    await assertFails(setDoc(doc(workerDb, 'admins', 'newAdmin'), { x: true }));
  });
});

// ---- workers (booth worker roster) ------------------------------------------------------------

describe('workers', () => {
  test('a worker CAN read their own workers/{ownUid}', async () => {
    await assertSucceeds(getDoc(doc(workerDb, 'workers', WORKER_UID)));
  });

  test('an attendee CANNOT read another uid\'s workers doc', async () => {
    await assertFails(getDoc(doc(attendee1Db, 'workers', WORKER_UID)));
  });

  test('an admin CAN read and write the worker roster', async () => {
    await assertSucceeds(getDoc(doc(adminDb, 'workers', WORKER_UID)));
    await assertSucceeds(setDoc(doc(adminDb, 'workers', 'newWorker'), { email: 'w@example.com' }));
    await assertSucceeds(deleteDoc(doc(adminDb, 'workers', 'newWorker')));
  });

  test('a worker CANNOT add themselves or anyone else to the roster', async () => {
    await assertFails(setDoc(doc(workerDb, 'workers', 'newWorker'), { x: true }));
    await assertFails(setDoc(doc(workerDb, 'workers', WORKER_UID), { x: true }));
  });

  test('a worker is NOT an admin (roster membership does not confer admin)', async () => {
    await assertFails(setDoc(doc(workerDb, 'media', 'x'), { foo: 'bar' }));
    await assertFails(getDoc(doc(workerDb, 'boothCodes', 'b1')));
  });
});

// ---- formerStaff (admin-only email -> UID mapping) -------------------------------------------

describe('formerStaff', () => {
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('formerStaff/oldWorker').set(validFormerStaffPayload());
    });
  });

  test('an admin CAN read a record by id', async () => {
    await assertSucceeds(getDoc(doc(adminDb, 'formerStaff', 'oldWorker')));
  });

  test('an admin CAN query the collection by email', async () => {
    await assertSucceeds(
      getDocs(query(collection(adminDb, 'formerStaff'), where('email', '==', 'old@example.com'))),
    );
  });

  test('an admin CAN create, update and delete a record', async () => {
    await assertSucceeds(
      setDoc(doc(adminDb, 'formerStaff', 'abc'), validFormerStaffPayload({ uid: 'abc' })),
    );
    await assertSucceeds(updateDoc(doc(adminDb, 'formerStaff', 'abc'), { lastRole: 'admin' }));
    await assertSucceeds(deleteDoc(doc(adminDb, 'formerStaff', 'abc')));
    await assertSucceeds(deleteDoc(doc(adminDb, 'formerStaff', 'oldWorker')));
  });

  test('a worker CANNOT read, query or write', async () => {
    await assertFails(getDoc(doc(workerDb, 'formerStaff', 'oldWorker')));
    await assertFails(
      getDocs(query(collection(workerDb, 'formerStaff'), where('email', '==', 'old@example.com'))),
    );
    await assertFails(
      setDoc(doc(workerDb, 'formerStaff', 'abc'), validFormerStaffPayload({ uid: 'abc' })),
    );
    await assertFails(updateDoc(doc(workerDb, 'formerStaff', 'oldWorker'), { lastRole: 'admin' }));
    await assertFails(deleteDoc(doc(workerDb, 'formerStaff', 'oldWorker')));
  });

  test('a signed-in attendee CANNOT read or write', async () => {
    await assertFails(getDoc(doc(attendee1Db, 'formerStaff', 'oldWorker')));
    await assertFails(getDocs(collection(attendee1Db, 'formerStaff')));
    await assertFails(
      setDoc(doc(attendee1Db, 'formerStaff', 'abc'), validFormerStaffPayload({ uid: 'abc' })),
    );
    await assertFails(deleteDoc(doc(attendee1Db, 'formerStaff', 'oldWorker')));
  });

  test('an unauthenticated client CANNOT read or write', async () => {
    await assertFails(getDoc(doc(unauthedDb, 'formerStaff', 'oldWorker')));
    await assertFails(getDocs(collection(unauthedDb, 'formerStaff')));
    await assertFails(
      setDoc(doc(unauthedDb, 'formerStaff', 'abc'), validFormerStaffPayload({ uid: 'abc' })),
    );
    await assertFails(deleteDoc(doc(unauthedDb, 'formerStaff', 'oldWorker')));
  });

  test('an admin CANNOT create a record whose uid disagrees with its key', async () => {
    await assertFails(
      setDoc(doc(adminDb, 'formerStaff', 'abc'), validFormerStaffPayload({ uid: 'xyz' })),
    );
  });

  test('an admin CANNOT update a record to a mismatched uid', async () => {
    await assertFails(updateDoc(doc(adminDb, 'formerStaff', 'oldWorker'), { uid: 'xyz' }));
  });
});

// ---- boothCodes (admin-only, never public) ---------------------------------------------------

describe('boothCodes', () => {
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('boothCodes/b1').set({ code: 'ABCD-EFGH-JKLM-NPQR' });
    });
  });

  test('unauthenticated CANNOT read boothCodes/{id}', async () => {
    await assertFails(getDoc(doc(unauthedDb, 'boothCodes', 'b1')));
  });

  test('a signed-in non-admin CANNOT read boothCodes/{id}', async () => {
    await assertFails(getDoc(doc(attendee1Db, 'boothCodes', 'b1')));
  });

  test('admin CAN read and write boothCodes/{id}', async () => {
    await assertSucceeds(getDoc(doc(adminDb, 'boothCodes', 'b1')));
    await assertSucceeds(setDoc(doc(adminDb, 'boothCodes', 'b2'), { code: 'WXYZ-1234-5678-90AB' }));
  });
});

// ---- runs -------------------------------------------------------------------------------------

describe('runs', () => {
  test('attendee1 CAN create runs/h1_attendee1 with a valid payload', async () => {
    await assertSucceeds(
      setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload()),
    );
  });

  test('attendee1 CANNOT create runs/h1_attendee2 (someone else\'s uid in payload)', async () => {
    await assertFails(
      setDoc(
        doc(attendee1Db, 'runs', 'h1_attendee2'),
        validRunPayload({ id: 'h1_attendee2', uid: 'attendee2' }),
      ),
    );
  });

  test('attendee1 CANNOT create runs/wrongid (doc id not huntId_uid)', async () => {
    await assertFails(
      setDoc(doc(attendee1Db, 'runs', 'wrongid'), validRunPayload({ id: 'wrongid' })),
    );
  });

  test('attendee1 CANNOT create with id not equal to the doc id', async () => {
    await assertFails(
      setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload({ id: 'not_the_doc_id' })),
    );
  });

  test('attendee1 CANNOT create with a missing field (drop tier)', async () => {
    const payload = validRunPayload();
    delete payload.tier;
    await assertFails(setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), payload));
  });

  test('attendee1 CANNOT create with an extra field (evil)', async () => {
    await assertFails(
      setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload({ evil: true })),
    );
  });

  test('attendee1 CANNOT create with wrong-type or out-of-range visitedCount', async () => {
    await assertFails(
      setDoc(
        doc(attendee1Db, 'runs', 'h1_attendee1'),
        validRunPayload({ visitedCount: 'five' }),
      ),
    );
    await assertFails(
      setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload({ visitedCount: -1 })),
    );
  });

  test('attendee1 CANNOT create with an over-long name (121+ chars)', async () => {
    await assertFails(
      setDoc(
        doc(attendee1Db, 'runs', 'h1_attendee1'),
        validRunPayload({ name: 'A'.repeat(121) }),
      ),
    );
  });

  test('attendee1 CANNOT create with a missing field (drop churchName)', async () => {
    const payload = validRunPayload();
    delete payload.churchName;
    await assertFails(setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), payload));
  });

  test('attendee1 CANNOT create with an over-long churchName (161+ chars)', async () => {
    await assertFails(
      setDoc(
        doc(attendee1Db, 'runs', 'h1_attendee1'),
        validRunPayload({ churchName: 'A'.repeat(161) }),
      ),
    );
  });

  // churchOrgId is optional: older app builds write runs without it.
  test('attendee1 CAN create a run with no churchOrgId key (older app build)', async () => {
    const payload = validRunPayload();
    delete payload.churchOrgId;
    await assertSucceeds(setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), payload));
  });

  test('attendee1 CAN create a run with a digit-string churchOrgId', async () => {
    await assertSucceeds(
      setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload({ churchOrgId: '1001' })),
    );
  });

  test('attendee1 CAN create a run with a 20-digit churchOrgId', async () => {
    await assertSucceeds(
      setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload({ churchOrgId: '1'.repeat(20) })),
    );
  });

  test('attendee1 CAN create a run with churchOrgId null (typed by hand)', async () => {
    await assertSucceeds(
      setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload({ churchOrgId: null })),
    );
  });

  for (const [label, value] of [
    ['a non-digit string', '10a1'],
    ['an empty string', ''],
    ['a string with a newline', '1001\n'],
    ['a 21-digit string', '1'.repeat(21)],
    ['a number', 1001],
    ['a boolean', true],
    ['a map', { id: '1001' }],
  ]) {
    test(`attendee1 CANNOT create a run with churchOrgId as ${label}`, async () => {
      await assertFails(
        setDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), validRunPayload({ churchOrgId: value })),
      );
    });
  }

  test('attendee1 CAN update church fields together with churchOrgId', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload());
    });
    await assertSucceeds(
      updateDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), {
        churchName: 'Other Church',
        churchCity: 'Other City',
        churchOrgId: '2002',
      }),
    );
    await assertSucceeds(
      updateDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), {
        churchName: 'Typed By Hand',
        churchCity: 'Somewhere',
        churchOrgId: null,
      }),
    );
  });

  test('attendee1 CANNOT update churchOrgId to an invalid value', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload({ churchOrgId: '1001' }));
    });
    await assertFails(
      updateDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), { churchOrgId: 'not-digits' }),
    );
  });

  test('attendee1 CANNOT update a run to add an unknown key alongside churchOrgId', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload());
    });
    await assertFails(
      updateDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), { churchOrgId: '1001', evil: true }),
    );
  });

  test('attendee1 CAN update their own run', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload());
    });
    await assertSucceeds(
      updateDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), {
        completedAt: '2026-09-20T13:00:00.000Z',
        tier: 'gold',
        visitedCount: 12,
      }),
    );
  });

  test('attendee1 CANNOT change uid or huntId on update', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload());
    });
    await assertFails(
      updateDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), { uid: 'attendee2' }),
    );
    await assertFails(
      updateDoc(doc(attendee1Db, 'runs', 'h1_attendee1'), { huntId: 'h2' }),
    );
  });

  test('attendee2 CANNOT update attendee1\'s run', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload());
    });
    await assertFails(
      updateDoc(doc(attendee2Db, 'runs', 'h1_attendee1'), { visitedCount: 5 }),
    );
  });

  test('read: owner CAN, other attendee CANNOT, admin CAN', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload());
    });
    await assertSucceeds(getDoc(doc(attendee1Db, 'runs', 'h1_attendee1')));
    await assertFails(getDoc(doc(attendee2Db, 'runs', 'h1_attendee1')));
    await assertSucceeds(getDoc(doc(adminDb, 'runs', 'h1_attendee1')));
  });

  test('attendee1 CANNOT delete own run; admin CAN', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload());
    });
    await assertFails(deleteDoc(doc(attendee1Db, 'runs', 'h1_attendee1')));
    await assertSucceeds(deleteDoc(doc(adminDb, 'runs', 'h1_attendee1')));
  });
});

// ---- scans ------------------------------------------------------------------------------------

describe('scans', () => {
  test('attendee1 CAN create scans/h1_attendee1_b1 with a valid payload', async () => {
    await assertSucceeds(
      setDoc(doc(attendee1Db, 'scans', 'h1_attendee1_b1'), validScanPayload()),
    );
  });

  test('attendee1 CANNOT create when scanId != runId_boothId', async () => {
    await assertFails(
      setDoc(doc(attendee1Db, 'scans', 'wrong_scan_id'), validScanPayload()),
    );
  });

  test('attendee1 CANNOT create when runId != huntId_uid', async () => {
    await assertFails(
      setDoc(
        doc(attendee1Db, 'scans', 'h1_attendee1_b1'),
        validScanPayload({ runId: 'h1_someoneelse', id: 'h1_someoneelse_b1' }),
      ),
    );
  });

  test('attendee1 CANNOT create with another user\'s uid', async () => {
    await assertFails(
      setDoc(
        doc(attendee1Db, 'scans', 'h1_attendee1_b1'),
        validScanPayload({ uid: 'attendee2' }),
      ),
    );
  });

  test('re-creating the same scan doc with identical data SUCCEEDS (idempotent retry)', async () => {
    const payload = validScanPayload();
    await assertSucceeds(setDoc(doc(attendee1Db, 'scans', 'h1_attendee1_b1'), payload));
    await assertSucceeds(setDoc(doc(attendee1Db, 'scans', 'h1_attendee1_b1'), payload));
  });

  test('attendee2 CANNOT read attendee1\'s scan; admin CAN', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('scans/h1_attendee1_b1').set(validScanPayload());
    });
    await assertFails(getDoc(doc(attendee2Db, 'scans', 'h1_attendee1_b1')));
    await assertSucceeds(getDoc(doc(adminDb, 'scans', 'h1_attendee1_b1')));
  });
});

// ---- runs: booth worker access ----------------------------------------------------------------

describe('runs - worker access', () => {
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc('runs/h1_attendee1').set(
        validRunPayload({ completedAt: '2026-10-27T15:00:00.000Z', visitedCount: 12 }),
      );
    });
  });

  test('a worker CAN get a run by id (the scanned badge)', async () => {
    await assertSucceeds(getDoc(doc(workerDb, 'runs', 'h1_attendee1')));
  });

  test('a worker CAN list runs (needed for the typed short-code fallback)', async () => {
    await assertSucceeds(getDocs(collection(workerDb, 'runs')));
  });

  test('an attendee still CANNOT list all runs', async () => {
    await assertFails(getDocs(collection(attendee1Db, 'runs')));
  });

  test('an attendee CAN still list their own runs with a uid filter', async () => {
    await assertSucceeds(
      getDocs(query(collection(attendee1Db, 'runs'), where('uid', '==', ATTENDEE1))),
    );
  });

  test('a worker CANNOT write a run', async () => {
    await assertFails(
      setDoc(doc(workerDb, 'runs', 'h1_attendee1'), validRunPayload({ name: 'Tampered' })),
    );
  });
});

// ---- redemptions --------------------------------------------------------------------------------

/** A payload that satisfies `validRedemption()` in firestore.rules exactly. */
function validRedemptionPayload(overrides = {}) {
  return {
    id: 'h1_attendee1',
    huntId: 'h1',
    uid: 'attendee1',
    redeemedAt: '2026-10-27T16:00:00.000Z',
    redeemedBy: WORKER_UID,
    redeemedByEmail: 'worker@example.com',
    tier: 'Gold',
    verified: true,
    name: 'Test Attendee',
    email: 'attendee1@example.com',
    ...overrides,
  };
}

/** Seed a run directly, bypassing rules. `completedAt` null means an unfinished hunt. */
async function seedRun(completedAt) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc('runs/h1_attendee1').set(validRunPayload({ completedAt }));
  });
}

describe('redemptions', () => {
  describe('verified: true requires a completed run', () => {
    test('a worker CAN redeem a completed run', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
    });

    test('an admin CAN redeem a completed run', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertSucceeds(
        setDoc(doc(adminDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ redeemedBy: ADMIN_UID })),
      );
    });

    test('verified:true is REFUSED when the run does not exist', async () => {
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
    });

    test('verified:true is REFUSED when the run exists but completedAt is null', async () => {
      await seedRun(null);
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
    });
  });

  describe('verified: false is the offline attendee', () => {
    test('verified:false SUCCEEDS for a run that does not exist in Firestore', async () => {
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ verified: false })),
      );
    });

    test('verified:false SUCCEEDS for a run that exists but is unfinished', async () => {
      await seedRun(null);
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ verified: false })),
      );
    });

    test('omitting verified entirely is REFUSED', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      const { verified, ...noVerified } = validRedemptionPayload();
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), noVerified),
      );
    });

    test('a non-boolean verified is REFUSED', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ verified: 'true' })),
      );
    });
  });

  describe('once-only redemption', () => {
    test('a second create on the same run id is REFUSED and leaves the original intact', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ redeemedByEmail: 'second@example.com' })),
      );
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const snap = await getDoc(ctx.firestore().doc('redemptions/h1_attendee1'));
        assert.equal(snap.data().redeemedByEmail, 'worker@example.com');
      });
    });

    test('update is refused outright, even by an admin', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
      await assertFails(
        updateDoc(doc(adminDb, 'redemptions', 'h1_attendee1'), { tier: 'Platinum' }),
      );
    });

    test('an admin CAN delete a redemption, which frees the prize to be redeemed again', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
      await assertSucceeds(deleteDoc(doc(adminDb, 'redemptions', 'h1_attendee1')));
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
    });

    test('a worker CANNOT delete a redemption', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertSucceeds(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'), validRedemptionPayload()),
      );
      await assertFails(deleteDoc(doc(workerDb, 'redemptions', 'h1_attendee1')));
    });
  });

  describe('the record cannot be forged or misfiled', () => {
    test('redeemedBy MUST be the signed-in caller (audit trail is not forgeable)', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ redeemedBy: 'someOtherWorker' })),
      );
    });

    test('an admin CANNOT attribute a redemption to a worker either', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertFails(
        setDoc(doc(adminDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ redeemedBy: WORKER_UID })),
      );
    });

    test('the doc id MUST equal huntId_uid from the payload', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      // Doc id says attendee1's run; payload claims attendee2 owns it.
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ uid: 'attendee2' })),
      );
      // ...and the same for a mismatched huntId.
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ huntId: 'h2' })),
      );
    });

    test('id MUST equal the doc id', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ id: 'something_else' })),
      );
    });

    test('an unknown extra field is REFUSED', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertFails(
        setDoc(doc(workerDb, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ shareConsent: true })),
      );
    });

    test('an attendee CANNOT create their own redemption', async () => {
      await seedRun('2026-10-27T15:00:00.000Z');
      await assertFails(
        setDoc(doc(attendee1Db, 'redemptions', 'h1_attendee1'),
          validRedemptionPayload({ redeemedBy: ATTENDEE1 })),
      );
    });
  });

  describe('reads', () => {
    beforeEach(async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().doc('redemptions/h1_attendee1').set(validRedemptionPayload());
      });
    });

    test('a worker CAN get one redemption (the already-redeemed check)', async () => {
      await assertSucceeds(getDoc(doc(workerDb, 'redemptions', 'h1_attendee1')));
    });

    test('a worker CANNOT list redemptions', async () => {
      await assertFails(getDocs(collection(workerDb, 'redemptions')));
    });

    test('an admin CAN list redemptions (reporting)', async () => {
      await assertSucceeds(getDocs(collection(adminDb, 'redemptions')));
    });

    test('the attendee CAN get their own redemption; another attendee CANNOT', async () => {
      await assertSucceeds(getDoc(doc(attendee1Db, 'redemptions', 'h1_attendee1')));
      await assertFails(getDoc(doc(attendee2Db, 'redemptions', 'h1_attendee1')));
    });
  });
});

// ---- churches / baptismUpdates / baptismTotals (MB Baptisms) ------------------------------------

const YEAR = new Date().getUTCFullYear();
const ORG = '1001';

async function seedChurch(orgId = ORG, active = true) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc(`churches/${orgId}`).set({
      orgId, name: 'First Baptist', city: 'Springfield', active,
    });
  });
}

/** Seed an existing totals doc (and the update that produced it), bypassing rules. */
async function seedTotals(orgId = ORG, total = 5, updateCount = 1, lastUpdateId = 'old1') {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.doc(`baptismTotals/${orgId}_${YEAR}`).set({
      orgId, year: YEAR, total, updateCount,
      lastUpdatedAt: new Date(), lastUpdateId,
    });
    await db.doc(`baptismUpdates/${lastUpdateId}`).set(
      validUpdatePayload({ orgId, count: total, uid: 'someone' }),
    );
  });
}

/** An update document that satisfies the rules, apart from createdAt (see below). */
function validUpdatePayload(overrides = {}) {
  return {
    uid: ATTENDEE1,
    orgId: ORG,
    churchName: 'First Baptist',
    churchCity: 'Springfield',
    submitterName: 'Pat Pastor',
    count: 3,
    year: YEAR,
    churchNotFound: false,
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

function validTotalsPayload(updateId, overrides = {}) {
  return {
    orgId: ORG,
    year: YEAR,
    total: 3,
    updateCount: 1,
    lastUpdatedAt: serverTimestamp(),
    lastUpdateId: updateId,
    ...overrides,
  };
}

/**
 * Commit the update doc, totals doc and the submitter cooldown doc together, as the app's
 * transaction does. A batch is equivalent for rules purposes because getAfter/existsAfter see the
 * whole write set. Pass `update: null`, `totals: null` or `submitter: null` to omit one piece.
 * `who` is the uid whose submitter doc is written (defaults to the update's uid).
 */
async function commitReport(db, {
  updateId = 'u1', update = {}, totals = {}, totalsId = `${ORG}_${YEAR}`, submitter = {},
  who = (update && update.uid) || ATTENDEE1,
} = {}) {
  const batch = writeBatch(db);
  if (update !== null) batch.set(doc(db, 'baptismUpdates', updateId), validUpdatePayload(update));
  if (totals !== null) batch.set(doc(db, 'baptismTotals', totalsId), validTotalsPayload(updateId, totals));
  if (submitter !== null) batch.set(doc(db, 'baptismSubmitters', who), { lastAt: serverTimestamp(), ...submitter });
  return batch.commit();
}

/** A not-found update (no totals) plus its submitter doc. */
async function commitNotFound(db, updateId, payload, { submitter = {}, who = ATTENDEE1 } = {}) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'baptismUpdates', updateId), validUpdatePayload(payload));
  if (submitter !== null) batch.set(doc(db, 'baptismSubmitters', who), { lastAt: serverTimestamp(), ...submitter });
  return batch.commit();
}

/** Seed a submitter doc whose lastAt is `minutesAgo` minutes in the past, bypassing rules. */
async function seedSubmitter(uid, minutesAgo) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc(`baptismSubmitters/${uid}`).set({
      lastAt: new Date(Date.now() - minutesAgo * 60_000),
    });
  });
}

describe('churches', () => {
  test('unauthenticated and signed-in users CAN read churches', async () => {
    await seedChurch();
    await assertSucceeds(getDoc(doc(unauthedDb, 'churches', ORG)));
    await assertSucceeds(getDoc(doc(attendee1Db, 'churches', ORG)));
    await assertSucceeds(getDocs(collection(unauthedDb, 'churches')));
  });

  test('a non-admin CANNOT write, update or delete churches', async () => {
    await seedChurch();
    const data = { orgId: '2002', name: 'X', city: 'Y', active: true };
    await assertFails(setDoc(doc(attendee1Db, 'churches', '2002'), data));
    await assertFails(setDoc(doc(unauthedDb, 'churches', '2002'), data));
    await assertFails(updateDoc(doc(attendee1Db, 'churches', ORG), { active: false }));
    await assertFails(deleteDoc(doc(attendee1Db, 'churches', ORG)));
    await assertFails(setDoc(doc(workerDb, 'churches', '2002'), data));
  });

  test('an admin CAN create, update and delete churches', async () => {
    await assertSucceeds(setDoc(doc(adminDb, 'churches', '2002'),
      { orgId: '2002', name: 'X', city: 'Y', active: true }));
    await assertSucceeds(updateDoc(doc(adminDb, 'churches', '2002'), { active: false }));
    await assertSucceeds(deleteDoc(doc(adminDb, 'churches', '2002')));
  });
});

describe('baptismTotals / baptismUpdates: found-church reports', () => {
  beforeEach(async () => {
    await seedChurch();
  });

  test('anyone CAN read baptismTotals', async () => {
    await seedTotals();
    await assertSucceeds(getDoc(doc(unauthedDb, 'baptismTotals', `${ORG}_${YEAR}`)));
    await assertSucceeds(getDoc(doc(attendee2Db, 'baptismTotals', `${ORG}_${YEAR}`)));
    await assertSucceeds(getDocs(collection(unauthedDb, 'baptismTotals')));
  });

  test('first report for a church/year CREATES the totals and update together', async () => {
    await assertSucceeds(commitReport(attendee1Db));
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const t = (await getDoc(ctx.firestore().doc(`baptismTotals/${ORG}_${YEAR}`))).data();
      assert.equal(t.total, 3);
      assert.equal(t.updateCount, 1);
      assert.equal(t.lastUpdateId, 'u1');
    });
  });

  test('a second report INCREMENTS total and updateCount', async () => {
    await assertSucceeds(commitReport(attendee1Db, { updateId: 'u1' }));
    await assertSucceeds(commitReport(attendee2Db, {
      updateId: 'u2',
      update: { uid: ATTENDEE2, count: 4 },
      totals: { total: 7, updateCount: 2 },
    }));
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const t = (await getDoc(ctx.firestore().doc(`baptismTotals/${ORG}_${YEAR}`))).data();
      assert.equal(t.total, 7);
      assert.equal(t.updateCount, 2);
      assert.equal(t.lastUpdateId, 'u2');
    });
  });

  test('an increment of an existing (seeded) total succeeds', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    await assertSucceeds(commitReport(attendee1Db, {
      update: { count: 10 }, totals: { total: 15, updateCount: 2 },
    }));
  });

  test('create is REFUSED with the wrong total', async () => {
    await assertFails(commitReport(attendee1Db, { totals: { total: 4 } }));
  });

  test('create is REFUSED with updateCount other than 1', async () => {
    await assertFails(commitReport(attendee1Db, { totals: { updateCount: 2 } }));
  });

  test('increment is REFUSED with the wrong total (too big, unchanged, or replaced)', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    await assertFails(commitReport(attendee1Db, { update: { count: 3 }, totals: { total: 100, updateCount: 2 } }));
    await assertFails(commitReport(attendee1Db, { update: { count: 3 }, totals: { total: 5, updateCount: 2 } }));
    await assertFails(commitReport(attendee1Db, { update: { count: 3 }, totals: { total: 3, updateCount: 2 } }));
  });

  test('increment is REFUSED with the wrong updateCount', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    await assertFails(commitReport(attendee1Db, { update: { count: 3 }, totals: { total: 8, updateCount: 1 } }));
    await assertFails(commitReport(attendee1Db, { update: { count: 3 }, totals: { total: 8, updateCount: 5 } }));
  });

  test('count 0, 501, negative, fractional and non-int are REFUSED', async () => {
    for (const count of [0, 501, -1, 1.5, '3', null]) {
      await assertFails(commitReport(attendee1Db, { update: { count }, totals: { total: 3 } }));
    }
    // And the boundaries are accepted.
    await assertSucceeds(commitReport(attendee1Db, { updateId: 'lo', update: { count: 1 }, totals: { total: 1 } }));
    await assertSucceeds(commitReport(attendee2Db, {
      updateId: 'hi', update: { uid: ATTENDEE2, count: 500 }, totals: { total: 501, updateCount: 2 },
    }));
  });

  test('an extra key on the update or totals doc is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { update: { evil: true } }));
    await assertFails(commitReport(attendee1Db, { totals: { evil: true } }));
  });

  test('a missing key on the update or totals doc is REFUSED', async () => {
    const noName = validUpdatePayload();
    delete noName.submitterName;
    const b1 = writeBatch(attendee1Db);
    b1.set(doc(attendee1Db, 'baptismUpdates', 'u1'), noName);
    b1.set(doc(attendee1Db, 'baptismTotals', `${ORG}_${YEAR}`), validTotalsPayload('u1'));
    await assertFails(b1.commit());

    const noTotal = validTotalsPayload('u1');
    delete noTotal.total;
    const b2 = writeBatch(attendee1Db);
    b2.set(doc(attendee1Db, 'baptismUpdates', 'u1'), validUpdatePayload());
    b2.set(doc(attendee1Db, 'baptismTotals', `${ORG}_${YEAR}`), noTotal);
    await assertFails(b2.commit());
  });

  test('string length limits on the update are enforced', async () => {
    await assertFails(commitReport(attendee1Db, { update: { churchName: '' } }));
    await assertFails(commitReport(attendee1Db, { update: { churchName: 'A'.repeat(161) } }));
    await assertFails(commitReport(attendee1Db, { update: { churchCity: '' } }));
    await assertFails(commitReport(attendee1Db, { update: { churchCity: 'A'.repeat(101) } }));
    await assertFails(commitReport(attendee1Db, { update: { submitterName: '' } }));
    await assertFails(commitReport(attendee1Db, { update: { submitterName: 'A'.repeat(101) } }));
  });

  test('a wrong year is REFUSED (update and totals consistent with each other)', async () => {
    const last = YEAR - 1;
    await assertFails(commitReport(attendee1Db, {
      update: { year: last }, totals: { year: last }, totalsId: `${ORG}_${last}`,
    }));
  });

  test('a year that does not match the totals doc id is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { totalsId: `${ORG}_${YEAR - 1}` }));
    await assertFails(commitReport(attendee1Db, { totalsId: `9999_${YEAR}` }));
  });

  test('a client-set createdAt or lastUpdatedAt is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { update: { createdAt: Timestamp.now() } }));
    await assertFails(commitReport(attendee1Db, { update: { createdAt: Timestamp.fromDate(new Date('2020-01-01')) } }));
    await assertFails(commitReport(attendee1Db, { totals: { lastUpdatedAt: Timestamp.now() } }));
  });

  test('a mismatched orgId between update and totals is REFUSED', async () => {
    await seedChurch('2002');
    await assertFails(commitReport(attendee1Db, { update: { orgId: '2002' } }));
    await assertFails(commitReport(attendee1Db, { totals: { orgId: '2002' } }));
  });

  test('an orgId for a church that does not exist is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, {
      update: { orgId: '777' }, totals: { orgId: '777' }, totalsId: `777_${YEAR}`,
    }));
  });

  test('an update doc WITHOUT the totals write is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { totals: null }));
    // A stale totals doc whose lastUpdateId points at an EXISTING update does not satisfy it either.
    await seedTotals(ORG, 5, 1, 'old1');
    await assertFails(commitReport(attendee1Db, { updateId: 'u9', totals: null }));
  });

  test('a totals write WITHOUT the update doc is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { update: null }));
    await seedTotals(ORG, 5, 1, 'old1');
    await assertFails(commitReport(attendee1Db, { update: null, totals: { total: 8, updateCount: 2 } }));
  });

  test('a totals write that reuses an EXISTING update id is REFUSED', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    // Replay the old update's id against a fresh bump: totals only.
    await assertFails(commitReport(attendee1Db, {
      updateId: 'old1', update: null, totals: { total: 8, updateCount: 2 },
    }));
    // New update doc 'u2' written, but the totals point at the pre-existing 'old1'.
    const batch = writeBatch(attendee1Db);
    batch.set(doc(attendee1Db, 'baptismUpdates', 'u2'), validUpdatePayload());
    batch.set(doc(attendee1Db, 'baptismSubmitters', ATTENDEE1), { lastAt: serverTimestamp() });
    batch.set(doc(attendee1Db, 'baptismTotals', `${ORG}_${YEAR}`),
      validTotalsPayload('old1', { total: 8, updateCount: 2 }));
    await assertFails(batch.commit());
  });

  test('someone else\'s uid on the update is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { update: { uid: ATTENDEE2 }, who: ATTENDEE1 }));
  });

  test('an unauthenticated client CANNOT report', async () => {
    await assertFails(commitReport(unauthedDb, { update: { uid: ATTENDEE1 } }));
  });

  test('a standalone totals write by a client is REFUSED (no cheating the total)', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    await assertFails(setDoc(doc(attendee1Db, 'baptismTotals', `${ORG}_${YEAR}`),
      validTotalsPayload('old1', { total: 9999, updateCount: 2, lastUpdatedAt: serverTimestamp() })));
    await assertFails(updateDoc(doc(attendee1Db, 'baptismTotals', `${ORG}_${YEAR}`), { total: 9999 }));
  });

  test('a non-admin CANNOT delete totals or updates', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    await assertFails(deleteDoc(doc(attendee1Db, 'baptismTotals', `${ORG}_${YEAR}`)));
    await assertFails(deleteDoc(doc(attendee1Db, 'baptismUpdates', 'old1')));
    await assertFails(deleteDoc(doc(unauthedDb, 'baptismTotals', `${ORG}_${YEAR}`)));
  });

  test('an admin CAN correct totals directly and delete totals and updates', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    await assertSucceeds(updateDoc(doc(adminDb, 'baptismTotals', `${ORG}_${YEAR}`), { total: 2 }));
    await assertSucceeds(setDoc(doc(adminDb, 'baptismTotals', `${ORG}_${YEAR - 1}`), { anything: 1 }));
    await assertSucceeds(updateDoc(doc(adminDb, 'baptismUpdates', 'old1'), { count: 2 }));
    await assertSucceeds(deleteDoc(doc(adminDb, 'baptismUpdates', 'old1')));
    await assertSucceeds(deleteDoc(doc(adminDb, 'baptismTotals', `${ORG}_${YEAR}`)));
  });

  test('a non-admin CANNOT update an existing update doc', async () => {
    await seedTotals(ORG, 5, 1, 'old1');
    await assertFails(updateDoc(doc(attendee1Db, 'baptismUpdates', 'old1'), { count: 1 }));
  });
});

describe('baptismUpdates: church not found', () => {
  const notFound = (overrides = {}) => ({
    orgId: null, churchNotFound: true, churchName: 'Unlisted Church', ...overrides,
  });

  test('a churchNotFound update with orgId null succeeds WITHOUT a totals write', async () => {
    await assertSucceeds(
      commitNotFound(attendee1Db, 'n1', notFound()),
    );
  });

  test('churchNotFound with an orgId is REFUSED', async () => {
    await seedChurch();
    await assertFails(
      commitNotFound(attendee1Db, 'n1', notFound({ orgId: ORG })),
    );
  });

  test('churchNotFound false with orgId null is REFUSED', async () => {
    await assertFails(
      commitNotFound(attendee1Db, 'n1', notFound({ churchNotFound: false })),
    );
  });

  test('a churchNotFound update still validates count, uid and createdAt', async () => {
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound({ count: 0 })));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound({ count: 501 })));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound({ uid: ATTENDEE2 }), { who: ATTENDEE1 }));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound({ createdAt: Timestamp.now() })));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound({ year: YEAR - 1 })));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound({ evil: 1 })));
  });

  test('an unauthenticated client CANNOT create a churchNotFound update', async () => {
    await assertFails(setDoc(doc(unauthedDb, 'baptismUpdates', 'n1'), validUpdatePayload(notFound())));
  });

  test('a churchNotFound update cannot be used to drive a totals write', async () => {
    await seedChurch();
    // totals bound to a not-found update (orgId null) must fail.
    const batch = writeBatch(attendee1Db);
    batch.set(doc(attendee1Db, 'baptismUpdates', 'n1'), validUpdatePayload(notFound()));
    batch.set(doc(attendee1Db, 'baptismSubmitters', ATTENDEE1), { lastAt: serverTimestamp() });
    batch.set(doc(attendee1Db, 'baptismTotals', `${ORG}_${YEAR}`), validTotalsPayload('n1'));
    await assertFails(batch.commit());
  });

  test('reads: the owner CAN get their own update; others, anon and non-admin list CANNOT', async () => {
    await assertSucceeds(
      commitNotFound(attendee1Db, 'n1', notFound()),
    );
    await assertSucceeds(getDoc(doc(attendee1Db, 'baptismUpdates', 'n1')));
    await assertFails(getDoc(doc(attendee2Db, 'baptismUpdates', 'n1')));
    await assertFails(getDoc(doc(unauthedDb, 'baptismUpdates', 'n1')));
    await assertFails(getDocs(collection(attendee1Db, 'baptismUpdates')));
    await assertFails(getDocs(query(collection(attendee1Db, 'baptismUpdates'), where('uid', '==', ATTENDEE1))));
    await assertSucceeds(getDoc(doc(adminDb, 'baptismUpdates', 'n1')));
    await assertSucceeds(getDocs(collection(adminDb, 'baptismUpdates')));
  });

  test('a signed-in user CAN get a nonexistent update id (retry existence check); anon cannot', async () => {
    const snap = await assertSucceeds(getDoc(doc(attendee1Db, 'baptismUpdates', 'missing')));
    assert.equal(snap.exists(), false);
    await assertFails(getDoc(doc(unauthedDb, 'baptismUpdates', 'missing')));
  });

  test('re-writing the SAME update id with another totals bump is REFUSED (no double count)', async () => {
    await seedChurch();
    await assertSucceeds(commitReport(attendee1Db, { updateId: 'u1' }));
    await seedSubmitter(ATTENDEE1, 11); // cooldown elapsed, so only the id reuse can refuse this
    await assertFails(commitReport(attendee1Db, {
      updateId: 'u1', totals: { total: 6, updateCount: 2 },
    }));
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const t = (await getDoc(ctx.firestore().doc(`baptismTotals/${ORG}_${YEAR}`))).data();
      assert.equal(t.total, 3);
    });
  });

  test('a non-admin CANNOT delete an update; an admin CAN', async () => {
    await assertSucceeds(
      commitNotFound(attendee1Db, 'n1', notFound()),
    );
    await assertFails(deleteDoc(doc(attendee1Db, 'baptismUpdates', 'n1')));
    await assertSucceeds(deleteDoc(doc(adminDb, 'baptismUpdates', 'n1')));
  });
});

describe('baptismSubmitters cooldown', () => {
  const notFound = (o = {}) => ({ orgId: null, churchNotFound: true, churchName: 'Unlisted', ...o });

  beforeEach(async () => {
    await seedChurch();
  });

  test('a first-ever update with a submitter create succeeds (both paths)', async () => {
    await assertSucceeds(commitReport(attendee1Db));
    await assertSucceeds(commitNotFound(attendee2Db, 'n1', notFound({ uid: ATTENDEE2 }), { who: ATTENDEE2 }));
  });

  test('a second update within 10 minutes is REFUSED (5 min ago), allowed after (11 min ago)', async () => {
    await seedSubmitter(ATTENDEE1, 5);
    await assertFails(commitReport(attendee1Db));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound()));
    await seedSubmitter(ATTENDEE1, 11);
    await assertSucceeds(commitReport(attendee1Db));
    await seedSubmitter(ATTENDEE1, 11);
    await assertSucceeds(commitNotFound(attendee1Db, 'n2', notFound()));
  });

  test('back-to-back updates by the same user: the second is REFUSED', async () => {
    await assertSucceeds(commitNotFound(attendee1Db, 'n1', notFound()));
    await assertFails(commitNotFound(attendee1Db, 'n2', notFound()));
    await assertFails(commitReport(attendee1Db, { updateId: 'u2' }));
  });

  test('another user is not affected by someone else\'s cooldown', async () => {
    await seedSubmitter(ATTENDEE1, 1);
    await assertSucceeds(commitNotFound(attendee2Db, 'n1', notFound({ uid: ATTENDEE2 }), { who: ATTENDEE2 }));
  });

  test('an update WITHOUT the submitter write is REFUSED (found and not-found), even with no prior doc', async () => {
    await assertFails(commitReport(attendee1Db, { submitter: null }));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound(), { submitter: null }));
    // ...and with a stale old submitter doc present (11 min ago) but not bumped.
    await seedSubmitter(ATTENDEE1, 11);
    await assertFails(commitReport(attendee1Db, { submitter: null }));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound(), { submitter: null }));
  });

  test('a submitter lastAt that is not request.time is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { submitter: { lastAt: Timestamp.now() } }));
    await assertFails(commitNotFound(attendee1Db, 'n1', notFound(), { submitter: { lastAt: Timestamp.now() } }));
    await assertFails(setDoc(doc(attendee1Db, 'baptismSubmitters', ATTENDEE1),
      { lastAt: Timestamp.fromDate(new Date('2030-01-01')) }));
  });

  test('an extra or missing key on the submitter doc is REFUSED', async () => {
    await assertFails(commitReport(attendee1Db, { submitter: { evil: true } }));
    await assertFails(setDoc(doc(attendee1Db, 'baptismSubmitters', ATTENDEE1), {}));
    await assertFails(setDoc(doc(attendee1Db, 'baptismSubmitters', ATTENDEE1),
      { lastAt: serverTimestamp(), other: 1 }));
  });

  test('writing ANOTHER uid\'s submitter doc is REFUSED', async () => {
    await assertFails(setDoc(doc(attendee1Db, 'baptismSubmitters', ATTENDEE2), { lastAt: serverTimestamp() }));
    await seedSubmitter(ATTENDEE2, 60);
    await assertFails(setDoc(doc(attendee1Db, 'baptismSubmitters', ATTENDEE2), { lastAt: serverTimestamp() }));
    await assertFails(setDoc(doc(unauthedDb, 'baptismSubmitters', ATTENDEE1), { lastAt: serverTimestamp() }));
  });

  test('the owner CAN get their own submitter doc; others and anon cannot; list refused', async () => {
    await seedSubmitter(ATTENDEE1, 5);
    await assertSucceeds(getDoc(doc(attendee1Db, 'baptismSubmitters', ATTENDEE1)));
    await assertFails(getDoc(doc(attendee2Db, 'baptismSubmitters', ATTENDEE1)));
    await assertFails(getDoc(doc(unauthedDb, 'baptismSubmitters', ATTENDEE1)));
    await assertFails(getDocs(collection(attendee1Db, 'baptismSubmitters')));
    await assertSucceeds(getDoc(doc(adminDb, 'baptismSubmitters', ATTENDEE1)));
    await assertSucceeds(getDocs(collection(adminDb, 'baptismSubmitters')));
  });

  test('a non-admin CANNOT delete a submitter doc (cannot reset their own cooldown)', async () => {
    await seedSubmitter(ATTENDEE1, 5);
    await assertFails(deleteDoc(doc(attendee1Db, 'baptismSubmitters', ATTENDEE1)));
  });

  test('an admin CAN write and delete any submitter doc, even inside the cooldown', async () => {
    await seedSubmitter(ATTENDEE1, 1);
    await assertSucceeds(setDoc(doc(adminDb, 'baptismSubmitters', ATTENDEE1), { lastAt: new Date(0) }));
    await assertSucceeds(setDoc(doc(adminDb, 'baptismSubmitters', 'newUid'), { anything: 1 }));
    await assertSucceeds(deleteDoc(doc(adminDb, 'baptismSubmitters', ATTENDEE1)));
  });
});

// ---- default deny on an unlisted collection ---------------------------------------------------

describe('default deny', () => {
  test('admin CANNOT write to a collection with no match block', async () => {
    await assertFails(setDoc(doc(adminDb, 'randomStuff', 'x'), { foo: 'bar' }));
  });
});

// Sanity check that assert is actually wired up (guards against a silently-empty suite file).
test('sanity: node:assert is usable', () => {
  assert.equal(1 + 1, 2);
});
