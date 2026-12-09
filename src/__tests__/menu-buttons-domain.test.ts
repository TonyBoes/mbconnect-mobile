import { describe, expect, it } from '@jest/globals';

import { homeMenuButtons, menuButtonIcon, type MenuButton } from '../domain/menuButtons';

const b = (id: string, extra: Partial<MenuButton> = {}): MenuButton => ({ id, label: id, active: true, priority: 1, link: 'https://mobaptist.org', linkType: 'web', ...extra });

describe('homeMenuButtons', () => {
  it('drops inactive buttons', () => {
    expect(homeMenuButtons([b('Give'), b('Hidden', { active: false })]).map((x) => x.label)).toEqual(['Give']);
  });

  it('sorts by priority ascending, then by label', () => {
    const list = [b('Zed', { priority: 1 }), b('Late', { priority: 5 }), b('Alpha', { priority: 1 }), b('First', { priority: 0 })];
    expect(homeMenuButtons(list).map((x) => x.label)).toEqual(['First', 'Alpha', 'Zed', 'Late']);
  });
});

describe('menuButtonIcon', () => {
  it('maps a known icon name to its outline icon', () => {
    expect(menuButtonIcon('heart')).toBe('heart-outline');
  });

  it('falls back to the link icon for a missing or unknown name', () => {
    expect(menuButtonIcon(undefined)).toBe('link-outline');
    expect(menuButtonIcon('nope')).toBe('link-outline');
  });
});
