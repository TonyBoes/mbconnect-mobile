import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';

import { featureAvailable, type Attendee, type PassportLocalState } from '../domain/passport';
import { useAppMode } from './AppModeProvider';
import { bindToAppState } from './appLifecycle';
import { createPassportController, type PassportSource } from './passportController';
import { passportSource } from './passportSource';
import type { PassportStore } from './passportStore';
import { passportStore } from './passportStoreInstance';

type Controller = ReturnType<typeof createPassportController>;
const Context = createContext<Controller | null>(null);

/** Keeps the passport record and its listeners going while `active` (and the app is in the foreground). */
export function PassportProvider({ children, active = true, source = passportSource, store = passportStore, now }: { children: React.ReactNode; active?: boolean; source?: PassportSource; store?: PassportStore; now?: () => number }) {
  const [controller] = useState(() => createPassportController({ source, store, now }));
  useEffect(() => {
    if (!active) return;
    void controller.start();
    return bindToAppState(controller);
  }, [controller, active]);
  return <Context.Provider value={controller}>{children}</Context.Provider>;
}

/** The app's provider: the passport runs in meeting mode only (a saved run waits on the phone otherwise). */
export function AppPassportProvider({ children }: { children: React.ReactNode }) {
  const { mode } = useAppMode();
  return <PassportProvider active={mode === 'meeting'}>{children}</PassportProvider>;
}

export interface PassportView {
  state: PassportLocalState;
  /** False until the saved record has been read. */
  loaded: boolean;
  startHunt(huntId: string, attendee: Attendee, shareConsent: boolean): Promise<void>;
  change: Controller['change'];
  flush: Controller['flush'];
}

export function usePassport(): PassportView {
  const controller = useContext(Context);
  if (!controller) throw new Error('usePassport needs a PassportProvider');
  const { state, loaded } = useSyncExternalStore(controller.subscribe, controller.getState);
  return { state, loaded, startHunt: controller.startHunt, change: controller.change, flush: controller.flush };
}

/** For the Home tile: whether to show it. False when there is no provider (screens that never show the passport). */
export function usePassportTile(): boolean {
  const controller = useContext(Context);
  const state = useSyncExternalStore(controller?.subscribe ?? noSubscribe, controller?.getState ?? getNothing);
  return state !== null && featureAvailable(state.state);
}
const noSubscribe = () => () => {};
const getNothing = () => null;
