import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { light, ThemeProvider } from '../theme';
import { Dialog } from '../ui';

describe('Dialog', () => {
  it('shows two actions with the same label, each pressing its own handler, without a duplicate-key warning', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const first = jest.fn();
    const second = jest.fn();
    await render(
      <ThemeProvider colors={light}>
        <Dialog visible title="Different hunt" message="Pick one" actions={[{ label: 'Go to Hunt', onPress: first }, { label: 'Go to Hunt', onPress: second }]} />
      </ThemeProvider>,
    );
    const buttons = screen.getAllByText('Go to Hunt');
    expect(buttons).toHaveLength(2);
    fireEvent.press(buttons[1]);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(error.mock.calls.map((c) => String(c[0])).filter((m) => m.includes('same key'))).toEqual([]);
    error.mockRestore();
  });
});
