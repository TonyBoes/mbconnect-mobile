import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { FontGate } from '../theme/FontGate';
import { fontFiles } from '../theme/fontFiles';

let mockFontState: [boolean, Error | null] = [false, null];
const mockHide = jest.fn(async () => {});

const mockUseFonts = jest.fn((_files: unknown) => mockFontState);
jest.mock('expo-font', () => ({ useFonts: (files: unknown) => mockUseFonts(files) }));
jest.mock('expo-splash-screen', () => ({
  hideAsync: () => mockHide(),
  preventAutoHideAsync: async () => true,
}));

const ui = (
  <FontGate>
    <Text>first screen</Text>
  </FontGate>
);

describe('FontGate', () => {
  beforeEach(() => {
    mockHide.mockClear();
  });

  it('loads the bundled font files', async () => {
    mockFontState = [true, null];
    await render(ui);
    expect(mockUseFonts).toHaveBeenCalledWith(fontFiles);
  });
  it('holds the splash and shows nothing until the fonts load', async () => {
    mockFontState = [false, null];
    const r = await render(ui);
    expect(r.queryByText('first screen')).toBeNull();
    expect(mockHide).not.toHaveBeenCalled();
  });
  it('shows the app and hides the splash once loaded', async () => {
    mockFontState = [true, null];
    const r = await render(ui);
    expect(r.getByText('first screen')).toBeTruthy();
    expect(mockHide).toHaveBeenCalled();
  });
  it('starts anyway when loading fails', async () => {
    mockFontState = [false, new Error('no font')];
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const r = await render(ui);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
    expect(r.getByText('first screen')).toBeTruthy();
    expect(mockHide).toHaveBeenCalled();
  });
});
