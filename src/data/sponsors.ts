import type { ImageSourcePropType } from 'react-native';

// 2026 Annual Meeting sponsors, bundled (copied from mbc-app's data/sponsors.ts). Listed by level
// (Platinum, Gold, Silver, Emerald), then name: the order the carousel shows them in.
export type SponsorLevel = 'Platinum' | 'Gold' | 'Silver' | 'Emerald';

export interface Sponsor {
  name: string;
  description?: string;
  logo: ImageSourcePropType;
  link: string;
  level: SponsorLevel;
}

export const sponsors: readonly Sponsor[] = [
  { name: 'Bethlehem Christian Academy', description: "Bethlehem Christian Academy shares the hope of Jesus Christ with orphans and impoverished children through Gospel-centered Christian education, with the goal of making disciples.", logo: require('../../assets/images/sponsors/bca.png'), link: 'https://bcaministries.com/', level: 'Platinum' },
  { name: 'Fortner Insurance Services', description: "Fortner Insurance Services is a local, family-run Springfield team helping Missouri churches, businesses, and families get the coverage they actually need, without the hassle.", logo: require('../../assets/images/sponsors/fortner.png'), link: 'https://www.fortner-insurance.com/', level: 'Platinum' },
  { name: 'Midwestern Baptist Theological Seminary', description: "Midwestern Baptist Theological Seminary is a Southern Baptist seminary located in Kansas City, Missouri. They offer a variety of undergraduate and graduate programs.", logo: require('../../assets/images/sponsors/mbts.png'), link: 'https://www.mbts.edu/', level: 'Platinum' },
  { name: 'Missouri Baptist Children\'s Home', description: "MBCH provides a variety of services to children, women, and families, including foster care, adoption, residential care, and rescue from human trafficking.", logo: require('../../assets/images/sponsors/mbch.png'), link: 'https://mbch.org/', level: 'Platinum' },
  { name: 'Missouri Baptist Foundation', description: "The Missouri Baptist Foundation provides a variety of services to Missouri Baptist churches and individuals, including estate planning and investment management.", logo: require('../../assets/images/sponsors/mbf.png'), link: 'https://mbfn.org/', level: 'Platinum' },
  { name: 'Moyer & DesCombes Insurance Agency', description: "Moyer & DesCombes Insurance Agency provides a variety of insurance services to individuals, churches, and nonprofit organizations.", logo: require('../../assets/images/sponsors/moyer.png'), link: 'https://www.moyerinsuranceagency.com/', level: 'Platinum' },
  { name: 'Southwest Baptist University', description: "Southwest Baptist University is a Southern Baptist university located in Bolivar, Missouri. They offer a variety of undergraduate and graduate programs.", logo: require('../../assets/images/sponsors/sbu.png'), link: 'https://www.sbuniv.edu/', level: 'Platinum' },
  { name: 'Deaf Youth Camp', logo: require('../../assets/images/sponsors/dyc.png'), link: 'https://deafyouthcamp.com/', level: 'Gold' },
  { name: 'GLS Insurance Group', description: "GLS Insurance Group provides a variety of insurance services to individuals, businesses, and churches.", logo: require('../../assets/images/sponsors/gls.png'), link: 'https://glsinsurance.com/', level: 'Gold' },
  { name: 'International Mission Board', description: "The International Mission Board is the missions organization of the Southern Baptist Convention. They send missionaries to share the gospel around the world.", logo: require('../../assets/images/sponsors/imb.png'), link: 'https://www.imb.org/', level: 'Gold' },
  { name: 'Kids Outdoor Zone', description: "Kids Outdoor Zone helps churches start an outdoor adventure ministry for boys ages 8-18, meeting one Saturday a month, with online training for volunteers and curriculum provided.", logo: require('../../assets/images/sponsors/koz.png'), link: 'https://www.kidsoutdoorzone.com/', level: 'Gold' },
  { name: 'Miller Management', description: "Miller Management provides accounting and consulting services to churches and other clients.", logo: require('../../assets/images/sponsors/miller.png'), link: 'https://goodfaithaccounting.com/', level: 'Gold' },
  { name: 'Missouri Baptist University', description: "Missouri Baptist University is a Southern Baptist university located in St. Louis. They offer a variety of undergraduate and graduate programs.", logo: require('../../assets/images/sponsors/mbu.png'), link: 'https://www.mobap.edu/', level: 'Gold' },
  { name: 'Missouri Right to Life', description: "Missouri Right to Life is dedicated to protecting and defending the right to life for all people, from conception to natural death.", logo: require('../../assets/images/sponsors/mrl.png'), link: 'https://missourilife.org/', level: 'Gold' },
  { name: 'Missouri WMU', description: "WMU is an auxillery of the Southern Baptist Convention that provides missions education and discipleship resources for Southern Baptists.", logo: require('../../assets/images/sponsors/mwmu.png'), link: 'https://mowmu.org/', level: 'Gold' },
  { name: 'Prison Fellowship Ministries', description: "Prison Fellowship is the nation's largest Christian nonprofit serving prisoners, former prisoners, and their families. Its Angel Tree program shares the love of Christ with the children of incarcerated parents.", logo: require('../../assets/images/sponsors/angel-tree.png'), link: 'https://www.prisonfellowship.org/about/angel-tree/', level: 'Gold' },
  { name: 'The Nations Initiative', logo: require('../../assets/images/sponsors/tni.png'), link: 'https://www.thenationsinitiative.com/', level: 'Gold' },
  { name: 'Apologetics Network', logo: require('../../assets/images/sponsors/mban.png'), link: 'https://mobaptist.org/apologetics/mban/', level: 'Silver' },
  { name: 'Cooperative Program', description: "CP is how Southern Baptists carry out the Great Commission across Missouri, throughout North America, and around the world. You may not realize it, but when you give tithes and offerings through your local church, your gifts circle the globe to take the gospel to places where the name of Jesus has yet to be heard.", logo: require('../../assets/images/sponsors/cp.png'), link: 'https://mobaptist.org/cp/', level: 'Silver' },
  { name: 'Missouri Baptist Credit Union', description: "Missouri Baptist Credit Union is a not-for-profit financial institution that provides a variety of financial services to Missouri Baptists.", logo: require('../../assets/images/sponsors/mbcu.png'), link: 'https://mobaptistcu.org/', level: 'Silver' },
  { name: 'Missouri Bible Drill', logo: require('../../assets/images/sponsors/bible-drill.png'), link: 'https://mobibledrill.org/', level: 'Silver' },
  { name: 'Missouri Missions Offering', description: "MMO is an annual offering that supports missions and ministries in Missouri. It provides funding for church planting, disaster relief, collegiate ministry, and more.", logo: require('../../assets/images/sponsors/mmo.png'), link: 'https://mobaptist.org/mmo/', level: 'Silver' },
  { name: 'Camp Barnabas', logo: require('../../assets/images/sponsors/camp-barnabas.png'), link: 'https://campbarnabas.org/', level: 'Emerald' },
  { name: 'Joni and Friends', logo: require('../../assets/images/sponsors/joni-and-friends.png'), link: 'https://joniandfriends.org/', level: 'Emerald' },
  { name: 'Lifeway', logo: require('../../assets/images/sponsors/lifeway.png'), link: 'https://www.lifeway.com/', level: 'Emerald' },
];

const LEVELS: readonly SponsorLevel[] = ['Platinum', 'Gold', 'Silver', 'Emerald'];

/** Platinum, Gold, Silver, Emerald, then by name. */
export function sortSponsors<T extends { name: string; level: SponsorLevel }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.name.localeCompare(b.name));
}
