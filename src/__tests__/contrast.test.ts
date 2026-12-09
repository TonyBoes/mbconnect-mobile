import { describe, expect, it } from '@jest/globals';

import { contrastRatio, dark, light, type Colors } from '../theme';

describe('contrastRatio', () => {
  it('matches known WCAG values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });
});

function pairs(c: Colors): [string, string, string][] {
  const out: [string, string, string][] = [];
  for (const bg of ['background', 'surface'] as const) {
    for (const fg of ['text', 'textSecondary', 'primary'] as const) out.push([`${fg} on ${bg}`, c[fg], c[bg]]);
  }
  out.push(['onBrand on brandNavy', c.onBrand, c.brandNavy]);
  out.push(['surface on primary (selected chip)', c.surface, c.primary]);
  out.push(['onDanger on danger badge', c.onDanger, c.danger.text]);
  for (const s of ['success', 'warning', 'danger'] as const) {
    out.push([`${s} chip text on tint`, c[s].text, c[s].tint]);
    out.push([`${s} text on surface`, c[s].text, c.surface]);
    out.push([`${s} text on background`, c[s].text, c.background]);
  }
  return out;
}

describe.each([['light', light], ['dark', dark]] as const)('%s token pairs', (_n, colors) => {
  it.each(pairs(colors))('%s is at least 4.5:1', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each([['light', light], ['dark', dark]] as const)('%s control tokens', (_n, c) => {
  it('filled button label (onPrimary) is at least 4.5:1 on primary', () => {
    expect(contrastRatio(c.onPrimary, c.primary)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(['background', 'surface'] as const)('control border is at least 3:1 on %s', (bg) => {
    expect(contrastRatio(c.controlBorder, c[bg])).toBeGreaterThanOrEqual(3);
  });
});
