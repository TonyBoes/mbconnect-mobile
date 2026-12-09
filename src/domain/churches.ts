// The church list for MB Baptisms: search and text rules, ported from mbc-app (baptism.service.ts, attendee-form.ts).
export interface Church {
  orgId: string;
  name: string;
  city: string;
  active: boolean;
}

export const MAX_RESULTS = 25;
export const NAME_MAX = 160;
export const CITY_MAX = 100;

/** Active churches, sorted by name (the order the picker's search ties fall back to). */
export const activeChurchesByName = (list: Church[]): Church[] =>
  list.filter((c) => c.active !== false).sort((a, b) => a.name.localeCompare(b.name));

function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Case, accent and punctuation insensitive search. Every query word must match the name or city: at the start of a
 * word (best), anywhere in the text (next), or across a word break such as "ofallon" for "O'Fallon" (last).
 * Better matches first, then by name and city.
 */
export function searchChurches(list: Church[], query: string, limit = MAX_RESULTS): Church[] {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return [];
  const scored: { church: Church; score: number; nameKey: string }[] = [];
  for (const church of list) {
    const nameKey = normalizeText(church.name);
    const text = `${nameKey} ${normalizeText(church.city)}`;
    const words = text.split(' ');
    const squished = text.replace(/ /g, '');
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      if (words.some((w) => w.startsWith(t))) score += 0;
      else if (text.includes(t)) score += 1;
      else if (squished.includes(t)) score += 2;
      else {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (!nameKey.startsWith(tokens[0])) score += 0.5; // a name that starts with the query beats one that contains it
    scored.push({ church, score, nameKey });
  }
  scored.sort((a, b) => a.score - b.score || a.nameKey.localeCompare(b.nameKey) || a.church.city.localeCompare(b.church.city));
  return scored.slice(0, limit).map((s) => s.church);
}

const SMALL_WORDS = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to']);

/** Upper-cases each word's first letter (after start, space or hyphen); small words after the first go lower case. */
function capitalizeWords(value: string): string {
  return value.trim().replace(/(^|[\s-])([^\s-]+)/gu, (_m, sep: string, word: string, offset: number) => {
    if (offset > 0 && SMALL_WORDS.has(word.toLowerCase())) return sep + word.toLowerCase();
    return sep + word.charAt(0).toUpperCase() + word.slice(1);
  });
}

export const normalizeChurchName = (v: string): string =>
  capitalizeWords(v.replace(/\s*[\r\n]+\s*/g, ' ')).replace(/\bfbc\b/gi, 'FBC');
export const normalizeChurchCity = (v: string): string => capitalizeWords(v);
