// Seed documents for flags, alerts and menu buttons (shapes: docs/work/port-mbc-app/research/02-data-contract.md).
// Fixed ids, so a rerun overwrites. News, categories and calendar come from content.mjs (ported from mbc-app).

export function buildFlags() {
  return {
    current: {
      alerts: true,
      livestream: false,
      livestreamLink: '#',
      versionAndroid: '262000',
      versionIOS: '262000',
      linkIOS: 'https://mobaptist.org/app',
      linkAndroid: 'https://mobaptist.org/app',
      year: 2026,
      baptismUpdates: true,
      meetingStart: '2026-10-26',
      meetingEnd: '2026-10-27',
      appMode: 'auto'
    }
  };
}

export function buildAlerts() {
  return {
    'seed-alert-1': {
      title: 'Severe weather: Camp closed Saturday',
      subtitle: 'Urgent',
      content: '<p>Camp is <strong>closed</strong> on Saturday because of the storm forecast. Registered campers will be contacted.</p>',
      priority: 1,
      color: 'danger',
      webLink: 'https://mobaptist.org/camp',
      webLabel: 'Camp updates',
      year: 2026
    },
    'seed-alert-2': {
      title: 'Annual Meeting registration is open',
      subtitle: 'Register by October 9',
      content: '<p>Register online for the Annual Meeting.</p><ul><li>Pastors and spouses</li><li>Messengers</li><li>Guests</li></ul>',
      priority: 2,
      webLink: 'https://mobaptist.org/register',
      webLabel: 'Register',
      year: 2026
    },
    'seed-alert-3': {
      title: 'Church directory update',
      content: '<p>Please check your church\'s <em>contact details</em> and send corrections to <a href="mailto:info@mobaptist.org">the office</a>.</p>',
      priority: 3,
      year: 2026
    },
    'seed-alert-4': {
      title: 'Giving report is available',
      subtitle: 'PDF',
      content: '<p>The quarterly giving report is ready to read.</p>',
      priority: 4,
      pdfLink: 'assets/pdfs/giving-report.pdf',
      pdfLabel: 'Open the report',
      year: 2026
    },
    'seed-alert-old': {
      title: 'Last year\'s notice',
      content: '<p>From 2025: the app hides it in 2026.</p>',
      priority: 1,
      year: 2025
    }
  };
}

export function buildMenuButtons() {
  return {
    'seed-menu-1': { label: 'Give', active: true, priority: 1, icon: 'heart', link: 'https://mobaptist.org/give', linkType: 'web' },
    'seed-menu-2': { label: 'Camp', active: true, priority: 2, icon: 'map', link: 'https://mobaptist.org/camp', linkType: 'web' },
    'seed-menu-3': { label: 'Directory', active: true, priority: 3, icon: 'book', link: 'assets/pdfs/directory.pdf', linkType: 'pdf' },
    'seed-menu-hidden': { label: 'Hidden button', active: false, priority: 4, icon: 'star', link: 'https://mobaptist.org', linkType: 'web' }
  };
}

/** Bulletins: two for the flags year (2026) and one for the year before, which the app leaves out. */
export function buildBulletins() {
  return {
    'seed-bulletin-1': { title: 'Monday Evening Bulletin', link: 'https://example.com/seed/2026-monday-evening-bulletin.pdf', revision: '1', year: 2026, priority: 1 },
    'seed-bulletin-2': { title: 'Tuesday Morning Bulletin', link: 'https://example.com/seed/2026-tuesday-morning-bulletin.pdf', revision: '1', year: 2026, priority: 2 },
    'seed-bulletin-old': { title: '2025 Tuesday Evening Bulletin', link: 'https://example.com/seed/2025-tuesday-evening-bulletin.pdf', revision: '1', year: 2025, priority: 1 }
  };
}

/**
 * Media archive, a subset of mbc-app's own seed (src/app/data/media.ts). Like there, none has a `thumb`, so video
 * cards ask Vimeo for one and audio cards show the placeholder. One item is on hold and the app leaves it out.
 */
export function buildMedia() {
  const vimeo = (id, s) => `https://player.vimeo.com/external/${id}.m3u8?s=${s}&logging=false`;
  return {
    'seed-media-2024-am-1': { year: 2024, event: 'am', priority: 1, hold: false, title: "Executive Director's Address", speakerName: 'Wes Fowler' },
    'seed-media-2024-am-2': { year: 2024, event: 'am', priority: 2, hold: false, title: "President's Address", speakerName: 'Chris Williams' },
    'seed-media-2024-held': { year: 2024, event: 'am', priority: 3, hold: true, title: 'Held back', speakerName: 'Nobody' },
    'seed-media-2023-am-1': { year: 2023, event: 'am', priority: 1, hold: false, title: "President's Address", speakerName: 'Chris Williams', videoLink: vimeo('877626717', '6ff548212be932f0449eab08c6077a39390a7378') },
    'seed-media-2023-am-2': { year: 2023, event: 'am', priority: 2, hold: false, title: 'Executive Director Address', speakerName: 'Wes Fowler', videoLink: vimeo('877269804', 'fa8ca88a7577e677c555f5f8c91db5c8c5e5e013') },
    'seed-media-2019-am-1': { year: 2019, event: 'am', priority: 1, hold: false, title: 'Guest Speaker', speakerName: 'J.D. Greear', audioLink: 'https://mobap-media.s3.us-west-2.amazonaws.com/public/audio/annual-meeting-2019/am/jd-greear.mp3' }
  };
}
