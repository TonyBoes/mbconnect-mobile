import { describe, expect, it } from '@jest/globals';
import { renderRouter, screen } from 'expo-router/testing-library';

import TabLayout from '../app/_layout';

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
