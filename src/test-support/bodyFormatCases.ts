// Source: dev-notes/admin-tool-news-and-calendar.md, "Body format test cases". Copied verbatim; the doc is authoritative.
export interface BodyFormatCase { name: string; input: string; html: string }

export const BODY_FORMAT_CASES: BodyFormatCase[] = [
    {
      "name": "empty body",
      "input": "",
      "html": ""
    },
    {
      "name": "blank lines only",
      "input": "\n\n  \n",
      "html": ""
    },
    {
      "name": "one paragraph",
      "input": "Hello world",
      "html": "<p>Hello world</p>"
    },
    {
      "name": "blank lines separate paragraphs; several count as one",
      "input": "One\n\n\nTwo",
      "html": "<p>One</p><p>Two</p>"
    },
    {
      "name": "single newline is a line break",
      "input": "Line one\nLine two",
      "html": "<p>Line one<br>Line two</p>"
    },
    {
      "name": "CRLF normalised, lines trimmed",
      "input": "  One  \r\nTwo\r\n\r\nThree",
      "html": "<p>One<br>Two</p><p>Three</p>"
    },
    {
      "name": "bold and italic",
      "input": "**bold** and *italic*",
      "html": "<p><strong>bold</strong> and <em>italic</em></p>"
    },
    {
      "name": "italic nested in bold",
      "input": "**bold *and italic***",
      "html": "<p><strong>bold <em>and italic</em></strong></p>"
    },
    {
      "name": "triple star is bold and italic",
      "input": "***both***",
      "html": "<p><em><strong>both</strong></em></p>"
    },
    {
      "name": "star between spaces is literal",
      "input": "5 * 3 = 15",
      "html": "<p>5 * 3 = 15</p>"
    },
    {
      "name": "unclosed italic is literal",
      "input": "*not closed",
      "html": "<p>*not closed</p>"
    },
    {
      "name": "unclosed bold is literal",
      "input": "**not closed",
      "html": "<p>**not closed</p>"
    },
    {
      "name": "closer after a space does not close",
      "input": "*a *",
      "html": "<p>*a *</p>"
    },
    {
      "name": "markers do not pair across a line break",
      "input": "*one\ntwo*",
      "html": "<p>*one<br>two*</p>"
    },
    {
      "name": "star inside a word still pairs",
      "input": "2*3*4",
      "html": "<p>2<em>3</em>4</p>"
    },
    {
      "name": "underscores are literal",
      "input": "snake_case and _x_",
      "html": "<p>snake_case and _x_</p>"
    },
    {
      "name": "escaped stars are literal",
      "input": "\\*not italic\\*",
      "html": "<p>*not italic*</p>"
    },
    {
      "name": "escaped bracket prevents a link",
      "input": "\\[not a link](https://mobaptist.org)",
      "html": "<p>[not a link](https://mobaptist.org)</p>"
    },
    {
      "name": "backslash before other characters is literal",
      "input": "C:\\path\\to",
      "html": "<p>C:\\path\\to</p>"
    },
    {
      "name": "escaped backslash",
      "input": "a \\\\ b",
      "html": "<p>a \\ b</p>"
    },
    {
      "name": "link",
      "input": "[MBC](https://mobaptist.org)",
      "html": "<p><a href=\"https://mobaptist.org\">MBC</a></p>"
    },
    {
      "name": "formatting inside link text",
      "input": "[**Register** now](https://mobaptist.org/register)",
      "html": "<p><a href=\"https://mobaptist.org/register\"><strong>Register</strong> now</a></p>"
    },
    {
      "name": "mailto and tel links",
      "input": "[Email us](mailto:info@mobaptist.org) or [call](tel:+15735550100)",
      "html": "<p><a href=\"mailto:info@mobaptist.org\">Email us</a> or <a href=\"tel:+15735550100\">call</a></p>"
    },
    {
      "name": "http link renders text only",
      "input": "[Old site](http://example.com)",
      "html": "<p>Old site</p>"
    },
    {
      "name": "javascript link renders text only",
      "input": "[x](javascript:alert(1))",
      "html": "<p>x</p>"
    },
    {
      "name": "relative link renders text only",
      "input": "[x](/path)",
      "html": "<p>x</p>"
    },
    {
      "name": "scheme is case-insensitive, href kept as written",
      "input": "[A](HTTPS://mobaptist.org)",
      "html": "<p><a href=\"HTTPS://mobaptist.org\">A</a></p>"
    },
    {
      "name": "balanced parentheses in a URL",
      "input": "[Wiki](https://en.wikipedia.org/wiki/Baptists_(disambiguation))",
      "html": "<p><a href=\"https://en.wikipedia.org/wiki/Baptists_(disambiguation)\">Wiki</a></p>"
    },
    {
      "name": "URL with a space is not a link",
      "input": "[a](https://mobaptist.org/a b)",
      "html": "<p>[a](https://mobaptist.org/a b)</p>"
    },
    {
      "name": "bare URL is not linked",
      "input": "Visit https://mobaptist.org today",
      "html": "<p>Visit https://mobaptist.org today</p>"
    },
    {
      "name": "raw HTML is escaped text",
      "input": "<b>hi</b> & \"q\"",
      "html": "<p>&lt;b&gt;hi&lt;/b&gt; &amp; &quot;q&quot;</p>"
    },
    {
      "name": "ampersand escaped in href",
      "input": "[a](https://mobaptist.org/?a=1&b=2)",
      "html": "<p><a href=\"https://mobaptist.org/?a=1&amp;b=2\">a</a></p>"
    },
    {
      "name": "heading then paragraph, no blank line needed",
      "input": "### Title\nText",
      "html": "<h3>Title</h3><p>Text</p>"
    },
    {
      "name": "formatting inside a heading",
      "input": "### **Big** news",
      "html": "<h3><strong>Big</strong> news</h3>"
    },
    {
      "name": "paragraph line then heading",
      "input": "Intro\n### Head",
      "html": "<p>Intro</p><h3>Head</h3>"
    },
    {
      "name": "other heading levels are text",
      "input": "## Two\n#### Four\n###No space",
      "html": "<p>## Two<br>#### Four<br>###No space</p>"
    },
    {
      "name": "empty heading marker is text",
      "input": "### ",
      "html": "<p>###</p>"
    },
    {
      "name": "bulleted list with formatting",
      "input": "- One\n- **Two**\n- [Three](https://mobaptist.org)",
      "html": "<ul><li>One</li><li><strong>Two</strong></li><li><a href=\"https://mobaptist.org\">Three</a></li></ul>"
    },
    {
      "name": "numbered list",
      "input": "1. A\n2. B",
      "html": "<ol><li>A</li><li>B</li></ol>"
    },
    {
      "name": "numbered list keeps its first number, ignores later ones",
      "input": "3. C\n7. D",
      "html": "<ol start=\"3\"><li>C</li><li>D</li></ol>"
    },
    {
      "name": "list directly after a paragraph line",
      "input": "Bring:\n- Bible\n- Notebook",
      "html": "<p>Bring:</p><ul><li>Bible</li><li>Notebook</li></ul>"
    },
    {
      "name": "text line after an item ends the list",
      "input": "- One\nAfter",
      "html": "<ul><li>One</li></ul><p>After</p>"
    },
    {
      "name": "blank line ends a list",
      "input": "- One\n\n- Two",
      "html": "<ul><li>One</li></ul><ul><li>Two</li></ul>"
    },
    {
      "name": "switching item kind starts a new list",
      "input": "- A\n1. B",
      "html": "<ul><li>A</li></ul><ol><li>B</li></ol>"
    },
    {
      "name": "indentation is ignored, lists do not nest",
      "input": "- A\n  - B",
      "html": "<ul><li>A</li><li>B</li></ul>"
    },
    {
      "name": "empty item markers are text",
      "input": "- \n1. ",
      "html": "<p>-<br>1.</p>"
    },
    {
      "name": "marker without a space is text",
      "input": "-dash",
      "html": "<p>-dash</p>"
    },
    {
      "name": "escaped dash is not a list",
      "input": "\\- not a list",
      "html": "<p>- not a list</p>"
    },
    {
      "name": "a year followed by a period starts a numbered list",
      "input": "2026. was a good year",
      "html": "<ol start=\"2026\"><li>was a good year</li></ol>"
    },
    {
      "name": "escaped period avoids that",
      "input": "2026\\. was a good year",
      "html": "<p>2026. was a good year</p>"
    }
  ];
