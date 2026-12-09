/**
 * Restricted Markdown for news `body` and calendar `details`. Spec and shared cases:
 * dev-notes/admin-tool-news-and-calendar.md ("Body format"). Output is a typed AST for Angular
 * templates; toCanonicalHtml exists only so the spec can compare against the shared cases.
 */

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'bold'; children: Inline[] }
  | { type: 'italic'; children: Inline[] }
  | { type: 'link'; href: string; children: Inline[] }
  | { type: 'break' };

export type Block =
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'heading'; children: Inline[] }
  | { type: 'list'; ordered: boolean; start: number; items: Inline[][] };

const ESCAPABLE = '\\*[]()#-.';
const ALLOWED_SCHEME = /^(https:|mailto:|tel:)/i;
const UL_ITEM = /^- (.+)$/;
const OL_ITEM = /^([0-9]+)\. (.+)$/;

export function parseBody(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n').map(l => l.replace(/^[ \t]+|[ \t]+$/g, ''));
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; start: number; items: string[] } | null = null;

  const endParagraph = () => {
    if (!para.length) return;
    const children: Inline[] = [];
    para.forEach((line, i) => {
      if (i > 0) children.push({ type: 'break' });
      children.push(...parseInline(line));
    });
    blocks.push({ type: 'paragraph', children });
    para = [];
  };
  const endList = () => {
    if (!list) return;
    blocks.push({ type: 'list', ordered: list.ordered, start: list.start, items: list.items.map(parseInline) });
    list = null;
  };
  const addItem = (ordered: boolean, start: number, text: string) => {
    endParagraph();
    if (list && list.ordered !== ordered) endList();
    list ??= { ordered, start, items: [] };
    list.items.push(text);
  };

  for (const line of lines) {
    if (line === '') {
      endParagraph();
      endList();
      continue;
    }
    if (line.startsWith('### ') && line.length > 4) {
      endParagraph();
      endList();
      blocks.push({ type: 'heading', children: parseInline(line.slice(4)) });
      continue;
    }
    const ul = UL_ITEM.exec(line);
    if (ul) {
      addItem(false, 1, ul[1]);
      continue;
    }
    const ol = OL_ITEM.exec(line);
    if (ol) {
      addItem(true, Number(ol[1]), ol[2]);
      continue;
    }
    endList();
    para.push(line);
  }
  endParagraph();
  endList();
  return blocks;
}

interface Link { text: string; url: string; end: number }

/** `s[i]` is `[`. Returns null when it is not a complete link, so the bracket stays literal. */
function matchLink(s: string, i: number): Link | null {
  let j = i + 1;
  for (; j < s.length; j++) {
    if (s[j] === '\\' && ESCAPABLE.includes(s[j + 1] ?? '')) { j++; continue; }
    if (s[j] === '[') return null;
    if (s[j] === ']') break;
  }
  if (j >= s.length || s[j + 1] !== '(') return null;
  let depth = 1;
  let k = j + 2;
  for (; k < s.length; k++) {
    const c = s[k];
    if (c === ' ' || c === '\t') return null;
    if (c === '(') depth++;
    else if (c === ')' && --depth === 0) break;
  }
  if (k >= s.length || k === j + 2) return null;
  return { text: s.slice(i + 1, j), url: s.slice(j + 2, k), end: k + 1 };
}

/** A piece of a line before emphasis is resolved: finished nodes, or a run of `*`. */
type Token =
  | { kind: 'nodes'; nodes: Inline[] }
  | { kind: 'stars'; count: number; canOpen: boolean; canClose: boolean; opens: ('bold' | 'italic')[]; closes: ('bold' | 'italic')[] };

export function parseInline(s: string): Inline[] {
  const tokens: Token[] = [];
  let buf = '';
  const flush = () => {
    if (buf) tokens.push({ kind: 'nodes', nodes: [{ type: 'text', text: buf }] });
    buf = '';
  };

  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === '\\' && ESCAPABLE.includes(s[i + 1] ?? '')) {
      buf += s[i + 1];
      i += 2;
      continue;
    }
    if (c === '[') {
      const link = matchLink(s, i);
      if (link) {
        flush();
        const children = parseInline(link.text);
        // Disallowed schemes keep the text and drop the link.
        tokens.push({
          kind: 'nodes',
          nodes: ALLOWED_SCHEME.test(link.url) ? [{ type: 'link', href: link.url, children }] : children,
        });
        i = link.end;
        continue;
      }
    }
    if (c === '*') {
      let j = i;
      while (s[j] === '*') j++;
      const prev = s[i - 1];
      const next = s[j];
      flush();
      tokens.push({
        kind: 'stars', count: j - i, opens: [], closes: [],
        canOpen: next !== undefined && !/\s/.test(next),
        canClose: prev !== undefined && !/\s/.test(prev),
      });
      i = j;
      continue;
    }
    buf += c;
    i++;
  }
  flush();
  return resolveEmphasis(tokens);
}

/**
 * Pairs each closing run with the nearest earlier opener, two stars (bold) when both have two to
 * spare, else one (italic). Runs between a pair can no longer match. Leftover stars are literal.
 */
function resolveEmphasis(tokens: Token[]): Inline[] {
  for (let ci = 0; ci < tokens.length; ci++) {
    const closer = tokens[ci];
    if (closer.kind !== 'stars' || !closer.canClose) continue;
    while (closer.count > 0) {
      let oi = ci - 1;
      while (oi >= 0) {
        const t = tokens[oi];
        if (t.kind === 'stars' && t.canOpen && t.count > 0) break;
        oi--;
      }
      if (oi < 0) break;
      const opener = tokens[oi] as Extract<Token, { kind: 'stars' }>;
      const n = opener.count >= 2 && closer.count >= 2 ? 2 : 1;
      const tag = n === 2 ? 'bold' : 'italic';
      opener.count -= n;
      closer.count -= n;
      // Later pairs are outer: they open earlier and close later.
      opener.opens.unshift(tag);
      closer.closes.push(tag);
      for (let m = oi + 1; m < ci; m++) {
        const between = tokens[m];
        if (between.kind === 'stars') between.canOpen = between.canClose = false;
      }
    }
  }

  const root: Inline[] = [];
  const stack: { tag: 'bold' | 'italic'; children: Inline[] }[] = [];
  const out = () => (stack.length ? stack[stack.length - 1].children : root);
  const pushText = (text: string) => {
    const target = out();
    const last = target[target.length - 1];
    if (last?.type === 'text') last.text += text;
    else target.push({ type: 'text', text });
  };

  for (const t of tokens) {
    if (t.kind === 'nodes') {
      for (const n of t.nodes) {
        if (n.type === 'text') pushText(n.text);
        else out().push(n);
      }
      continue;
    }
    t.closes.forEach(() => {
      const frame = stack.pop()!;
      out().push({ type: frame.tag, children: frame.children });
    });
    if (t.count > 0) pushText('*'.repeat(t.count));
    for (const tag of t.opens) stack.push({ tag, children: [] });
  }
  return root;
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, c => HTML_ESCAPES[c]);

function inlineHtml(nodes: Inline[]): string {
  return nodes.map(n => {
    switch (n.type) {
      case 'text': return escapeHtml(n.text);
      case 'break': return '<br>';
      case 'bold': return `<strong>${inlineHtml(n.children)}</strong>`;
      case 'italic': return `<em>${inlineHtml(n.children)}</em>`;
      case 'link': return `<a href="${escapeHtml(n.href)}">${inlineHtml(n.children)}</a>`;
    }
  }).join('');
}

/** The comparison format from the spec. Not for injection into the DOM. */
export function toCanonicalHtml(blocks: Block[]): string {
  return blocks.map(b => {
    switch (b.type) {
      case 'paragraph': return `<p>${inlineHtml(b.children)}</p>`;
      case 'heading': return `<h3>${inlineHtml(b.children)}</h3>`;
      case 'list': {
        const tag = b.ordered ? 'ol' : 'ul';
        const start = b.ordered && b.start !== 1 ? ` start="${b.start}"` : '';
        return `<${tag}${start}>${b.items.map(i => `<li>${inlineHtml(i)}</li>`).join('')}</${tag}>`;
      }
    }
  }).join('');
}
