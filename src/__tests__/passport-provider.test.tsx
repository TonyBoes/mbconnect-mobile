import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { PassportProvider } from '../data/PassportProvider';
import type { PassportSource } from '../data/passportController';
import { createPassportStore } from '../data/passportStore';

const kv = { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} };
const mount = (active: boolean) => {
  const log = { open: 0, closed: 0 };
  const source: PassportSource = {
    fetchBooths: async () => [], watchBooths: () => () => {}, ensureSignedIn: async () => 'u1', write: async () => {},
    watchHunts: () => { log.open++; return () => void log.closed++; },
  };
  const ui = (a: boolean) => <PassportProvider active={a} source={source} store={createPassportStore(kv)}><></></PassportProvider>;
  return { log, ui };
};
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('PassportProvider', () => {
  it('listens for hunts while active, and lets go when it stops being active or unmounts', async () => {
    const { log, ui } = mount(true);
    const view = await render(ui(true));
    await settle();
    expect(log).toEqual({ open: 1, closed: 0 });
    await view.rerender(ui(false));
    expect(log.closed).toBe(1);
    await view.unmount();
    expect(log.open).toBe(1);
  });

  it('does not listen at all when not active (year-round mode)', async () => {
    const { log, ui } = mount(false);
    await render(ui(false));
    await settle();
    expect(log.open).toBe(0);
  });
});
