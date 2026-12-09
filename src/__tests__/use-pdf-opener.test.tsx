import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';

import type { PdfResult } from '../documents/openPdf';
import { usePdfOpener } from '../documents/usePdfOpener';

const mockOpenPdf = jest.fn<(source: unknown) => Promise<PdfResult>>();
jest.mock('../documents/openPdf', () => ({ openPdf: (s: unknown) => mockOpenPdf(s) }));

afterEach(() => {
  mockOpenPdf.mockReset();
});

describe('usePdfOpener', () => {
  it('ignores a second open while one is in progress, then accepts a new one', async () => {
    let finish!: (r: PdfResult) => void;
    mockOpenPdf.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const { result } = await renderHook(() => usePdfOpener());
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.open({ url: 'https://a.test/a.pdf' });
      void result.current.open({ url: 'https://a.test/b.pdf' });
    });
    expect(mockOpenPdf).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish({ ok: true });
      await first;
    });
    mockOpenPdf.mockResolvedValueOnce({ ok: true });
    await act(async () => {
      await result.current.open({ url: 'https://a.test/c.pdf' });
    });
    expect(mockOpenPdf).toHaveBeenCalledTimes(2);
  });
});
