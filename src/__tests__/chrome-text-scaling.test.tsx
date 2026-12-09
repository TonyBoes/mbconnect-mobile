import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { light, ThemeProvider, scaleCaps } from '../theme';
import { Screen } from '../ui/Screen';
import { tabBarScreenOptions, tabOptions } from '../ui/tabBar';

const themed = (ui: React.ReactElement, fontScale: number) => <ThemeProvider colors={light} fontScale={fontScale}>{ui}</ThemeProvider>;
const label = (fontScale: number) => {
  const Label = tabOptions('home', 'Home').tabBarLabel;
  return themed(<Label focused />, fontScale);
};

describe('tab bar labels', () => {
  it('are 12 at normal text size', async () => {
    await render(label(1));
    expect(StyleSheet.flatten((await screen.findByText('Home')).props.style).fontSize).toBe(12);
  });
  it('follow the font scale up to the cap (1.15 -> 13.8)', async () => {
    await render(label(1.15));
    expect(StyleSheet.flatten((await screen.findByText('Home')).props.style).fontSize).toBeCloseTo(13.8);
  });
  it('stop growing at the cap at 200% text (12 x 1.3)', async () => {
    expect(scaleCaps.tabLabel).toBe(1.3);
    await render(label(2));
    expect(StyleSheet.flatten((await screen.findByText('Home')).props.style).fontSize).toBeCloseTo(15.6);
  });
});

describe('screen title', () => {
  const show = (fontScale: number) => render(themed(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}><Screen title="A very long title for a screen that needs several lines"><></></Screen></SafeAreaProvider>, fontScale));
  it('is held to one line at normal size', async () => {
    await show(1);
    expect((await screen.findByText(/A very long title/)).props.numberOfLines).toBe(1);
  });
  it('wraps above 130% text', async () => {
    await show(2);
    expect((await screen.findByText(/A very long title/)).props.numberOfLines).toBeUndefined();
  });
});

describe('tab bar height', () => {
  const h = (fs?: number) => tabBarScreenOptions(light, 0, fs).tabBarStyle.height;
  it('is 64 at normal size and grows by the extra label line at the cap (64 + 16 x 0.3)', () => {
    expect(h()).toBe(64);
    expect(h(2)).toBeCloseTo(68.8);
  });
});
