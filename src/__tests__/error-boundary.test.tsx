import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '../app/_layout';

jest.mock('../data/firebase', () => ({ isFirebaseConfigured: () => true }));

describe('root error boundary', () => {
  it('shows a message and Try again, and Try again calls retry', async () => {
    const retry = jest.fn(() => Promise.resolve());
    await render(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <ErrorBoundary error={new Error('boom')} retry={retry} />
      </SafeAreaProvider>,
    );
    expect(await screen.findByText(/something went wrong/i)).toBeTruthy();
    await fireEvent.press(await screen.findByRole('button', { name: /try again/i }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
