import { Alert, Platform } from 'react-native';

import { openSafeUrl } from '../html/openUrl';
import type { Flags } from '../data/flags';
import { APP_VERSION_CODE } from './version';

const TITLE = 'Update Available';
const MESSAGE = 'A new version of the app is available. Would you like to update?';

/** Asks Yes/No; resolves true for Yes. Web falls back to window.confirm, where Alert buttons do nothing. */
export function askToUpdate(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${TITLE}\n\n${MESSAGE}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      TITLE,
      MESSAGE,
      [
        { text: 'No', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Yes', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

const openStore = async (url: string) => {
  await openSafeUrl(url, { httpsOnly: true });
};

/** Plain-digit strings and non-negative whole numbers (Firestore may store either) count; anything else never prompts. */
const parseCode = (v: unknown): number => {
  if (typeof v === 'number') return Number.isInteger(v) && v >= 0 ? v : NaN;
  return typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN;
};

/** Returns a checker that, the first time the flags carry a newer version for this platform, asks once. */
export function createUpdatePrompter(deps: {
  platform: 'ios' | 'android';
  prompt?: () => Promise<boolean>;
  openUrl?: (url: string) => Promise<void>;
}) {
  const prompt = deps.prompt ?? askToUpdate;
  const openUrl = deps.openUrl ?? openStore;
  let shown = false;
  return async function check(flags: Flags): Promise<void> {
    if (shown) return;
    const ios = deps.platform === 'ios';
    const latest = parseCode(ios ? flags.versionIOS : flags.versionAndroid);
    if (!(latest > APP_VERSION_CODE)) return;
    shown = true;
    if (await prompt()) await openUrl(ios ? flags.linkIOS : flags.linkAndroid);
  };
}
