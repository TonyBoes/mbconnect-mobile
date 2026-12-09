import { describe, expect, it, jest } from '@jest/globals';
import { renderRouter, screen } from 'expo-router/testing-library';

import TabLayout from '../app/_layout';

// The real cache and Firestore listener sit behind these; the layout test only checks the tabs.
jest.mock('../data/cache', () => ({ contentCache: { get: async () => null, set: async () => {}, remove: async () => {} } }));
jest.mock('../data/flagsSource', () => ({ firestoreFlagsSource: { subscribe: () => () => {} } }));

describe('tab layout', () => {
  it('shows the Alerts, Home and Menu tabs', async () => {
    await renderRouter({
      _layout: TabLayout,
      index: () => null,
      alerts: () => null,
      menu: () => null,
      dev: () => null,
    });
    expect(await screen.findByText('Alerts')).toBeTruthy();
    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('Menu')).toBeTruthy();
  });
});
