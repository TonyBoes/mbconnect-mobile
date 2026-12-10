// Development aids around Firestore. Nothing here changes what the app shows.

const counts = { total: 0, byLabel: {} as Record<string, number> };

/**
 * Dev-only read counter: documents the server returned for a query, by label. A snapshot served from the device
 * costs nothing, so it is not counted. Read it in the browser console with `__mbcReads()`; zero it with `__mbcReadsReset()`.
 */
export function countReads(label: string, documents: number, fromCache: boolean): void {
  if (fromCache || documents === 0) return;
  counts.total += documents;
  counts.byLabel[label] = (counts.byLabel[label] ?? 0) + documents;
}
type Snap = { size: number; docChanges(): unknown[]; metadata: { fromCache: boolean } };
/**
 * One counter per attached listener. The first server answer returns the whole result set (billed in full, even
 * if the device's memory held some of it); later answers return only what changed.
 */
export function listenerReads(label: string): (snap: Snap) => void {
  let first = true;
  return (snap) => {
    if (snap.metadata.fromCache) return;
    countReads(label, first ? snap.size : snap.docChanges().length, false);
    first = false;
  };
}
export const readCounts = () => ({ total: counts.total, byLabel: { ...counts.byLabel } });
export function resetReadCounts(): void {
  counts.total = 0;
  counts.byLabel = {};
}
if (__DEV__) {
  Object.assign(globalThis, { __mbcReads: readCounts, __mbcReadsReset: resetReadCounts });
}

/**
 * Firestore's own log is silenced (see firebase.ts) because it prints `console.error` for every offline retry, which
 * shows as a red toast. Every listener reports its failure here instead. Unreachable is expected offline and stays
 * quiet; anything else (permission-denied, a missing index) is a real fault and shows as a warning.
 */
export function reportFirestoreError(label: string, e: { code?: string; message?: string }, kind: 'listener' | 'read' = 'listener'): void {
  if (e.code === 'unavailable') return;
  console.warn(`Firestore ${kind} "${label}" failed:`, `${e.code ?? 'unknown'}${e.message ? ` (${e.message})` : ''}`);
}
