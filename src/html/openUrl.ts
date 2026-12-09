import { Linking } from 'react-native';

import { isSafeUrl } from './parseHtml';

/** The one place the app opens a URL: https, mailto and tel only (https only when asked). Anything else is ignored. */
export function openSafeUrl(url: string | null | undefined, opts: { httpsOnly?: boolean } = {}): Promise<void> {
  if (!url || !isSafeUrl(url) || (opts.httpsOnly && !/^https:\/\//i.test(url.trim()))) return Promise.resolve();
  return Promise.resolve(Linking.openURL(url.trim())).then(
    () => undefined,
    () => undefined, // no app can open it: nothing to do
  );
}

/** Opens a URL the app built itself (a maps deep link), never one from content. Rejects when no app can open it. */
export function openOwnUrl(url: string): Promise<void> {
  return Promise.resolve(Linking.openURL(url)).then(() => undefined);
}
