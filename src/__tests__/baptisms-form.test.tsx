import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { AccessibilityInfo, Linking, StyleSheet } from 'react-native';

import { BaptismsForm, type BaptismSend, type LoadTotals } from '../baptisms/BaptismsForm';
import type { Church } from '../domain/churches';
import { light, ThemeProvider } from '../theme';

const ch = (orgId: string, name: string, city: string): Church => ({ orgId, name, city, active: true });
const list = [ch('9001', 'First Baptist Church', 'Arnold'), ch('9002', 'Grace Baptist', 'Joplin')];
const NOW = Date.UTC(2026, 11, 9, 18, 0, 0); // 9 Dec 2026
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000);

type P = { fontScale?: number; onDone?: () => void; loadTotals?: LoadTotals; send?: BaptismSend; churches?: React.ComponentProps<typeof BaptismsForm>['churches'] };
const show = async (p: P = {}) => {
  const loadTotals = p.loadTotals ?? jest.fn<LoadTotals>(async () => null);
  const send = p.send ?? jest.fn<BaptismSend>(async () => {});
  await render(
    <ThemeProvider colors={light} fontScale={p.fontScale ?? 1}>
      <BaptismsForm churches={p.churches ?? { status: 'ready', list }} loadTotals={loadTotals} send={send} now={() => NOW} onDone={p.onDone} />
    </ThemeProvider>,
  );
  return { loadTotals, send };
};
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const sendButton = () => screen.getByRole('button', { name: 'Send update' });
const disabled = () => sendButton().props.accessibilityState.disabled;

/** Pick a listed church through the real picker. */
const pickListed = async (query = 'grace') => {
  await fireEvent.press(screen.getByRole('button', { name: 'Tap to provide church information' }));
  await type('Search for your church', query);
  await act(async () => void (await new Promise((r) => setTimeout(r, 200))));
  await fireEvent.press(screen.getAllByRole('button').find((b) => /Grace Baptist|First Baptist/.test(String(b.props.accessibilityLabel ?? '')) || false) ?? screen.getByText(/Baptist/));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
};
const pickTyped = async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Tap to provide church information' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Manual Entry' }));
  await type('Church name', 'new hope');
  await type('City', 'st. louis');
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
};

describe('baptisms form', () => {
  it('starts with the church prompt, no totals, and Send update off', async () => {
    await show();
    expect(screen.getByText('Share your baptisms')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tap to provide church information' })).toBeTruthy();
    expect(screen.queryByText(/So far in/)).toBeNull();
    expect(disabled()).toBe(true);
  });

  it('shows the picked church with a Change button', async () => {
    await show();
    await pickListed();
    expect(screen.getByText('Grace Baptist')).toBeTruthy();
    expect(screen.getByText('Joplin')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Change church' })).toBeTruthy();
  });

  it('reads the totals once per listed church pick, for this year', async () => {
    const { loadTotals } = await show();
    await pickListed();
    await waitFor(() => expect(loadTotals).toHaveBeenCalledTimes(1));
    expect(loadTotals).toHaveBeenCalledWith('9002', 2026);
  });

  it('says "baptism has" for one and "baptisms have" for many, with the last update date', async () => {
    const one = jest.fn<LoadTotals>(async () => ({ total: 1, lastUpdatedAt: new Date(Date.UTC(2026, 2, 5, 18)) }));
    await show({ loadTotals: one });
    await pickListed();
    expect(await screen.findByText('So far in 2026, 1 baptism has been shared for this church.')).toBeTruthy();
    expect(screen.getByText('Last update received: Mar 5, 2026.')).toBeTruthy();
  });

  it('says baptisms have for several', async () => {
    await show({ loadTotals: async () => ({ total: 12, lastUpdatedAt: null }) });
    await pickListed();
    expect(await screen.findByText('So far in 2026, 12 baptisms have been shared for this church.')).toBeTruthy();
    expect(screen.queryByText(/Last update received/)).toBeNull();
  });

  it('says so when nothing has been shared yet', async () => {
    await show();
    await pickListed();
    expect(await screen.findByText('No baptisms have been shared for this church yet in 2026.')).toBeTruthy();
  });

  it('says so when the totals cannot be loaded, and sending stays possible', async () => {
    await show({ loadTotals: async () => { throw new Error('offline'); } });
    await pickListed();
    expect(await screen.findByText("We couldn't load this church's numbers.")).toBeTruthy();
    await type('Your name', 'Pat');
    await type('Baptism Amount', '3');
    expect(disabled()).toBe(false);
  });

  it('shows the review note for a typed church and reads no totals', async () => {
    const { loadTotals } = await show();
    await pickTyped();
    expect(screen.getByText("Your submission will be reviewed. We'll check why your church isn't in our database yet.")).toBeTruthy();
    expect(screen.queryByText(/So far in/)).toBeNull();
    expect(loadTotals).not.toHaveBeenCalled();
  });

  it('warns and requires the checkbox when the last update is under 14 days old', async () => {
    await show({ loadTotals: async () => ({ total: 4, lastUpdatedAt: daysAgo(3) }) });
    await pickListed();
    expect(await screen.findByText('Recent update received')).toBeTruthy();
    expect(screen.getByText(/An update for this church was received on Dec 6, 2026\. Please include only baptisms since then, so they aren't counted twice\./)).toBeTruthy();
    await type('Your name', 'Pat');
    await type('Baptism Amount', '3');
    expect(disabled()).toBe(true);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'These baptisms are new.' }));
    expect(disabled()).toBe(false);
  });

  it('needs no checkbox from 14 days on', async () => {
    await show({ loadTotals: async () => ({ total: 4, lastUpdatedAt: daysAgo(14) }) });
    await pickListed();
    await screen.findByText(/So far in/);
    expect(screen.queryByText('Recent update received')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    await type('Your name', 'Pat');
    await type('Baptism Amount', '3');
    expect(disabled()).toBe(false);
  });

  it('clears the checkbox when the church changes', async () => {
    await show({ loadTotals: async () => ({ total: 4, lastUpdatedAt: daysAgo(3) }) });
    await pickListed();
    await fireEvent.press(await screen.findByRole('checkbox', { name: 'These baptisms are new.' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Change church' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
    expect((await screen.findByRole('checkbox', { name: 'These baptisms are new.' })).props.accessibilityState.checked).toBe(false);
  });

  describe('validation', () => {
    const ready = async () => {
      await show();
      await pickTyped();
      await type('Your name', 'Pat');
    };

    it('accepts whole numbers from 1 to 500', async () => {
      await ready();
      for (const ok of ['1', '500', ' 42 ']) {
        await type('Baptism Amount', ok);
        expect(disabled()).toBe(false);
        expect(screen.queryByText('Enter a whole number from 1 to 500.')).toBeNull();
      }
    });

    it('rejects 0, 501, decimals, negatives and text with the message', async () => {
      await ready();
      for (const bad of ['0', '501', '2.5', '-3', 'abc', '1e2']) {
        await type('Baptism Amount', bad);
        expect(screen.getByText('Enter a whole number from 1 to 500.')).toBeTruthy();
        expect(disabled()).toBe(true);
      }
    });

    it('shows no message while the amount is empty, but keeps Send update off', async () => {
      await ready();
      expect(screen.queryByText('Enter a whole number from 1 to 500.')).toBeNull();
      expect(disabled()).toBe(true);
    });

    it('needs a name of 1 to 100 characters (blank does not count)', async () => {
      await ready();
      await type('Baptism Amount', '2');
      expect(disabled()).toBe(false);
      await type('Your name', '   ');
      expect(disabled()).toBe(true);
      expect(screen.getByLabelText('Your name').props.maxLength).toBe(100);
    });

    it('needs a church', async () => {
      await show();
      await type('Your name', 'Pat');
      await type('Baptism Amount', '2');
      expect(disabled()).toBe(true);
    });
  });

  it('sends the trimmed values and, for a listed church, its org id', async () => {
    const { send } = await show();
    await pickListed();
    await type('Your name', '  Pat Lee ');
    await type('Baptism Amount', ' 7 ');
    await fireEvent.press(sendButton());
    expect(send).toHaveBeenCalledWith({ church: { name: 'Grace Baptist', city: 'Joplin', orgId: '9002' }, submitterName: 'Pat Lee', count: 7, year: 2026 });
  });

  it('sends a typed church with no org id', async () => {
    const { send } = await show();
    await pickTyped();
    await type('Your name', 'Pat');
    await type('Baptism Amount', '2');
    await fireEvent.press(sendButton());
    expect(send).toHaveBeenCalledWith({ church: { name: 'New Hope', city: 'St. Louis', orgId: null }, submitterName: 'Pat', count: 2, year: 2026 });
  });

  it('shows the send error and lets the user try again', async () => {
    const send = jest.fn<BaptismSend>().mockRejectedValueOnce(new Error('You need an internet connection to send this update.')).mockResolvedValue();
    await show({ send });
    await pickTyped();
    await type('Your name', 'Pat');
    await type('Baptism Amount', '2');
    await fireEvent.press(sendButton());
    expect(await screen.findByText('You need an internet connection to send this update.')).toBeTruthy();
    expect(disabled()).toBe(false);
  });

  describe('accessibility', () => {
    it('announces a field error as an alert', async () => {
      await show();
      await type('Baptism Amount', '0');
      expect(screen.getByText(/Enter a whole number/i).props.accessibilityRole).toBe('alert');
    });

    it('labels the button Sending… while the update is on its way', async () => {
      let finish!: () => void;
      const send = jest.fn<BaptismSend>(() => new Promise<void>((r) => (finish = r)));
      await show({ send });
      await pickTyped();
      await type('Your name', 'Pat');
      await type('Baptism Amount', '2');
      await act(async () => {
        fireEvent.press(sendButton());
      });
      const busy = screen.getByRole('button', { name: 'Sending…' });
      expect(busy.props.accessibilityState.disabled).toBe(true);
      await act(async () => finish());
      expect(await screen.findByText('Thank you! Your update has been received.')).toBeTruthy();
    });

    it('announces the Sent step', async () => {
      const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
      await show();
      await pickTyped();
      await type('Your name', 'Pat');
      await type('Baptism Amount', '2');
      await fireEvent.press(sendButton());
      await screen.findByText('Thank you! Your update has been received.');
      expect(announce).toHaveBeenCalledWith('Thank you! Your update has been received.');
      announce.mockRestore();
    });
  });

  it('typed text in the form grows with the text size', async () => {
    await show({ fontScale: 2 });
    expect(StyleSheet.flatten(screen.getByLabelText('Your name').props.style).fontSize).toBe(32);
  });

  describe('after a successful send', () => {
    const sendTyped = async (p: P = {}) => {
      await show(p);
      await pickTyped();
      await type('Your name', 'Pat');
      await type('Baptism Amount', '2');
      await fireEvent.press(sendButton());
    };

    it('shows the thank-you step with the address as text, and no form', async () => {
      await sendTyped();
      expect(await screen.findByText('Thank you! Your update has been received.')).toBeTruthy();
      expect(screen.getByText('If you have photos or videos of recent baptisms, we would love to see them.')).toBeTruthy();
      expect(screen.getByText(/webmaster@mobaptist\.org/)).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Send update' })).toBeNull();
    });

    it('opens the email app with the church, city and name in the message', async () => {
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
      await sendTyped();
      await fireEvent.press(await screen.findByRole('button', { name: 'Email photos & videos' }));
      const url = String(open.mock.calls[0][0]);
      expect(url.startsWith('mailto:webmaster@mobaptist.org?subject=Church%20Baptism%20Update&body=')).toBe(true);
      const body = decodeURIComponent(url.split('&body=')[1]);
      expect(body).toContain('baptisms at New Hope in St. Louis.');
      expect(body).toContain('Submitted by: Pat');
      open.mockRestore();
    });

    it('Done calls onDone', async () => {
      const onDone = jest.fn();
      await sendTyped({ onDone });
      await fireEvent.press(await screen.findByRole('button', { name: 'Done' }));
      expect(onDone).toHaveBeenCalled();
    });
  });
});
