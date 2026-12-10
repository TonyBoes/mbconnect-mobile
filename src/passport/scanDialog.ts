import type { ScanResult } from '../domain/passport';

/** What a dialog button does; the screen turns these into navigation. */
export type ScanAction =
  | { label: string; do: 'again' }
  | { label: string; do: 'back-to-hunt' }
  | { label: string; do: 'back-to-hunts' }
  | { label: string; do: 'complete' }
  | { label: string; do: 'open-hunt'; huntId: string };

export interface ScanDialogContent {
  title: string;
  message: string;
  actions: ScanAction[];
}

export const SCAN_ERROR: ScanDialogContent = {
  title: 'Something went wrong',
  message: 'Please try again. If it keeps happening, see a staff member.',
  actions: [{ label: 'Scan again', do: 'again' }, { label: 'Back to hunt', do: 'back-to-hunt' }],
};

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** The dialog for one scan result: its title, text and buttons (texts as in mbc-app). */
export function scanDialog(result: ScanResult): ScanDialogContent {
  const again: ScanAction = { label: 'Scan again', do: 'again' };
  const back: ScanAction = { label: 'Back to hunt', do: 'back-to-hunt' };
  switch (result.status) {
    case 'visited':
      return { title: 'Booth visited!', message: `${result.booth.name} is checked off.`, actions: [{ label: 'OK', do: result.completed ? 'complete' : 'back-to-hunt' }] };
    case 'already-visited':
      return { title: 'Already visited', message: `You've already visited ${result.booth.name}.`, actions: [again, back] };
    case 'other-hunt': {
      const { otherHunts, booth } = result;
      return {
        title: 'Different hunt',
        message: otherHunts.length > 0
          ? `${booth.name} counts toward ${joinNames(otherHunts.map((h) => h.name))}, not this hunt. Scan it from that hunt's screen to check it off there.`
          : `${booth.name} is part of a different hunt, so it doesn't count toward this one.`,
        // By id, never by name: two hunts may share a name.
        actions: [again, ...otherHunts.map((h): ScanAction => ({ label: `Go to ${h.name}`, do: 'open-hunt', huntId: h.id })), back],
      };
    }
    case 'window-closed':
      return { title: 'Scanning is closed', message: "Scanning isn't open for this hunt right now. Check the hunt's dates.", actions: [back] };
    case 'finished':
      return { title: 'This hunt is finished', message: "Your hunt has ended, so booths you scan now won't count.", actions: [{ label: 'Show my completion code', do: 'complete' }, back] };
    case 'hunt-not-started':
      return { title: 'Hunt not started', message: "You haven't started this hunt yet. Start it from the Booth Passport list, then scan.", actions: [{ label: 'Back to hunt', do: 'back-to-hunts' }] };
    case 'unrecognised':
      return { title: 'Not recognised', message: "That isn't a booth code.", actions: [again, back] };
  }
}
