import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { AlertCard } from '../alerts/AlertCard';
import { CalendarDetail } from '../calendar/CalendarDetail';
import { altText } from '../domain/altText';
import type { Alert } from '../domain/alerts';
import type { CalendarEvent } from '../domain/calendar';
import type { Media } from '../domain/media';
import type { NewsCategory, NewsItem } from '../domain/news';
import { applyHunts, emptyState, scan, startRun, type Booth, type Hunt, type PassportLocalState } from '../domain/passport';
import { sha256Hex } from '../domain/sha256';
import { MediaCard } from '../media/MediaCard';
import { NewsDetail } from '../news/NewsDetail';
import { BoothPage } from '../passport/BoothPage';
import { CompletionPage } from '../passport/CompletionPage';
import { light, ThemeProvider } from '../theme';

jest.mock('../media/useThumbnail', () => ({ useThumbnail: (i: { thumb?: string }) => i.thumb ?? null }));

const themed = (n: React.ReactElement) => <ThemeProvider colors={light}>{n}</ThemeProvider>;
const IMG = 'https://img.test/p.jpg';
const CAT_IMG = 'https://img.test/cat.jpg';
type Json = { type: string; props: Record<string, unknown>; children?: (Json | string)[] | null };
const walk = (n: Json | string | null | undefined): Json[] => (!n || typeof n === 'string' ? [] : [...(n.type === 'Image' ? [n] : []), ...(n.children ?? []).flatMap(walk)]);
const images = () => walk({ type: 'root', props: {}, children: [screen.toJSON()].flat() as Json[] });
const only = () => images()[0].props as { accessibilityLabel?: string; accessibilityRole?: string };

describe('altText', () => {
  it('trims, and treats blank or missing as none', () => {
    expect(altText('  A stage  ')).toBe('A stage');
    expect(altText('   ')).toBeUndefined();
    expect(altText(undefined)).toBeUndefined();
  });
});

const news = (extra: Partial<NewsItem> = {}): NewsItem => ({ id: 'n1', title: 'Story', summary: 's', body: 'Body', publishAt: 1, category: 'c1', ...extra });
const cat = (extra: Partial<NewsCategory> = {}): NewsCategory => ({ id: 'c1', name: 'Cat', image: CAT_IMG, order: 1, active: true, ...extra });

describe('news story detail', () => {
  it('announces its own picture with its description', async () => {
    await render(themed(<NewsDetail item={news({ image: IMG, imageAlt: ' Pastors praying ' })} categories={[cat({ imageAlt: 'Category art' })]} />));
    expect(only()).toMatchObject({ accessibilityLabel: 'Pastors praying', accessibilityRole: 'image' });
    expect(screen.getByRole('image', { name: 'Pastors praying' })).toBeTruthy();
  });
  it('uses the category description when the category picture stands in', async () => {
    await render(themed(<NewsDetail item={news({ imageAlt: 'ignored' })} categories={[cat({ imageAlt: 'Category art' })]} />));
    expect(only()).toMatchObject({ accessibilityLabel: 'Category art', accessibilityRole: 'image' });
  });
  it('stays silent without a description, or with only spaces', async () => {
    await render(themed(<NewsDetail item={news({ image: IMG, imageAlt: '   ' })} categories={[cat()]} />));
    expect(only().accessibilityLabel).toBe('');
    expect(only().accessibilityRole).toBeUndefined();
  });
  it('stays silent for the bundled placeholder even with descriptions elsewhere', async () => {
    await render(themed(<NewsDetail item={news({ imageAlt: 'x', category: undefined })} categories={[cat({ imageAlt: 'y' })]} />));
    expect(only().accessibilityLabel).toBe('');
  });
});

describe('calendar event detail', () => {
  const ev = (extra: Partial<CalendarEvent> = {}): CalendarEvent => ({ id: 'e1', title: 'Event', summary: 's', start: 1, end: 2, image: IMG, ...extra });
  it('announces the picture with its description', async () => {
    await render(themed(<CalendarDetail event={ev({ imageAlt: 'The hall' })} meetingAvailable={false} onMeeting={() => {}} />));
    expect(only()).toMatchObject({ accessibilityLabel: 'The hall', accessibilityRole: 'image' });
  });
  it('is unchanged without one', async () => {
    await render(themed(<CalendarDetail event={ev({ imageAlt: '  ' })} meetingAvailable={false} onMeeting={() => {}} />));
    expect(only().accessibilityLabel).toBe('');
    expect(only().accessibilityRole).toBeUndefined();
  });
});

describe('alert thumbnail', () => {
  const al = (extra: Partial<Alert> = {}): Alert => ({ id: 'a1', title: 'Alert', content: '<p>x</p>', priority: 1, year: 2026, thumb: IMG, ...extra });
  it('announces the thumbnail with its description', async () => {
    await render(themed(<AlertCard alert={al({ thumbAlt: 'A road sign' })} />));
    expect(only()).toMatchObject({ accessibilityLabel: 'A road sign', accessibilityRole: 'image' });
  });
  it('is unchanged without one', async () => {
    await render(themed(<AlertCard alert={al({ thumbAlt: ' ' })} />));
    expect(only().accessibilityLabel).toBe('');
    expect(only().accessibilityRole).toBeUndefined();
  });
});

describe('media thumbnail (the card holds only buttons, so the picture stands alone)', () => {
  const md = (extra: Partial<Media> = {}): Media => ({ id: 'm1', title: 'T', year: 2024, speakerName: 'S', priority: 1, event: 'am', hold: false, thumb: IMG, ...extra });
  it('announces the thumbnail with its description', async () => {
    await render(themed(<MediaCard item={md({ thumbAlt: 'Speaker at pulpit' })} />));
    expect(only()).toMatchObject({ accessibilityLabel: 'Speaker at pulpit', accessibilityRole: 'image' });
  });
  it('is unchanged without one', async () => {
    await render(themed(<MediaCard item={md()} />));
    expect(only().accessibilityLabel).toBe('');
    expect(only().accessibilityRole).toBeUndefined();
  });
  it('does not describe a picture that is not the document thumb', async () => {
    await render(themed(<MediaCard item={md({ thumb: undefined, thumbAlt: 'Speaker' })} />));
    expect(only().accessibilityLabel).toBe('');
  });
});

const NOW = new Date('2026-10-26T15:00:00Z');
const hunt = (extra: Partial<Hunt> = {}): Hunt => ({
  id: 'h1', name: 'Booth Hunt', description: '', instructions: '', prizeDescription: 'Tote', redemptionLocation: 'Desk',
  active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '', image: IMG, ...extra,
});
const booth = (id: string, extra: Partial<Booth> = {}): Booth => ({ id, name: `Booth ${id}`, description: '', location: 'Hall A', codeHash: sha256Hex(id), huntIds: ['h1'], image: IMG, ...extra });
const attendee = { name: 'Pat Lee', email: 'pat@example.org', churchName: 'Grace', churchCity: 'Joplin' };
const run = (h: Hunt, booths: Booth[], visits: string[] = []): PassportLocalState => {
  let s = applyHunts(emptyState(), [h], false);
  s = startRun(s, { huntId: 'h1', uid: 'u1', attendee, booths, shareConsent: false, now: NOW });
  for (const id of visits) s = scan(s, 'h1', `MBCB1:${id}`, NOW).state;
  return s;
};

describe('booth page picture', () => {
  const page = (b: Booth) =>
    render(themed(<BoothPage huntId="h1" boothId="b1" state={run(hunt(), [b])} loaded now={NOW} onScan={() => {}} onBackToHunt={() => {}} onNotFound={() => {}} />));
  it('announces the description instead of the booth name', async () => {
    await page(booth('b1', { imageAlt: 'Table with banners' }));
    expect(only()).toMatchObject({ accessibilityLabel: 'Table with banners', accessibilityRole: 'image' });
  });
  it('keeps the booth name without one', async () => {
    await page(booth('b1', { imageAlt: '  ' }));
    expect(only().accessibilityLabel).toBe('Booth b1');
    expect(only().accessibilityRole).toBeUndefined();
  });
});

describe('completion page picture', () => {
  const page = (h: Hunt) => render(themed(<CompletionPage huntId="h1" state={run(h, [booth('b1')], ['b1'])} loaded onRedirect={() => {}} onBackToHunt={() => {}} />));
  it('announces the description instead of the hunt name', async () => {
    await page(hunt({ imageAlt: 'Passport badge' }));
    expect(only()).toMatchObject({ accessibilityLabel: 'Passport badge', accessibilityRole: 'image' });
  });
  it('keeps the hunt name without one', async () => {
    await page(hunt());
    expect(only().accessibilityLabel).toBe('Booth Hunt');
    expect(only().accessibilityRole).toBeUndefined();
  });
});
