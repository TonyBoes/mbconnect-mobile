import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ChurchPicker, type ChurchInfo } from '../baptisms/ChurchPicker';
import type { Church } from '../domain/churches';
import { light, ThemeProvider } from '../theme';

const ch = (orgId: string, name: string, city: string): Church => ({ orgId, name, city, active: true });
const list = [ch('9001', 'First Baptist Church', 'Arnold'), ch('9002', 'First Baptist Church', 'Joplin'), ch('9003', "O'Fallon Baptist", "O'Fallon")];

type Node = { type: string; children?: (Node | string)[] | null };

/** The text of everything inside a scrolling region (host RCTScrollView) of what is on screen. */
const scrolledText = (): string => {
  const out: string[] = [];
  const text = (n: Node | string): string => (typeof n === 'string' ? n : (n.children ?? []).map(text).join(' '));
  const walk = (n: Node | string | null) => {
    if (!n || typeof n === 'string') return;
    if (n.type === 'RCTScrollView') out.push(text(n));
    (n.children ?? []).forEach(walk);
  };
  const json = screen.toJSON();
  (Array.isArray(json) ? json : [json]).forEach(walk);
  return out.join(' | ');
};

const showScaled = async (fontScale: number) =>
  render(
    <ThemeProvider colors={light} fontScale={fontScale}>
      <ChurchPicker visible churches={{ status: 'ready', list }} onConfirm={jest.fn()} onClose={jest.fn()} />
    </ThemeProvider>,
  );

type Props = Partial<React.ComponentProps<typeof ChurchPicker>>;
const show = async (p: Props = {}) => {
  const onConfirm = jest.fn<(i: ChurchInfo) => void>();
  const onClose = jest.fn();
  await render(
    <ThemeProvider colors={light} fontScale={1}>
      <ChurchPicker visible churches={{ status: 'ready', list }} onConfirm={onConfirm} onClose={onClose} {...p} />
    </ThemeProvider>,
  );
  return { onConfirm, onClose };
};
const type = async (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const search = async (q: string) => {
  await type('Search for your church', q);
  await act(async () => void jest.advanceTimersByTime(150));
};
const confirm = () => screen.getByRole('button', { name: 'Confirm' });

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('church picker', () => {
  it('is a labelled dialog titled Church Information with a Close button', async () => {
    const { onClose } = await show();
    expect(screen.getByText('Church Information')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('waits 150 ms after typing before searching', async () => {
    await show();
    await type('Search for your church', 'first');
    await act(async () => void jest.advanceTimersByTime(149));
    expect(screen.queryByText('Arnold')).toBeNull();
    await act(async () => void jest.advanceTimersByTime(1));
    expect(screen.getByText('Arnold')).toBeTruthy();
  });

  it('shows matches, and a message when there are none', async () => {
    await show();
    await search('ofallon');
    expect(screen.getAllByText(/Fallon/)).toHaveLength(2); // name and city
    await search('zzz');
    expect(screen.getByText('No matching churches.')).toBeTruthy();
  });

  it('shows at most 25 results', async () => {
    const many = Array.from({ length: 40 }, (_, i) => ch(String(i), `Church ${i}`, 'Town'));
    await show({ churches: { status: 'ready', list: many } });
    await search('church');
    expect(screen.getAllByRole('button', { name: /^Church \d+ Town$/ })).toHaveLength(25);
  });

  it('keeps Confirm off until a church is picked, then confirms it with its org id', async () => {
    const { onConfirm } = await show();
    expect(confirm().props.accessibilityState).toMatchObject({ disabled: true });
    await search('first joplin');
    await fireEvent.press(screen.getByRole('button', { name: /^First Baptist Church\W+Joplin$/ }));
    expect(screen.getByText('Church name')).toBeTruthy();
    await fireEvent.press(confirm());
    expect(onConfirm).toHaveBeenCalledWith({ name: 'First Baptist Church', city: 'Joplin', orgId: '9002' });
  });

  it('swaps to manual entry and back; typed text confirms normalised with no org id', async () => {
    const { onConfirm } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Manual Entry' }));
    expect(screen.queryByLabelText('Search for your church')).toBeNull();
    expect(confirm().props.accessibilityState).toMatchObject({ disabled: true });
    await type('Church name', 'new hope  ');
    await type('City', '   ');
    expect(confirm().props.accessibilityState).toMatchObject({ disabled: true });
    await type('City', 'st. louis');
    await fireEvent.press(confirm());
    expect(onConfirm).toHaveBeenCalledWith({ name: 'New Hope', city: 'St. Louis', orgId: null });
  });

  it('Church Search goes back to the search box', async () => {
    await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Manual Entry' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Church Search' }));
    expect(screen.getByLabelText('Search for your church')).toBeTruthy();
  });

  it('limits typed lengths to 160 for the name and 100 for the city', async () => {
    await show({ churches: { status: 'error' } });
    expect(screen.getByLabelText('Church name').props.maxLength).toBe(160);
    expect(screen.getByLabelText('City').props.maxLength).toBe(100);
  });

  it('when the list failed to load shows manual entry only', async () => {
    await show({ churches: { status: 'error' } });
    expect(screen.getByLabelText('Church name')).toBeTruthy();
    expect(screen.queryByLabelText('Search for your church')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Manual Entry' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Church Search' })).toBeNull();
  });

  it('while loading keeps the search layout, says so, and cannot confirm', async () => {
    await show({ churches: { status: 'loading' } });
    expect(screen.getByText('Loading churches…')).toBeTruthy();
    expect(confirm().props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('starts on the current listed church (found by org id)', async () => {
    const { onConfirm } = await show({ initial: { name: 'old', city: 'old', orgId: '9003' } });
    await fireEvent.press(confirm());
    expect(onConfirm).toHaveBeenCalledWith({ name: "O'Fallon Baptist", city: "O'Fallon", orgId: '9003' });
  });

  it('starts in manual entry for a current church that is not listed', async () => {
    await show({ initial: { name: 'Home Church', city: 'Nowhere', orgId: null } });
    expect(screen.getByLabelText('Church name').props.value).toBe('Home Church');
  });

  describe('at 200% text with the keyboard open', () => {
    it('keeps Confirm and Manual Entry outside any scrolling region', async () => {
      await showScaled(2);
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeTruthy();
      expect(scrolledText()).not.toMatch(/Confirm|Manual Entry/);
    });

    it('manual entry scrolls its fields but not Confirm or Church Search', async () => {
      await showScaled(2);
      await fireEvent.press(screen.getByRole('button', { name: 'Manual Entry' }));
      expect(scrolledText()).toMatch(/Church name/);
      expect(scrolledText()).not.toMatch(/Confirm|Church Search/);
    });

    it('typed text grows with the text size, like body text', async () => {
      await showScaled(2);
      expect(StyleSheet.flatten(screen.getByLabelText('Search for your church').props.style).fontSize).toBe(32);
      await fireEvent.press(screen.getByRole('button', { name: 'Manual Entry' }));
      expect(StyleSheet.flatten(screen.getByLabelText('City').props.style).fontSize).toBe(32);
    });
  });
});
