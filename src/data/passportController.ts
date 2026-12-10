// Holds the phone's passport record and keeps it in step with the server: the hunts and booths listeners (closed in the
// background, like every other listener here) and the outbox flush. Screens change the record through `change`, which
// saves it and sends what is waiting. Same shape as alertsController: a plain controller over injected source and store.
import {
  applyBooths, applyHunts, backoffMs, dueItems, emptyState, HuntUnavailableError, isPermanentError, recordFailure, removeSent, startRun,
  type Attendee, type Booth, type Hunt, type OutboxItem, type PassportLocalState,
} from '../domain/passport';
import type { PassportStore } from './passportStore';

/** The server side of the passport: two live feeds and the writes. */
export interface PassportSource {
  /** Hunts with `active == true`. Returns the unsubscribe function. */
  watchHunts(onSnapshot: (s: { hunts: Hunt[]; fromCache: boolean }) => void): () => void;
  /** The whole booths collection. Returns the unsubscribe function. */
  watchBooths(onSnapshot: (s: { booths: Booth[]; fromCache: boolean }) => void): () => void;
  /** The whole booths collection once, with a time limit. Rejects with the Firestore error when it cannot be reached. */
  fetchBooths(): Promise<Booth[]>;
  /** The signed-in uid, signing in anonymously first if needed. Rejects when the device looks offline. */
  ensureSignedIn(): Promise<string>;
  /** Writes one outbox item to its deterministic id, with a time limit. Rejects with the Firestore error. */
  write(item: OutboxItem): Promise<void>;
}

export interface PassportControllerState {
  state: PassportLocalState;
  /** False until the saved record has been read. */
  loaded: boolean;
}

export function createPassportController(deps: { source: PassportSource; store: PassportStore; now?: () => number }) {
  const now = deps.now ?? Date.now;
  let current: PassportControllerState = { state: emptyState(), loaded: false };
  let huntsOff: (() => void) | null = null;
  let boothsOff: (() => void) | null = null;
  let active = false; // true from start()/resume() until pause()/stop(): whether the app is in the foreground
  let loading: Promise<void> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let mismatchLogged = false;
  let flushing: Promise<void> | null = null;
  let flushAgain = false;
  let saving: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();

  /** Replaces the record, tells the screens and saves it (saves run in order). */
  function commit(next: PassportLocalState): void {
    if (next === current.state) return;
    current = { ...current, state: next };
    listeners.forEach((l) => l());
    saving = saving.then(() => deps.store.save(next));
  }

  function openHunts() {
    huntsOff = deps.source.watchHunts(({ hunts, fromCache }) => {
      commit(applyHunts(current.state, hunts, fromCache));
      if (!fromCache) void flush('server'); // the server answered: the connection is back
    });
  }
  /** Booths are listened to only once a run exists, so attendees who never play do not read them. */
  function openBooths() {
    if (boothsOff || Object.keys(current.state.hunts).length === 0) return;
    boothsOff = deps.source.watchBooths(({ booths }) => {
      const before = current.state.outbox.length;
      commit(applyBooths(current.state, booths, new Date(now())));
      if (current.state.outbox.length !== before) void flush('booths'); // a completion was latched
    });
  }
  function closeAll() {
    huntsOff?.();
    boothsOff?.();
    huntsOff = boothsOff = null;
  }

  /** Sends the items that are due, in order. Never two at once (a second call joins the first and asks it to go round again); stops at the first transient failure. */
  function flush(_reason: string): Promise<void> {
    if (flushing) {
      flushAgain = true;
      return flushing;
    }
    const run = sendDue().finally(() => {
      flushing = null;
      scheduleRetry();
    });
    flushing = run;
    return run;
  }
  function clearRetry() {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
  }
  /** While the app is in the foreground, one timer for the item that blocks the queue: the first one still in its backoff (later items wait behind it, whatever their own times), so a retry needs no other trigger and the timer never fires with nothing to send. */
  function scheduleRetry() {
    clearRetry();
    if (!active) return;
    const at = now();
    const blocker = current.state.outbox.find((i) => i.lastAttemptAt !== null && at - i.lastAttemptAt < backoffMs(i.attempts));
    if (!blocker) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void flush('timer');
    }, blocker.lastAttemptAt! + backoffMs(blocker.attempts) - at);
  }
  async function sendDue(): Promise<void> {
    do {
      flushAgain = false;
      const due = dueItems(current.state.outbox, now());
      if (due.length === 0) return;
      let uid: string;
      try {
        uid = await deps.source.ensureSignedIn();
      } catch {
        return; // offline or auth unreachable: the next trigger retries
      }
      if (uid !== current.state.uid) {
        // A different account is signed in than the one the run was made for: its writes would be refused for the wrong
        // reason, and dropping them would lose the attendee's progress. Keep everything queued.
        if (!mismatchLogged) console.warn('[passport] signed in as a different user than the saved run; keeping the outbox queued');
        mismatchLogged = true;
        return;
      }
      for (const item of due) {
        try {
          await deps.source.write(item);
          commit({ ...current.state, outbox: removeSent(current.state.outbox, item) });
        } catch (err) {
          if (isPermanentError(err)) {
            console.warn(`[passport] dropping ${item.collection}/${item.docId}:`, (err as { code?: string }).code);
            commit({ ...current.state, outbox: removeSent(current.state.outbox, item) });
            continue;
          }
          commit({ ...current.state, outbox: recordFailure(current.state.outbox, item.docId, now()) });
          return;
        }
      }
    } while (flushAgain);
  }

  /** Applies a change from a screen (it may throw: nothing is changed then), saves it, opens the booths listener if a run now exists, and sends. */
  async function change(fn: (s: PassportLocalState) => PassportLocalState): Promise<void> {
    commit(fn(current.state));
    if (huntsOff) openBooths();
    await saving;
    void flush('change');
  }

  return {
    getState: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async start() {
      active = true;
      // Read the saved record once, after any save still running, so what is read is the newest.
      if (!current.loaded) {
        loading ??= saving.then(() => deps.store.load()).then((state) => {
          current = { state, loaded: true };
          listeners.forEach((l) => l());
        }).finally(() => (loading = null));
        await loading;
      }
      if (!active || huntsOff) return; // paused while storage was read, or already listening
      openHunts();
      openBooths();
      void flush('start');
    },
    change,
    /**
     * Signs in, reads the booths once and saves the run (its write is queued). Needs a connection: rejects, changing
     * nothing, so the start screen can say so. A hunt that is not published rejects with HuntUnavailableError;
     * starting a hunt that already has a run does nothing.
     */
    async startHunt(huntId: string, attendee: Attendee, shareConsent: boolean): Promise<void> {
      if (!current.state.availableHunts.some((h) => h.id === huntId)) throw new HuntUnavailableError();
      if (current.state.hunts[huntId]) return;
      const uid = await deps.source.ensureSignedIn();
      const booths = await deps.source.fetchBooths();
      const startedAt = new Date(now());
      await change((s) => startRun(s, { huntId, uid, attendee, booths, shareConsent, now: startedAt }));
    },
    flush,
    /** App went to the background: stop listening, so no reads are spent while nobody looks. */
    pause() {
      active = false;
      clearRetry();
      closeAll();
    },
    stop() {
      active = false;
      clearRetry();
      closeAll();
    },
    /** App came back: listen again and send what is waiting. */
    resume() {
      active = true;
      if (!current.loaded || huntsOff) return; // not loaded: start() opens them when it finishes
      openHunts();
      openBooths();
      void flush('resume');
    },
  };
}
