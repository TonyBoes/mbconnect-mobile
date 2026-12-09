import { describe, expect, it } from '@jest/globals';

import { Block, Inline, parseBody, toCanonicalHtml } from '../domain/bodyFormat';
import { BODY_FORMAT_CASES } from '../test-support/bodyFormatCases';

function links(blocks: Block[]): string[] {
  const hrefs: string[] = [];
  const walk = (nodes: Inline[]) => {
    for (const n of nodes) {
      if (n.type === 'link') hrefs.push(n.href);
      if (n.type === 'bold' || n.type === 'italic' || n.type === 'link') walk(n.children);
    }
  };
  for (const b of blocks) {
    if (b.type === 'list') b.items.forEach(walk);
    else walk(b.children);
  }
  return hrefs;
}

describe('body format', () => {
  it('has the 50 shared cases', () => {
    expect(BODY_FORMAT_CASES.length).toBe(50);
  });

  for (const c of BODY_FORMAT_CASES) {
    it(`canonical HTML: ${c.name}`, () => {
      expect(toCanonicalHtml(parseBody(c.input))).toBe(c.html);
    });
  }

  describe('link schemes', () => {
    const hrefsFor = (url: string) => links(parseBody(`[x](${url})`));

    it('links https, mailto and tel, case-insensitively', () => {
      for (const url of ['https://a.org', 'HTTPS://a.org', 'mailto:a@b.org', 'tel:+15551234567']) {
        expect(hrefsFor(url)).toEqual([url]);
      }
    });

    it('never links other schemes, including relative URLs', () => {
      for (const url of ['http://a.org', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x',
        'ftp://a.org', '//a.org', '/path', 'a.org', 'file:///etc/passwd', 'httpsx://a.org']) {
        const blocks = parseBody(`[x](${url})`);
        expect(links(blocks)).toEqual([]);
        expect(toCanonicalHtml(blocks)).toBe('<p>x</p>');
      }
    });
  });

  it('gives the AST a break node between paragraph lines', () => {
    expect(parseBody('a\nb')).toEqual([
      { type: 'paragraph', children: [{ type: 'text', text: 'a' }, { type: 'break' }, { type: 'text', text: 'b' }] },
    ]);
  });
});
