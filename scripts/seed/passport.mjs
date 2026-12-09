/**
 * Booth Passport seed (ported from mbc-app's scripts/passport-seed/generate.mjs): two hunts and their booths.
 * Codes: 16 characters from an alphabet without 0/O/1/I, grouped XXXX-XXXX-XXXX-XXXX, derived from HMAC-SHA256(seed,
 * booth id) so the same seed always gives the same codes. Firestore stores only `codeHash` = SHA-256 of the raw code;
 * the QR text is `MBCB1:<code>`. The scanning window opens a day before `now` and closes two days after it.
 */
import crypto from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 characters: `% 32` is uniform
const DAY = 86_400_000;
export const INTERNAL_HUNT_ID = 'am2026-ministry';
export const BOOTHS_HUNT_ID = 'am2026-booths';

const rawCodeFor = (seed, label) => {
  const bytes = crypto.createHmac('sha256', seed).update(label).digest();
  let chars = '';
  for (let i = 0; i < 16; i++) chars += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return chars.match(/.{4}/g).join('-');
};
const sha256Hex = (value) => crypto.createHash('sha256').update(value, 'utf8').digest('hex');

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hueFrom = (value) => crypto.createHash('sha256').update(value).digest().readUInt16BE(0) % 360;
const STOP = new Set(['the', 'of', 'and', 'for', 'a', 'an']);
const initialsFor = (name) => {
  const words = name.replace(/[^\w\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w.toLowerCase()));
  const letters = words.slice(0, 3).map((w) => w[0].toUpperCase());
  return letters.length >= 2 ? letters.join('') : (words[0] || name).slice(0, 3).toUpperCase();
};
const svgUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
const boothLogo = (b) => {
  const hue = hueFrom(b.id);
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="hsl(${hue}, 55%, 88%)"/><text x="160" y="98" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="700" fill="hsl(${hue}, 45%, 32%)" text-anchor="middle" dominant-baseline="middle">${initialsFor(b.name)}</text></svg>`);
};
const huntBanner = (name, id) => {
  const hue = hueFrom(id);
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="320" viewBox="0 0 960 320"><rect width="960" height="320" fill="hsl(${hue}, 55%, 90%)"/><text x="480" y="170" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="700" fill="hsl(${hue}, 50%, 28%)" text-anchor="middle" dominant-baseline="middle">${escapeXml(name)}</text></svg>`);
};

const DISCLAIMER_INTERNAL =
  'By entering your name and email, you agree that the Missouri Baptist Convention may use this information to follow up with you about MBC ministries and events. Your information is kept by the MBC and is not shared with the individual booths or ministries participating in this passport.';
const DISCLAIMER_BOOTHS =
  'By entering your name and email and checking the box below, you agree that the Missouri Baptist Convention may use this information to follow up with you about MBC ministries and events, and may share your name and email with the specific booths or ministries you visit so they can follow up with you directly. You may still play without checking the box — your information will then be kept only by the MBC.';

const HUNTS = {
  [INTERNAL_HUNT_ID]: {
    name: 'Ministry Passport 2026',
    description:
      'Visit ministries and entities from across the Missouri Baptist Convention in the exhibit hall at the 2026 MBC Annual Meeting in St. Charles. Collect a scan from each booth to unlock prizes and hear firsthand about the work God is doing through Missouri Baptists.',
    instructions:
      "Stop by any participating booth in the exhibit hall, take a minute to hear about the ministry, and ask a booth volunteer to scan your passport code (or scan the booth's QR code from the passport screen). Keep visiting booths until you've collected them all — your progress is tracked automatically.",
    prizeDescription: 'Collect booth scans to earn prizes at the MBC Communications booth. The more booths you visit, the better the prize.',
    prizeTiers: [
      { threshold: 6, name: 'Halfway There', prize: 'MBC sticker pack' },
      { threshold: 12, name: 'Finisher', prize: 'MBC 2026 mug' },
    ],
    redemptionLocation: 'MBC Communications booth (exhibit hall entrance)',
    sharingMode: 'internal',
  },
  [BOOTHS_HUNT_ID]: {
    name: 'Exhibitor Challenge 2026',
    description: 'A shorter hunt for the exhibitors who want to hear from you. Visit the booths listed, and say yes to sharing your details with them if you would like a follow-up.',
    instructions: 'Visit each booth in the list and ask the booth volunteer for their code, or scan the booth QR code.',
    prizeDescription: 'Finish all the booths for a prize at the exhibit hall entrance.',
    prizeTiers: [{ threshold: 5, name: 'Challenge Complete', prize: 'MBC tote bag' }],
    redemptionLocation: 'Exhibit hall entrance',
    sharingMode: 'booths',
  },
};

// `in` lists the hunts a booth counts for: the first four are in both; the last two only in the exhibitor challenge.
const BOOTHS = [
  ['mbc-disaster-relief', 'Missouri Baptist Disaster Relief', 'Missouri Baptist Disaster Relief trains and deploys volunteer teams to serve communities after floods, tornadoes, and other disasters. Stop by to learn how you can join a response team.', 'Exhibit Hall, Table 1', 2],
  ['mbc-foundation', 'Missouri Baptist Foundation', 'The Missouri Baptist Foundation helps churches and individuals with investments, endowments, and estate planning that support Kingdom work for generations to come.', 'Exhibit Hall, Table 2', 2],
  ['mbc-childrens-home', "Missouri Baptist Children's Home", "Missouri Baptist Children's Home provides residential care, foster care, and family support services to children and families in crisis across the state.", 'Exhibit Hall, Table 3', 2],
  ['baptist-home', 'The Baptist Home', 'The Baptist Home offers residential care communities for Missouri Baptist Convention area seniors, providing a Christian environment for retirement and long-term care.', 'Exhibit Hall, Table 4', 2],
  ['missouri-baptist-university', 'Missouri Baptist University', 'Missouri Baptist University equips students for lives of learning, service, and leadership through a Christ-centered education in St. Louis.', 'Exhibit Hall, Table 5', 1],
  ['hannibal-lagrange-university', 'Hannibal-LaGrange University', 'Hannibal-LaGrange University is a Christian liberal arts university preparing students for lives of Christian service and leadership.', 'Exhibit Hall, Table 6', 1],
  ['southwest-baptist-university', 'Southwest Baptist University', 'Southwest Baptist University integrates academic excellence with a biblical worldview, preparing graduates to make a difference in their professions and communities.', 'Exhibit Hall, Table 7', 1],
  ['the-pathway', 'The Pathway', 'The Pathway is the official news journal of the Missouri Baptist Convention, keeping churches informed on news and issues affecting Missouri Baptists.', 'Exhibit Hall, Table 8', 1],
  ['mbc-women', 'MBC Women', 'MBC Women equips and encourages women across Missouri Baptist churches through Bible study, missions education, and leadership training.', 'Exhibit Hall, Table 9', 1],
  ['mbc-collegiate-ministry', 'MBC Collegiate Ministry', 'MBC Collegiate Ministry connects college students on campuses across Missouri with Baptist Collegiate Ministry chapters and mission opportunities.', 'Exhibit Hall, Table 10', 1],
  ['mbc-church-planting-send-network', 'MBC Church Planting / Send Network Missouri', 'Send Network Missouri partners with churches to identify, train, and send church planters to start new congregations across the state.', 'Exhibit Hall, Table 11', 1],
  ['mbc-evangelism-discipleship', 'MBC Evangelism & Discipleship', 'MBC Evangelism & Discipleship equips churches with training and resources for sharing the gospel and growing believers in their faith.', 'Exhibit Hall, Table 12', 1],
  ['mbc-communications', 'MBC Communications', 'MBC Communications tells the story of Missouri Baptists through the Pathway, the website and this app. Ask about sharing your church news.', 'Exhibit Hall, Table 13', 0],
  ['mbc-missions', 'MBC Missions', 'MBC Missions connects churches with mission trips and partnerships in Missouri and around the world.', 'Exhibit Hall, Table 14', 0],
];
// hunts per booth: 1 = ministry hunt only, 2 = both, 0 = exhibitor challenge only
const huntsFor = (kind) => (kind === 1 ? [INTERNAL_HUNT_ID] : kind === 2 ? [INTERNAL_HUNT_ID, BOOTHS_HUNT_ID] : [BOOTHS_HUNT_ID]);

/** `{ hunts, booths, codes }`: Firestore-shaped documents keyed by id, and the raw codes for typing or printing. */
export function buildPassport({ seed, now }) {
  const hunts = {};
  for (const [id, h] of Object.entries(HUNTS)) {
    hunts[id] = {
      ...h,
      image: huntBanner(h.name, id),
      active: true,
      startDate: new Date(now - DAY).toISOString(),
      endDate: new Date(now + 2 * DAY).toISOString(),
      disclaimerInternal: DISCLAIMER_INTERNAL,
      disclaimerBooths: DISCLAIMER_BOOTHS,
    };
  }
  const booths = {};
  const codes = [];
  for (const [id, name, description, location, kind] of BOOTHS) {
    const code = rawCodeFor(seed, id);
    booths[id] = { name, description, location, image: boothLogo({ id, name }), codeHash: sha256Hex(code), huntIds: huntsFor(kind) };
    codes.push({ id, name, code, qrPayload: `MBCB1:${code}`, codeHash: booths[id].codeHash, huntIds: booths[id].huntIds });
  }
  return { hunts, booths, codes };
}

const csvField = (v) => `"${String(v).replace(/"/g, '""')}"`;
/** The sheet the owner types codes from. */
export const codesCsv = (codes) =>
  ['id,name,code,qrPayload,codeHash,hunts', ...codes.map((c) => [c.id, csvField(c.name), c.code, c.qrPayload, c.codeHash, c.huntIds.join(' ')].join(','))].join('\n') + '\n';
