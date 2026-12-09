import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createBaptismSender } from '../data/sendBaptism';

// The Firebase boundary is faked: what matters here is which update id each write uses.

const mockWritten: string[] = [];
const mockUids: string[] = [];
let mockFailNext = 0;
let mockSeq = 0;
jest.mock('firebase/firestore', () => ({
  collection: () => ({}),
  doc: (target: any, path?: string, id?: string) => (path === 'baptismUpdates' && id ? { id, path } : path ? { id: id ?? 'x', path } : { id: `new-${++mockSeq}` }),
  serverTimestamp: () => 'ts',
  runTransaction: async (_db: unknown, fn: (tx: any) => Promise<void>) => {
    if (mockFailNext > 0) {
      mockFailNext--;
      throw Object.assign(new Error('boom'), { code: 'unavailable' });
    }
    await fn({ get: async () => ({ exists: () => false, data: () => undefined }), set: (ref: { id: string; path?: string }, data: any) => {
      if (ref.path === 'baptismUpdates') mockWritten.push(ref.id);
      if (ref.path === 'baptismUpdates') mockUids.push(data.uid);
    } });
  },
}));


const input = (n: number) => ({ church: { name: 'A', city: 'B', orgId: null }, submitterName: 'Pat', count: n, year: 2026 });
const make = () => {
  const auth: any = { authStateReady: async () => {}, currentUser: { uid: 'u1' } };
  return createBaptismSender({ db: {} as any, auth, signIn: async () => ({ user: { uid: 'u1' } }) });
};

beforeEach(() => {
  mockWritten.length = 0;
  mockFailNext = 0;
  mockSeq = 0;
  mockUids.length = 0;
});

describe('update id of a baptism send', () => {
  it('a retry after a failed send uses the same id, whatever the user edited', async () => {
    const send = make();
    mockFailNext = 1;
    await expect(send(input(3))).rejects.toThrow();
    await send(input(5));
    await send(input(6)); // success cleared it: a new id
    expect(mockWritten).toHaveLength(2);
    expect(mockWritten[0]).not.toBe(mockWritten[1]);
  });

  it('the same id survives several failures and edits, and is the one minted first', async () => {
    const send = make();
    mockFailNext = 2;
    await expect(send(input(3))).rejects.toThrow();
    await expect(send(input(4))).rejects.toThrow();
    await send(input(9));
    expect(mockWritten).toEqual(['new-1']);
  });

  it('writes with the user signed in right before the transaction', async () => {
    const auth: any = { authStateReady: async () => {}, currentUser: null };
    const send = createBaptismSender({ db: {} as any, auth, signIn: async () => { auth.currentUser = { uid: 'current' }; return { user: { uid: 'stale' } }; } });
    await send(input(2));
    expect(mockUids).toEqual(['current']);
  });
});
