import { router } from 'expo-router';

// The one place the app asks for playback: Video, Audio and Watch Live all come here and open the player route.
// https only: anything else is ignored, so a bad link in the data cannot reach the player.
export type MediaKind = 'video' | 'audio';

export function isPlayableUrl(url: string | null | undefined): url is string {
  return !!url && /^https:\/\/[^\s/]/i.test(url.trim());
}

export function playMedia(kind: MediaKind, url: string | null | undefined): void {
  if (!isPlayableUrl(url)) return;
  router.push({ pathname: '/player', params: { kind, url: url.trim() } });
}
