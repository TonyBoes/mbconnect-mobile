import { afterEach, describe, expect, it, jest } from '@jest/globals';

import { readRedemption } from '../data/redemption';

const mockGetDoc = jest.fn<(...a: unknown[]) => Promise<unknown>>();
jest.mock('firebase/firestore', () => ({ doc: () => ({}), getDoc: (...a: unknown[]) => mockGetDoc(...a) }));

afterEach(() => { jest.restoreAllMocks(); mockGetDoc.mockReset(); });

describe('readRedemption', () => {
  it('logs a refused read by its code only, and still answers null', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockGetDoc.mockRejectedValue(Object.assign(new Error('Missing or insufficient permissions for secret-run-id'), { code: 'permission-denied' }));
    await expect(readRedemption({} as never, 'h1_u1')).resolves.toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    const text = warn.mock.calls[0].join(' ');
    expect(text).toContain('permission-denied');
    expect(text).not.toContain('secret-run-id');
  });

  it('logs a failed read (not offline) and rejects', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockGetDoc.mockRejectedValue(Object.assign(new Error('boom'), { code: 'deadline-exceeded' }));
    await expect(readRedemption({} as never, 'h1_u1')).rejects.toBeTruthy();
    expect(warn.mock.calls[0].join(' ')).toContain('deadline-exceeded');
  });
});
