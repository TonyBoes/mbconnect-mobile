// A small, safe reader for the HTML that alert authors write. It never builds markup: it returns plain blocks of
// text runs. Only p, br, b/strong, i/em, a, ul/ol/li and h3 mean anything; script and style vanish with their
// contents; every other tag is dropped and its text is kept. Every attribute is ignored except a safe href.

export type Inline = { t: 'text'; s: string; bold: boolean; italic: boolean; href: string | null } | { t: 'br' };
export type Block =
  | { k: 'p' | 'h3'; inlines: Inline[] }
  | { k: 'list'; ordered: boolean; items: Inline[][] };

const SAFE_LINK = /^(https:\/\/|mailto:|tel:)/i;
const TOKEN = /<!--[\s\S]*?(?:-->|$)|<\/?([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+|</g;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(s: string): string {
  return s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, dec, hex, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? m;
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
  });
}

/** Links the app will open: https, mailto and tel only. */
export function isSafeUrl(raw: string): boolean {
  return SAFE_LINK.test(raw.trim());
}

function safeHref(attrs: string): string | null {
  const m = /(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
  const raw = m ? decode(m[1] ?? m[2] ?? m[3] ?? '').trim() : '';
  return isSafeUrl(raw) ? raw : null;
}

export function parseHtml(html: string): Block[] {
  const blocks: Block[] = [];
  let cur: { k: 'p' | 'h3' | 'li'; inlines: Inline[] } | null = null;
  let list: { ordered: boolean; items: Inline[][] } | null = null;
  let bold = 0;
  let italic = 0;
  const links: (string | null)[] = [];

  const trimmed = (inlines: Inline[]): Inline[] => {
    const out = inlines.slice();
    const first = out[0];
    if (first?.t === 'text') out[0] = { ...first, s: first.s.replace(/^ +/, '') };
    const last = out[out.length - 1];
    if (last?.t === 'text') out[out.length - 1] = { ...last, s: last.s.replace(/ +$/, '') };
    return out.filter((i) => i.t === 'br' || i.s !== '');
  };
  const endList = () => {
    if (list && list.items.length) blocks.push({ k: 'list', ordered: list.ordered, items: list.items });
    list = null;
  };
  const flush = () => {
    if (!cur) return;
    const inlines = trimmed(cur.inlines);
    if (inlines.some((i) => i.t === 'text')) {
      if (cur.k === 'li' && list) list.items.push(inlines);
      else blocks.push({ k: cur.k === 'h3' ? 'h3' : 'p', inlines });
    }
    cur = null;
  };
  const start = (k: 'p' | 'h3' | 'li') => {
    flush();
    cur = { k, inlines: [] };
  };

  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(html))) {
    const [token, tagName, attrs = ''] = m;
    if (!tagName) {
      if (token.startsWith('<!--')) continue;
      const s = decode(token === '<' ? '&lt;' : token).replace(/\s+/g, ' ');
      if (!cur) {
        if (s.trim() === '') continue;
        cur = { k: 'p', inlines: [] };
      }
      const href = links.length ? links[links.length - 1] : null;
      const prev = cur.inlines[cur.inlines.length - 1];
      if (prev?.t === 'text' && prev.bold === bold > 0 && prev.italic === italic > 0 && prev.href === href) {
        prev.s = (prev.s + s).replace(/ {2,}/g, ' ');
      } else cur.inlines.push({ t: 'text', s, bold: bold > 0, italic: italic > 0, href });
      continue;
    }
    const name = tagName.toLowerCase();
    const closing = token.startsWith('</');
    if (!closing && (name === 'script' || name === 'style')) {
      const end = new RegExp(`</${name}\\s*>`, 'ig');
      end.lastIndex = TOKEN.lastIndex;
      const found = end.exec(html);
      TOKEN.lastIndex = found ? end.lastIndex : html.length;
      continue;
    }
    switch (name) {
      case 'p':
      case 'h3':
        if (closing) flush();
        else start(name);
        break;
      case 'ul':
      case 'ol':
        flush();
        endList();
        if (!closing) list = { ordered: name === 'ol', items: [] };
        break;
      case 'li':
        if (closing) flush();
        else start('li');
        break;
      case 'br':
        if (cur) cur.inlines.push({ t: 'br' });
        break;
      case 'b':
      case 'strong':
        bold = closing ? Math.max(0, bold - 1) : bold + 1;
        break;
      case 'i':
      case 'em':
        italic = closing ? Math.max(0, italic - 1) : italic + 1;
        break;
      case 'a':
        if (closing) links.pop();
        else links.push(safeHref(attrs));
        break;
      default:
        break; // unknown tag: dropped, its text stays
    }
  }
  flush();
  endList();
  return blocks;
}
