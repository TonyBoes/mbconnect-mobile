import type { Flags } from '../data/flags';
import type { IconName } from '../ui/Icon';
import { isMeetingSeason } from './appMode';

export interface MenuItem {
  title: string;
  href: '/news' | '/calendar' | '/media' | '/baptisms' | '/meeting';
  icon: IconName;
}

/** The drawer's items: MB Baptisms needs the flag, Annual Meeting needs October or November in Chicago. */
export function menuItemsFor(flags: Pick<Flags, 'baptismUpdates'>, now: Date): MenuItem[] {
  const items: MenuItem[] = [
    { title: 'News', href: '/news', icon: 'newspaper-outline' },
    { title: 'Calendar', href: '/calendar', icon: 'calendar-outline' },
    { title: 'Media', href: '/media', icon: 'videocam-outline' },
  ];
  if (flags.baptismUpdates === true) items.push({ title: 'MB Baptisms', href: '/baptisms', icon: 'water-outline' });
  if (isMeetingSeason(now)) items.push({ title: 'Annual Meeting', href: '/meeting', icon: 'mic-outline' });
  return items;
}
