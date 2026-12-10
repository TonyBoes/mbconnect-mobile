import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import React from 'react';
import { Text as RNText } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorBoundary, NotConfiguredGate } from '../app/_layout';
import { ThemeProvider } from '../theme';

let mockConfigured = true;
jest.mock('../data/firebase', () => ({ isFirebaseConfigured: () => mockConfigured }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 0 } };

describe('root error boundary', () => {
  it('shows a neutral message for a throwing screen, and Try again renders the screen again', async () => {
    let fail = true;
    const Thrower = () => {
      if (fail) throw new Error('boom');
      return <RNText>screen is back</RNText>;
    };
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await renderRouter({ _layout: () => <Slot />, index: { default: Thrower, ErrorBoundary } });
    expect(await screen.findByText(/something went wrong/i)).toBeTruthy();
    expect(screen.queryByText(/saved details/i)).toBeNull();
    fail = false;
    await fireEvent.press(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText('screen is back')).toBeTruthy();
    jest.restoreAllMocks();
  });
});

describe('not-configured notice', () => {
  const Probe = () => <RNText testID="probe">{`top:${useSafeAreaInsets().top}`}</RNText>;
  const gate = () => (
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <NotConfiguredGate><Probe /></NotConfiguredGate>
      </ThemeProvider>
    </SafeAreaProvider>
  );
  it('sits below the status bar and tells the screens under it the gap is used', async () => {
    mockConfigured = false;
    await render(gate());
    expect(screen.getByText(/isn't set up to connect/i)).toBeTruthy();
    expect(screen.getByTestId('probe').props.children).toBe('top:0');
    expect(JSON.stringify(screen.getByTestId('not-configured-notice').props.style)).toContain('"paddingTop":59'); // 47 + spacing.m (12)
  });
  it('shows nothing extra when configured', async () => {
    mockConfigured = true;
    await render(gate());
    expect(screen.queryByText(/isn't set up to connect/i)).toBeNull();
    expect(screen.getByTestId('probe').props.children).toBe('top:47');
  });
});
