// THE token file. Every colour, space, size and type style in the app comes from here.
// Nothing outside src/theme may use a raw colour or a numeric font size, margin, padding or radius
// (enforced by src/__tests__/theme-rules.test.ts).
export type Status = { text: string; tint: string };
export type Colors = {
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string; // hairlines and dividers (decorative)
  controlBorder: string; // the edge of a text field, search box or bordered control (outlined button, church box, plain chip): >= 3:1 on page and surface
  brandNavy: string;
  onBrand: string;
  cream: string;
  primary: string;
  onPrimary: string; // label on a solid primary fill (filled button, selected chip)
  tan: string;
  success: Status;
  warning: Status;
  danger: Status;
  onDanger: string; // text on a solid danger fill (tab badge)
  logoBg: string; // logos are always shown on white, in both schemes
  scrim: string; // dim layer behind the drawer
};

export const light: Colors = {
  background: '#f2f2f7',
  surface: '#ffffff',
  text: '#1a1a1a',
  textSecondary: '#566f84',
  border: '#d9dde3',
  controlBorder: '#7b838c',
  brandNavy: '#13314d',
  onBrand: '#ffffff',
  cream: '#f1e6d4',
  primary: '#2e5a85',
  onPrimary: '#ffffff',
  tan: '#d9a469',
  success: { text: '#1a7a35', tint: '#e6f4ea' },
  warning: { text: '#7a5800', tint: '#fdf3d8' },
  danger: { text: '#c5000f', tint: '#fde8e9' },
  onDanger: '#ffffff',
  logoBg: '#ffffff',
  scrim: 'rgba(0,0,0,0.5)',
};

// Dark page is pure black (iOS look, saves OLED power); surface #1c1c1e lifts cards clearly off it.
export const dark: Colors = {
  background: '#000000',
  surface: '#1c1c1e',
  text: '#f2f2f2',
  textSecondary: '#93a9bb',
  border: '#38383a',
  controlBorder: '#7a7a80',
  brandNavy: '#33608a',
  onBrand: '#ffffff',
  cream: '#f1e6d4',
  primary: '#5fa0f0',
  onPrimary: '#000000',
  tan: '#d9a469',
  success: { text: '#6fd08c', tint: '#14301c' },
  warning: { text: '#f2c94c', tint: '#352b08' },
  danger: { text: '#ff8a8a', tint: '#3d1517' },
  onDanger: '#000000',
  logoBg: '#ffffff',
  scrim: 'rgba(0,0,0,0.6)',
};

export const spacing = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;
export const radii = { s: 8, m: 12, pill: 999 } as const;
export const minTouch = 48;
export const hairline = 1;
export const sizes = {
  icon: { s: 16, m: 20, l: 24, xl: 32 },
  thumb: 72,
  qr: 280, // the completion QR's smallest white square, quiet zone included
  qrMax: 400, // and its largest
  logo: 64,
  badge: 20,
  progress: 8,
  tileMin: 96,
  drawer: 320,
  camera: 320, // the scanner's live view height
  audioBar: 80, // the native audio controls strip at the foot of the player
  huntImage: { width: 240, height: 140 }, // the hunt picture on the completion page
} as const;
// Dialog and list sizes, and how faded a disabled control is.
export const layout = {
  dialogMaxWidth: 560,
  dialogMaxHeight: '92%', // of the window: the card shrinks its list instead of running off screen
  listHeightFraction: 0.4, // of the window height, for a picker's result list
  listMinHeight: 96, // the list never shrinks below about two rows
} as const;
export const opacity = { disabled: 0.5, tileDisabled: 0.6 } as const;
export const ratio = { wide: 16 / 9 } as const;
// The QR code is black on white in both schemes: scanners need the contrast.
export const qrColors = { dark: '#000000', light: '#FFFFFF' } as const;

// Text-size rules (round 2).
export const scaleCaps = {
  header: 1.5, // header titles, back label, segment tabs
  tabLabel: 1.3, // tab bar labels: follow the text size up to here so three tabs still fit
} as const;
export const unclampAbove = 1.3; // titles lose their line limit, rows stack

// Roboto is bundled (assets/fonts, loaded by FontGate). React Native picks a face by family name, so each weight
// is its own family. Only 400/500/700 and 400/700 italic have files; anything from 600 up resolves to Bold.
//
// Weights as mbc-app. mbc-app loads Roboto 300/400/500 only (src/global.scss:12-16), so its 600/700 rules render as
// a browser-faked bold of Medium (Chromium fakes bold when 600+ is asked of a face under 600). A faked bold is
// visibly heavier than Medium and reads as bold, so every 600/700 becomes real Bold 700 (spec rule). Paths are
// under mbc-app src/; "Ionic" = Ionic 8 default in ios mode (not in the snapshot; see research/05-current-look.md 1.3).
//
// variant / element        weight  mbc-app source
// largeTitle (screen)       700    ion-title large, Ionic ios
// title (section, card)     700    passport.page.scss:38 (600), calendar.page.scss:31,38 (700), body-text.component.scss:13 (600)
// headline (row title,      700    home-base.scss:204 tile label (600), calendar.page.scss:52 (600), passport.page.scss:87 (600),
//   tile label, header)            home-base.scss:116 unread banner (700), ion-title ios (600)
// body, subhead, footnote   400    Ionic ion-item / ion-card-content default
// caption (tab bar label)   500    ion-tab-button ios label (500)
// Overrides at the element, by the same rule:
// Button, LinkButton label  500    ion-button ios (500)
// Chip unselected / selected 400/700  ion-chip default (400); _filter-chips.scss:16 selected (600)
// Segment tab off / on      500/700   ion-segment-button; checked is bolder
// Small news title          700    home-base.scss:241 (600); small news date 400 (no rule, Ionic default)
// Calendar date-block month 700    calendar.page.scss:31
// Bold runs in news body and HTML (**bold**, <strong>)  700   alerts/events .html <strong>, real Bold, not synthetic
const families = { '400': 'Roboto_400Regular', '500': 'Roboto_500Medium', '700': 'Roboto_700Bold' } as const;
const italicFamilies = { '400': 'Roboto_400Regular_Italic', '700': 'Roboto_700Bold_Italic' } as const;
export type FontFamily = (typeof families)[keyof typeof families] | (typeof italicFamilies)[keyof typeof italicFamilies];
// Italic has two faces: Bold Italic from 600 up, Regular Italic below.
export function familyFor(weight: string | number | undefined, italic = false): FontFamily {
  const w = weight === undefined ? 400 : weight === 'bold' ? 700 : Number(weight) || 400;
  if (italic) return w >= 600 ? italicFamilies['700'] : italicFamilies['400'];
  if (w <= 400) return families['400'];
  if (w <= 500) return families['500'];
  return families['700'];
}
export const type = {
  largeTitle: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
} as const;
export type TypeVariant = keyof typeof type;

// Style for every TextInput: Roboto 400 at the body size, scaled by the phone's text size (optionally capped).
export function inputText(fontScale: number, max = Infinity) {
  return { fontFamily: familyFor('400'), fontSize: type.body.fontSize * Math.min(fontScale, max) };
}
