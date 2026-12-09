/**
 * Seed documents, computed relative to `now` so the data never goes stale. Fixed ids: reruns
 * overwrite. Shapes: dev-notes/admin-tool-news-and-calendar.md.
 */
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// Active categories rotate across the news items; ids are what news `category` holds.
const CATEGORY_IDS = ['news', 'missions', 'disaster-relief', 'events', 'prayer'];
const IMAGES = [
  'assets/images/events/pastors-conference.jpg',
  'assets/images/events/ogd.jpg',
  'assets/images/events/resound-event.jpg',
  'assets/images/events/wooden-plate.jpg',
  'assets/images/branding/app-banner.jpg',
  'assets/images/branding/social-media-banner.jpg',
  'assets/images/events/mwn-luncheon.jpg'
];

export function buildNewsCategories() {
  const cat = (name, order, image, active = true) => ({ name, order, image, active });
  return {
    news: cat('News', 1, 'assets/images/events/pastors-conference.jpg'),
    missions: cat('Missions', 2, 'assets/images/events/ogd.jpg'),
    'disaster-relief': cat('Disaster Relief', 3, 'assets/images/events/resound-event.jpg'),
    events: cat('Events', 4, 'assets/images/events/mwn-luncheon.jpg'),
    prayer: cat('Prayer', 5, 'assets/images/events/wooden-plate.jpg'),
    // Not offered as a filter; items still in it keep its image.
    retired: cat('Retired topic', 6, 'assets/images/events/bivo-dinner.jpg', false)
  };
}

const BODIES = [
  'Thank you to every church that **gave** this month. Your generosity is *already* making a difference.\n\n' +
    'Read the [full report](https://mobaptist.org) or email [the office](mailto:info@mobaptist.org).',
  '### What is coming\n\n- A **regional** training in the spring\n- *Camp* registration opens soon\n- Updated [giving options](https://mobaptist.org/give)\n\nPlease pray for the teams involved.',
  '### Steps to register\n\n1. Visit [the website](https://mobaptist.org)\n2. Choose your **session**\n3. Confirm by email\n\nQuestions? Call [the office](tel:+15735550123).',
  'Line one of an update.\nLine two follows on the same paragraph.\n\n***Important:*** the deadline is firm. Use \\* for a literal star.\n\n12. Numbering can start anywhere\n13. and counts up'
];

/** `hour`:00 America/Chicago on the calendar date `nowMs + days` falls on in Chicago, as epoch ms. */
export function chicagoAt(nowMs, days, hour = 0) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
  });
  const parts = ms => Object.fromEntries(fmt.formatToParts(ms).map(p => [p.type, p.value]));
  const p = parts(nowMs + days * DAY);
  const [y, m, d] = [Number(p.year), Number(p.month), Number(p.day)];
  // Chicago is UTC-5 or UTC-6; the candidate whose Chicago wall clock reads `hour` is the answer.
  for (const offsetHours of [5, 6]) {
    const t = Date.UTC(y, m - 1, d, hour + offsetHours);
    const w = parts(t);
    if (Number(w.day) === d && Number(w.hour) === hour) return t;
  }
  throw new Error(`no Chicago ${hour}:00 for ${y}-${m}-${d}`);
}

export const chicagoMidnight = (nowMs, days) => chicagoAt(nowMs, days, 0);

export function buildNews(nowMs) {
  const docs = {};
  for (let i = 1; i <= 31; i++) {
    const n = String(i).padStart(2, '0');
    const doc = {
      title: `Seed news ${n}`,
      summary: `Summary for seed news item ${n}, published ${i} day(s) ago.`,
      body: BODIES[i % BODIES.length],
      publishAt: nowMs - i * DAY - (i % 5) * HOUR,
      category: CATEGORY_IDS[i % CATEGORY_IDS.length],
      image: IMAGES[i % IMAGES.length]
    };
    // Every third item has no image of its own, so its category's placeholder shows.
    if (i % 3 === 1) delete doc.image;
    // 07 and 14: no category (generic placeholder); 21: a deactivated one (its image, no label).
    if (i === 7 || i === 14) { delete doc.category; delete doc.image; }
    if (i === 21) { doc.category = 'retired'; delete doc.image; }
    if (i % 4 === 0) {
      doc.link = 'https://mobaptist.org';
      if (i % 8 === 0) doc.linkLabel = 'Read the report';
    }
    docs[`seed-news-${n}`] = doc;
  }
  docs['seed-news-pinned-old'] = {
    title: 'Pinned: giving options (old, pinned)',
    summary: 'Older than the newest 30; shows only through the pinned query.',
    body: '### Ways to give\n\n- Online at [mobaptist.org](https://mobaptist.org)\n- By **check** to the office\n\nThank you!',
    publishAt: nowMs - 60 * DAY,
    pinned: true,
    category: 'news',
    image: IMAGES[0],
    link: 'https://mobaptist.org/give',
    linkLabel: 'Give now'
  };
  // Link-only stories (empty body): the app opens the link directly and badges the story.
  docs['seed-news-link-only'] = {
    title: 'Camp registration is open (link only)',
    summary: 'No body: tapping opens the link in the browser.',
    body: '',
    publishAt: nowMs - 2 * HOUR,
    category: 'events',
    link: 'https://mobaptist.org/camp'
  };
  docs['seed-news-pdf-only'] = {
    title: 'Annual report (PDF only)',
    summary: 'No body and a PDF link: shown, but PDF opening is not built yet.',
    body: '',
    publishAt: nowMs - 3 * HOUR,
    category: 'news',
    link: 'https://mobaptist.org/report.pdf',
    linkType: 'pdf'
  };
  docs['seed-news-expired'] = {
    title: 'Expired notice',
    summary: 'Published a few days ago, expired yesterday; the app drops it.',
    body: 'This notice has **expired**.',
    publishAt: nowMs - 3 * DAY,
    expiresAt: nowMs - DAY,
    category: 'prayer',
    image: IMAGES[3]
  };
  docs['seed-news-scheduled'] = {
    title: 'Scheduled for later',
    summary: 'Publishes two days from now; the rules hide it until then.',
    body: 'Not visible yet.',
    publishAt: nowMs + 2 * DAY,
    category: 'events',
    image: IMAGES[4]
  };
  return docs;
}

export function buildCalendar(nowMs) {
  // Round Chicago wall times: [days from now, start hour, end hour]; no end hour means start only.
  const ev = (title, [days, from, to = from], extra = {}) => ({
    title,
    start: chicagoAt(nowMs, days, from),
    end: chicagoAt(nowMs, days, to),
    summary: `${title}: seed event.`,
    active: true,
    ...extra
  });
  const docs = {
    'seed-cal-training': ev('Church Planting Training', [5, 9, 15], {
      category: 'Training', location: 'MBC Building', address: '400 E High St, Jefferson City, MO 65101',
      details: '### Agenda\n\n1. Welcome\n2. **Sessions**\n3. Q&A\n\nBring a *notebook*.',
      registrationUrl: 'https://mobaptist.org/register', url: 'https://mobaptist.org/training', image: IMAGES[2]
    }),
    'seed-cal-regional': ev('Regional Gathering, Southwest', [12, 18, 20], {
      category: 'Regional', location: 'First Baptist Springfield'
    }),
    'seed-cal-deadline': ev('Camp registration deadline', [30, 17], { category: 'Deadline', url: 'https://mobaptist.org/camp' }),
    'seed-cal-camp-later': { ...ev('Summer Camp Week 1', [120, 9], { category: 'Camp', location: 'Windermere' }), end: chicagoAt(nowMs, 125, 12) },
    'seed-cal-training-2': ev('Disaster Relief Training', [75, 9, 18], { category: 'Training' }),
    'seed-cal-fall': { ...ev('Regional Leadership Retreat', [180, 9], { category: 'Regional', details: 'Details to come.' }), end: chicagoAt(nowMs, 181, 12) },
    'seed-cal-past': ev('Last month: Regional Gathering', [-20, 18, 20], { category: 'Regional' }),
    'seed-cal-old': ev('Older than 90 days', [-120, 9, 12], { category: 'Training' }),
    'seed-cal-inactive': ev('Inactive event', [10, 9, 11], { category: 'Training', active: false })
  };
  // All-day: 00:00 Chicago on the first day; end is 00:00 Chicago on the LAST day (inclusive).
  docs['seed-cal-allday'] = {
    title: 'Pastors Retreat (all day, three days)',
    start: chicagoMidnight(nowMs, 20),
    end: chicagoMidnight(nowMs, 22),
    allDay: true,
    summary: 'Three-day all-day event for the date-only display.',
    category: 'Camp',
    location: 'Lake of the Ozarks',
    active: true
  };
  docs['seed-cal-annual-meeting'] = {
    title: 'MBC Annual Meeting',
    start: chicagoMidnight(nowMs, 200),
    end: chicagoMidnight(nowMs, 202),
    allDay: true,
    summary: 'The Annual Meeting; sessions are in the app\'s Events page.',
    category: 'Annual Meeting',
    active: true
  };
  return docs;
}
