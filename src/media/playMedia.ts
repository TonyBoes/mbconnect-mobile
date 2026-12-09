// The one place the archive asks for playback. Ticket 05 replaces the body with the full-screen player;
// until then nothing plays.
export type MediaKind = 'video' | 'audio';

export function playMedia(kind: MediaKind, url: string): void {
  void kind;
  void url;
}
