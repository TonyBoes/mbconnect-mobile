import { APP_VERSION_CODE } from '../app-update/version';

// Shape of the `flags/current` document (owned by mbconnect-dashboard; read-only here) and the bundled fallback.
export interface Flags {
  alerts: boolean;
  livestream: boolean;
  livestreamLink?: string;
  versionAndroid: string;
  versionIOS: string;
  linkIOS: string;
  linkAndroid: string;
  year?: number;
  baptismUpdates?: boolean;
  /** First and last day of the annual meeting, 'YYYY-MM-DD' (Chicago dates). */
  meetingStart?: string;
  meetingEnd?: string;
  /** Dashboard override for the Home tab; missing = 'auto'. */
  appMode?: 'auto' | 'meeting' | 'yearRound';
}

export const initFlags: Flags = {
  alerts: false,
  livestream: false,
  livestreamLink: '#',
  versionAndroid: String(APP_VERSION_CODE),
  versionIOS: String(APP_VERSION_CODE),
  linkIOS: 'https://mobaptist.org/app',
  linkAndroid: 'https://mobaptist.org/app',
  year: 2026,
  baptismUpdates: false,
  meetingStart: '2026-10-26',
  meetingEnd: '2026-10-27',
};
