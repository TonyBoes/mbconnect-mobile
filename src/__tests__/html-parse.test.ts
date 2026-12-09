import { describe, expect, it } from '@jest/globals';

import { parseHtml } from '../html/parseHtml';

const t = (s: string) => ({ t: 'text', s, bold: false, italic: false, href: null }) as const;

describe('parseHtml', () => {
  it('reads the seeded alert: a paragraph with bold text', () => {
    const html = '<p>Camp is <strong>closed</strong> on Saturday because of the storm forecast. Registered campers will be contacted.</p>';
    expect(parseHtml(html)).toEqual([
      {
        k: 'p',
        inlines: [
          t('Camp is '),
          { ...t('closed'), bold: true },
          t(' on Saturday because of the storm forecast. Registered campers will be contacted.'),
        ],
      },
    ]);
  });

  it('reads a paragraph and an unordered list', () => {
    const blocks = parseHtml('<p>Register online.</p><ul><li>Pastors and spouses</li><li>Guests</li></ul>');
    expect(blocks).toEqual([
      { k: 'p', inlines: [t('Register online.')] },
      { k: 'list', ordered: false, items: [[t('Pastors and spouses')], [t('Guests')]] },
    ]);
  });

  it('reads an ordered list, h3, i/em, b and br', () => {
    const blocks = parseHtml('<h3>Title</h3><ol><li>One</li></ol><p><b>a</b><br><i>b</i><em>c</em></p>');
    expect(blocks[0]).toEqual({ k: 'h3', inlines: [t('Title')] });
    expect(blocks[1]).toEqual({ k: 'list', ordered: true, items: [[t('One')]] });
    expect(blocks[2]).toEqual({
      k: 'p',
      inlines: [{ ...t('a'), bold: true }, { t: 'br' }, { ...t('bc'), italic: true }],
    });
  });

  it('keeps https, mailto and tel links', () => {
    const hrefs = ['https://a.org/x', 'mailto:info@mobaptist.org', 'tel:+15735551212'];
    for (const h of hrefs) {
      const [p] = parseHtml(`<p><a href="${h}">go</a></p>`);
      expect(p).toEqual({ k: 'p', inlines: [{ ...t('go'), href: h }] });
    }
  });

  it('shows links with other schemes as plain text', () => {
    for (const h of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'http://a.org', 'ftp://a.org', '/relative', '//evil.com']) {
      const [p] = parseHtml(`<p><a href="${h}">go</a></p>`);
      expect(p).toEqual({ k: 'p', inlines: [t('go')] });
    }
    expect(parseHtml('<p><a>no href</a></p>')).toEqual([{ k: 'p', inlines: [t('no href')] }]);
  });

  it('drops script and style with their contents', () => {
    const blocks = parseHtml('<p>a</p><script>alert(1)</script><style>p{color:red}</style><p>b<script>x()</script></p>');
    expect(blocks).toEqual([
      { k: 'p', inlines: [t('a')] },
      { k: 'p', inlines: [t('b')] },
    ]);
    expect(JSON.stringify(parseHtml('<SCRIPT >bad()</SCRIPT>ok'))).not.toContain('bad');
    expect(JSON.stringify(parseHtml('<script>never closed'))).not.toContain('never');
  });

  it('ignores on* and other attributes, keeping only a safe href', () => {
    const blocks = parseHtml('<p onclick="x()" style="color:red"><b onmouseover="y()">hi</b> <a title="a>b" onclick="z()" href=\'https://a.org\'>l</a></p>');
    expect(blocks).toEqual([
      { k: 'p', inlines: [{ ...t('hi'), bold: true }, t(' '), { ...t('l'), href: 'https://a.org' }] },
    ]);
  });

  it('shows other tags as their plain text', () => {
    const blocks = parseHtml('<div>plain <img src=x onerror=alert(1)> <iframe src="https://x"></iframe><span>text</span></div>');
    expect(JSON.stringify(blocks)).not.toMatch(/img|iframe|onerror|<|>/);
    expect(blocks).toEqual([{ k: 'p', inlines: [t('plain text')] }]);
  });

  it('treats text without tags as one paragraph and decodes entities', () => {
    expect(parseHtml('Fish &amp; chips &lt;3 &#39;ok&#39; &nbsp;done')).toEqual([
      { k: 'p', inlines: [t("Fish & chips <3 'ok' done")] },
    ]);
    // decoded text is never parsed again
    expect(parseHtml('&lt;script&gt;x&lt;/script&gt;')).toEqual([{ k: 'p', inlines: [t('<script>x</script>')] }]);
  });

  it('copes with unclosed and stray tags, and empty input', () => {
    expect(parseHtml('<p>one<p>two</b></i></a></li>')).toEqual([
      { k: 'p', inlines: [t('one')] },
      { k: 'p', inlines: [t('two')] },
    ]);
    expect(parseHtml('')).toEqual([]);
    expect(parseHtml('  <p> </p> ')).toEqual([]);
    expect(parseHtml('<li>loose</li>')).toEqual([{ k: 'p', inlines: [t('loose')] }]);
  });
});

describe('parseHtml hostile links', () => {
  const hrefOf = (html: string) => {
    const p = parseHtml(html)[0];
    return p && p.k === 'p' ? p.inlines.map((i) => (i.t === 'text' ? i.href : null)) : [];
  };
  it.each([
    ['hex entity', '<a href="&#x6a;avascript:alert(1)">x</a>'],
    ['decimal entity', '<a href="&#106;avascript:alert(1)">x</a>'],
    ['named colon', '<a href="javascript&colon;alert(1)">x</a>'],
    ['double encoded', '<a href="&amp;#106;avascript:alert(1)">x</a>'],
    ['double encoded hex', '<a href="&amp;#x6a;avascript:alert(1)">x</a>'],
    ['tab inside', '<a href="java&#9;script:alert(1)">x</a>'],
    ['entity-hidden http', '<a href="&#104;ttp://x.org">x</a>'],
  ])('drops the href: %s', (_n, html) => {
    expect(hrefOf(html)).toEqual([null]);
  });
  it('still keeps an entity-encoded https link, decoded', () => {
    expect(hrefOf('<a href="&#x68;ttps://x.org/?a=1&amp;b=2">x</a>')).toEqual(['https://x.org/?a=1&b=2']);
  });
});
