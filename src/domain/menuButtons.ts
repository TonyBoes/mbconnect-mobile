// Home menu buttons, ported from mbc-app (menu-button.model.ts, data.service.ts). Pure.
import type { IconName } from '../ui/Icon';

/** Shape of a `menuButtons` document (owned by mbconnect-dashboard). */
export interface MenuButton {
  id: string;
  label: string;
  /** Hidden entirely when false. */
  active: boolean;
  /** Ascending; ties broken by label. */
  priority: number;
  /** One of the names the admin tool offers (see ICONS). */
  icon?: string;
  /** When present and it loads, it fills the tile. */
  image?: string;
  /** Picture description (screen readers), from the dashboard. */
  imageAlt?: string;
  link: string;
  linkType: 'web' | 'pdf';
}

/** The icon names the admin tool offers, each mapped to its Ionicons outline name. */
const ICONS: Record<string, IconName> = {
  'document-text': 'document-text-outline',
  map: 'map-outline',
  ticket: 'ticket-outline',
  'information-circle': 'information-circle-outline',
  newspaper: 'newspaper-outline',
  link: 'link-outline',
  calendar: 'calendar-outline',
  people: 'people-outline',
  business: 'business-outline',
  school: 'school-outline',
  heart: 'heart-outline',
  megaphone: 'megaphone-outline',
  restaurant: 'restaurant-outline',
  car: 'car-outline',
  gift: 'gift-outline',
  'musical-notes': 'musical-notes-outline',
  book: 'book-outline',
  'help-circle': 'help-circle-outline',
  star: 'star-outline',
  storefront: 'storefront-outline',
};

export function menuButtonIcon(name: string | null | undefined): IconName {
  return (name && Object.prototype.hasOwnProperty.call(ICONS, name) ? ICONS[name] : ICONS.link) as IconName;
}

/** Active buttons, priority ascending then label. */
export function homeMenuButtons(all: MenuButton[]): MenuButton[] {
  return all.filter((b) => b.active === true).sort((a, b) => a.priority - b.priority || a.label.localeCompare(b.label));
}
