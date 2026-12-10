import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';

import { sponsors } from '../data/sponsors';
import { MeetingCarousel } from '../home/MeetingCarousel';
import { ThemeProvider } from '../theme';

const total = sponsors.length + 1;
let reduceListener: (on: boolean) => void = () => {};
let reduceNow = false;
let readerListener: (on: boolean) => void = () => {};
let readerNow = false;
let readerRemoved = 0;

beforeEach(() => {
  jest.useFakeTimers();
  reduceNow = false;
  readerNow = false;
  readerRemoved = 0;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockImplementation(async () => reduceNow);
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockImplementation(async () => readerNow);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((name: string, cb: (on: boolean) => void) => {
    if (name === 'reduceMotionChanged') reduceListener = cb;
    if (name === 'screenReaderChanged') {
      readerListener = cb;
      return { remove: () => void readerRemoved++ };
    }
    return { remove: () => {} };
  }) as never);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const show = async () => {
  await render(
    <ThemeProvider>
      <MeetingCarousel />
    </ThemeProvider>,
  );
  await fireEvent(screen.getByTestId('carousel'), 'layout', { nativeEvent: { layout: { width: 300, height: 169 } } });
  await act(async () => {}); // let isReduceMotionEnabled resolve
};
const dots = () => screen.getByLabelText(/^Slide \d+ of \d+$/).props.accessibilityLabel as string;
const tick = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

describe('MeetingCarousel', () => {
  it('starts on the banner, with one dot per slide', async () => {
    await show();
    expect(dots()).toBe(`Slide 1 of ${total}`);
    expect(screen.getByLabelText('Missouri Baptist Convention Annual Meeting')).toBeTruthy();
  });

  it('advances one slide every 5 seconds', async () => {
    await show();
    await tick(4900);
    expect(dots()).toBe(`Slide 1 of ${total}`);
    await tick(200);
    expect(dots()).toBe(`Slide 2 of ${total}`);
    await tick(5000);
    expect(dots()).toBe(`Slide 3 of ${total}`);
  });

  it('does not advance when Reduce Motion is on', async () => {
    reduceNow = true;
    await show();
    await tick(20000);
    expect(dots()).toBe(`Slide 1 of ${total}`);
  });

  it('stops when Reduce Motion is switched on, and starts again when it is switched off', async () => {
    await show();
    await tick(5100);
    expect(dots()).toBe(`Slide 2 of ${total}`);
    await act(async () => reduceListener(true));
    await tick(20000);
    expect(dots()).toBe(`Slide 2 of ${total}`);
    await act(async () => reduceListener(false));
    await tick(5100);
    expect(dots()).toBe(`Slide 3 of ${total}`);
  });

  it('does not advance when a screen reader is on at start', async () => {
    readerNow = true;
    await show();
    await tick(20000);
    expect(dots()).toBe(`Slide 1 of ${total}`);
  });

  it('stops when a screen reader is switched on, and starts again when it is switched off', async () => {
    await show();
    await tick(5100);
    expect(dots()).toBe(`Slide 2 of ${total}`);
    await act(async () => readerListener(true));
    await tick(20000);
    expect(dots()).toBe(`Slide 2 of ${total}`);
    await act(async () => readerListener(false));
    await tick(5100);
    expect(dots()).toBe(`Slide 3 of ${total}`);
  });

  it('removes the screen reader listener on unmount', async () => {
    await show();
    await act(async () => screen.unmount());
    expect(readerRemoved).toBe(1);
  });

  it('pauses while a finger is down', async () => {
    await show();
    const list = screen.getByTestId('carousel-list');
    await fireEvent(list, 'scrollBeginDrag');
    await tick(20000);
    expect(dots()).toBe(`Slide 1 of ${total}`);
    await fireEvent(list, 'scrollEndDrag');
    await tick(5100);
    expect(dots()).toBe(`Slide 2 of ${total}`);
  });

  it('wraps from the last sponsor back to the banner', async () => {
    await show();
    for (let k = 0; k < total; k++) await tick(5100);
    expect(dots()).toBe(`Slide 1 of ${total}`);
  });

  it('a sponsor slide is a button named for the sponsor that opens its link', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    await show();
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${sponsors[0].name}`) }));
    expect(open).toHaveBeenCalledWith(sponsors[0].link);
  });
});
