import type { ImageSourcePropType } from 'react-native';

// 2026 Annual Meeting sponsors, bundled (copied from mbc-app's data/sponsors.ts). Listed by level
// (Platinum, Gold, Silver, Emerald), then name: the order the carousel shows them in.
export type SponsorLevel = 'Platinum' | 'Gold' | 'Silver' | 'Emerald';

export interface Sponsor {
  name: string;
  logo: ImageSourcePropType;
  link: string;
  level: SponsorLevel;
}

export const sponsors: readonly Sponsor[] = [
  { name: 'Bethlehem Christian Academy', logo: require('../../assets/images/sponsors/bca.png'), link: 'https://bcaministries.com/', level: 'Platinum' },
  { name: 'Fortner Insurance Services', logo: require('../../assets/images/sponsors/fortner.png'), link: 'https://www.fortner-insurance.com/', level: 'Platinum' },
  { name: 'Midwestern Baptist Theological Seminary', logo: require('../../assets/images/sponsors/mbts.png'), link: 'https://www.mbts.edu/', level: 'Platinum' },
  { name: 'Missouri Baptist Children\'s Home', logo: require('../../assets/images/sponsors/mbch.png'), link: 'https://mbch.org/', level: 'Platinum' },
  { name: 'Missouri Baptist Foundation', logo: require('../../assets/images/sponsors/mbf.png'), link: 'https://mbfn.org/', level: 'Platinum' },
  { name: 'Moyer & DesCombes Insurance Agency', logo: require('../../assets/images/sponsors/moyer.png'), link: 'https://www.moyerinsuranceagency.com/', level: 'Platinum' },
  { name: 'Southwest Baptist University', logo: require('../../assets/images/sponsors/sbu.png'), link: 'https://www.sbuniv.edu/', level: 'Platinum' },
  { name: 'Deaf Youth Camp', logo: require('../../assets/images/sponsors/dyc.png'), link: 'https://deafyouthcamp.com/', level: 'Gold' },
  { name: 'GLS Insurance Group', logo: require('../../assets/images/sponsors/gls.png'), link: 'https://glsinsurance.com/', level: 'Gold' },
  { name: 'International Mission Board', logo: require('../../assets/images/sponsors/imb.png'), link: 'https://www.imb.org/', level: 'Gold' },
  { name: 'Kids Outdoor Zone', logo: require('../../assets/images/sponsors/koz.png'), link: 'https://www.kidsoutdoorzone.com/', level: 'Gold' },
  { name: 'Miller Management', logo: require('../../assets/images/sponsors/miller.png'), link: 'https://goodfaithaccounting.com/', level: 'Gold' },
  { name: 'Missouri Baptist University', logo: require('../../assets/images/sponsors/mbu.png'), link: 'https://www.mobap.edu/', level: 'Gold' },
  { name: 'Missouri Right to Life', logo: require('../../assets/images/sponsors/mrl.png'), link: 'https://missourilife.org/', level: 'Gold' },
  { name: 'Missouri WMU', logo: require('../../assets/images/sponsors/mwmu.png'), link: 'https://mowmu.org/', level: 'Gold' },
  { name: 'Prison Fellowship Ministries', logo: require('../../assets/images/sponsors/angel-tree.png'), link: 'https://www.prisonfellowship.org/about/angel-tree/', level: 'Gold' },
  { name: 'The Nations Initiative', logo: require('../../assets/images/sponsors/tni.png'), link: 'https://www.thenationsinitiative.com/', level: 'Gold' },
  { name: 'Apologetics Network', logo: require('../../assets/images/sponsors/mban.png'), link: 'https://mobaptist.org/apologetics/mban/', level: 'Silver' },
  { name: 'Cooperative Program', logo: require('../../assets/images/sponsors/cp.png'), link: 'https://mobaptist.org/cp/', level: 'Silver' },
  { name: 'Missouri Baptist Credit Union', logo: require('../../assets/images/sponsors/mbcu.png'), link: 'https://mobaptistcu.org/', level: 'Silver' },
  { name: 'Missouri Bible Drill', logo: require('../../assets/images/sponsors/bible-drill.png'), link: 'https://mobibledrill.org/', level: 'Silver' },
  { name: 'Missouri Missions Offering', logo: require('../../assets/images/sponsors/mmo.png'), link: 'https://mobaptist.org/mmo/', level: 'Silver' },
  { name: 'Camp Barnabas', logo: require('../../assets/images/sponsors/camp-barnabas.png'), link: 'https://campbarnabas.org/', level: 'Emerald' },
  { name: 'Joni and Friends', logo: require('../../assets/images/sponsors/joni-and-friends.png'), link: 'https://joniandfriends.org/', level: 'Emerald' },
  { name: 'Lifeway', logo: require('../../assets/images/sponsors/lifeway.png'), link: 'https://www.lifeway.com/', level: 'Emerald' },
];
