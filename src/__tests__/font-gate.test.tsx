import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { FontGate } from '../theme/FontGate';

let mockFontState: [boolean, Error | null] = [false, null];
const mockHide = jest.fn(async () => {});

jest.mock('expo-font', () => ({ useFonts: () => mockFontState }));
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
    const r = await render(ui);
    expect(r.getByText('first screen')).toBeTruthy();
    expect(mockHide).toHaveBeenCalled();
  });
});
