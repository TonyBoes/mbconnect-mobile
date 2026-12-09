import type { EventItem } from '../domain/events';

// 2026 Annual Meeting — St. Charles Convention Center, St. Charles, MO (Oct 24–27, 2026).
// Sourced from the "Associated Events" section of mobaptist.org/annual-meeting/ and each
// event's own page (locations verified there — three events are OFF-SITE).
// See dev-notes/2026-update-checklist.md.
export const events: readonly EventItem[] = [
    {
        day: 'Saturday',
        date: 'October 24',
        time: 'All Day',
        datetime: '2026-10-24T08:00',
        title: 'One Great Day of Evangelism',
        registration: false,
        location: 'Various locations across Missouri',
        type: 'open',
        image: require('../../assets/images/events/ogd.jpg'),
        details: 'A statewide day of evangelism hosted by churches in locations across Missouri.',
        url: 'https://mobaptist.org/one-great-day-of-evangelism/'
    },
    {
        day: 'Sunday',
        date: 'October 25',
        time: '6:00 PM',
        datetime: '2026-10-25T18:00',
        title: "Christian Life Commission Pastor's Dinner",
        registration: true,
        location: 'Ridgecrest Baptist Church',
        address: '1731 Zumbehl Road, St. Charles, MO 63303',
        type: 'open',
        image: require('../../assets/images/events/wooden-plate.jpg'),
        details: 'A free dinner honoring Missouri Baptist pastors, hosted by the Christian Life Commission, featuring guest speaker Doug Richey. RSVP requested.',
        url: 'https://mbcclc.org/dinner'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:00 AM',
        datetime: '2026-10-26T08:00',
        title: "Pastors' Conference",
        registration: false,
        location: 'St. Charles Convention Center',
        room: 'North/South Hall',
        level: 'Lower Level',
        type: 'open',
        image: require('../../assets/images/events/pastors-conference.jpg'),
        details: "The annual Pastors' Conference on the theme \"Abide: Reclaiming Intimacy with God and His Word\" (John 15:4-5), featuring Tommy Schmitt, Brad Delaughter, Martin Winslow, and Rob Gion Jr., with worship led by First Arnold Worship Team.",
        url: 'https://mobaptist.org/annual-meeting/missouri-baptist-pastors-conference/'
    },
    // Deliberate: 5:15 PM matches the printed schedule. mobaptist.org says 5:00, which is wrong.
    // Tony confirmed the app is right on 2026-10-06; the site was due to be corrected.
    {
        day: 'Monday',
        date: 'October 26',
        time: '5:15 PM',
        datetime: '2026-10-26T17:15',
        title: 'Bi-Vocational Pastors & Wives Dinner',
        registration: true,
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom',
        level: 'Lower Level',
        type: 'open',
        image: require('../../assets/images/events/bivo-dinner.jpg'),
        details: 'A free dinner hosted by Dr. Wes Fowler honoring Missouri Baptist bi-vocational pastors and their wives. RSVP required.',
        url: 'https://mo.sbcworkspace.com/pub/event/register/55239281'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '5:00 PM',
        datetime: '2026-10-26T17:00',
        title: 'Send Network Dinner',
        registration: true,
        location: "Matthias' Lot Church",
        type: 'open',
        details: 'A dinner hosted by Send Network Missouri. RSVP required.',
        url: 'https://docs.google.com/forms/d/e/1FAIpQLSc-W91EYfaMXUFwVkYLrxdCBJPm-VLQETPz6FrRisdhGRfWfw/viewform'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:00 PM',
        datetime: '2026-10-26T20:00',
        title: 'Apologetics Network',
        registration: false,
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom A',
        level: 'Lower Level',
        type: 'open',
        image: require('../../assets/images/events/mban.png'),
        details: 'An Evening Discussion on Divine Election, hosted by the Missouri Baptist Apologetics Network. Open to the public.',
        url: 'https://mobaptist.org/apologetics/mban/'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:15 PM',
        datetime: '2026-10-26T20:15',
        title: 'Resound Late Night',
        registration: false,
        location: 'Embassy Suites Hotel',
        room: 'Windsor',
        level: 'Lower Level',
        type: 'open',
        image: require('../../assets/images/events/resound-event.jpg'),
        details: 'A late-night gathering hosted by Church Renewal on the theme "Doorways to Partnership." Complimentary through the Cooperative Program; pre-registration encouraged.',
        url: 'https://resoundnetwork.com/annual-meeting-late-night/'
    },
    {
        day: 'Tuesday',
        date: 'October 27',
        time: '11:45 AM',
        datetime: '2026-10-27T11:45',
        title: "MB Women's Luncheon",
        registration: true,
        location: 'Embassy Suites Hotel',
        room: 'Windsor',
        level: 'Lower Level',
        type: 'open',
        image: require('../../assets/images/events/mwn-luncheon.jpg'),
        details: 'An encouraging luncheon on the theme "A Different Kind of Woman," featuring a panel discussion with Lyndsay Cullum, Tara Fowler, Kristin Courtois, and Hollie Rathbun. RSVP required.',
        url: 'https://mbwomen.org/events/luncheon/'
    },
    // Deliberate: by invitation only, no public RSVP (so no url). mobaptist.org says otherwise.
    // Tony confirmed the app is right on 2026-10-06; the site was due to be corrected.
    {
        day: 'Tuesday',
        date: 'October 27',
        time: '6:00 PM',
        datetime: '2026-10-27T18:00',
        title: 'DOM Appreciation Dinner',
        invitation: true,
        location: 'Waypoint Church',
        address: 'St. Charles, MO',
        type: 'open',
        image: require('../../assets/images/events/wooden-plate.jpg'),
        details: 'A dinner for associational leaders (directors of missions) and their spouses, hosted by the Missouri Baptist Convention and the Missouri Baptist Foundation.'
    },
    {
        day: 'Sunday',
        date: 'October 25',
        time: '7:30 PM',
        datetime: '2026-10-25T19:30',
        title: 'Order of Business/Officers Meeting',
        location: 'St. Charles Convention Center',
        room: 'Executive Board Room',
        level: 'Upper Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:30 AM',
        datetime: '2026-10-26T08:30',
        title: 'Credentials Committee Meeting',
        location: 'St. Charles Convention Center',
        room: 'Conference Room',
        level: 'Upper Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '10:00 AM',
        datetime: '2026-10-26T10:00',
        title: 'Administrative Committee Meeting',
        location: 'St. Charles Convention Center',
        room: 'Executive Board Room',
        level: 'Upper Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '11:00 AM',
        datetime: '2026-10-26T11:00',
        title: 'Executive Board Meeting',
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom C&D',
        level: 'Lower Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '11:00 AM',
        datetime: '2026-10-26T11:00',
        title: 'Nominating Committee Meeting & Lunch',
        location: 'Embassy Suites Hotel',
        room: 'Augusta',
        level: 'Lower Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '12:15 PM',
        datetime: '2026-10-26T12:15',
        title: 'Executive Board Luncheon',
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom A&B',
        level: 'Lower Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '2:30 PM',
        datetime: '2026-10-26T14:30',
        title: 'Historical Commission Meeting',
        location: 'St. Charles Convention Center',
        room: 'Executive Board Room',
        level: 'Upper Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '2:30 PM',
        datetime: '2026-10-26T14:30',
        title: 'Christian Life Commission Meeting',
        location: 'St. Charles Convention Center',
        room: 'Conference Room',
        level: 'Upper Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:15 PM',
        datetime: '2026-10-26T20:15',
        title: 'Order of Business/Officers Meeting',
        location: 'St. Charles Convention Center',
        room: 'Executive Board Room',
        level: 'Upper Level',
        type: 'committee'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:00 PM',
        datetime: '2026-10-26T20:00',
        title: 'HLGU Alumni Dessert Reception',
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom B',
        level: 'Lower Level',
        type: 'open'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:00 PM',
        datetime: '2026-10-26T20:00',
        title: 'MBU Alumni Dessert Reception',
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom C',
        level: 'Lower Level',
        type: 'open'
    },
    {
        day: 'Monday',
        date: 'October 26',
        time: '8:00 PM',
        datetime: '2026-10-26T20:00',
        title: 'SBU Alumni Reception',
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom D',
        level: 'Lower Level',
        type: 'open'
    },
    {
        day: 'Tuesday',
        date: 'October 27',
        time: '11:45 AM',
        datetime: '2026-10-27T11:45',
        title: 'New Orleans Seminary Alumni',
        registration: true,
        location: 'Embassy Suites Hotel',
        room: 'Augusta',
        level: 'Lower Level',
        type: 'open'
    },
    {
        day: 'Tuesday',
        date: 'October 27',
        time: '11:45 AM',
        datetime: '2026-10-27T11:45',
        title: 'Top CP & Baptism Celebration Lunch',
        invitation: true,
        location: 'St. Charles Convention Center',
        room: 'Jr. Ballroom',
        level: 'Lower Level',
        type: 'open'
    }
];
