import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { AlertsProvider } from '../data/AlertsProvider';
import { AppModeProvider } from '../data/AppModeProvider';
import { NewsProvider, useCategoryNews } from '../data/NewsProvider';
import { createContentCache, type KeyValueStore } from '../data/contentCache';

// Every live Firestore listener, wired through the real providers and bindToAppState: closed in the background,
// reopened on return. The sources are fakes that count what is open.

const store = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};

const open = new Map<string, number>();
const track = (name: string) => {
  open.set(name, (open.get(name) ?? 0) + 1);
  return () => void open.set(name, (open.get(name) ?? 0) - 1);
};
const openNow = () => Object.fromEntries([...open].filter(([, n]) => n > 0));

let appState: (s: string) => void = () => {};
jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
  const prev = appState;
  appState = (s) => (prev(s), h(s));
  return { remove: () => {} };
}) as never);

function Category() {
  useCategoryNews('missions');
  return null;
}

afterEach(() => {
  open.clear();
  appState = () => {};
});

describe('listeners and the app lifecycle', () => {
  it('flags, alerts, news recent, pinned, categories and an open category all close in the background and reopen on return', async () => {
    const cache = createContentCache(store());
    await render(
      <AppModeProvider cache={cache} source={{ subscribe: () => track('flags') }}>
        <AlertsProvider source={{ subscribe: () => track('alerts') }} seenStore={store()} cache={cache}>
          <NewsProvider
            cache={cache}
            source={{ listen: (q) => track(q.kind === 'category' ? 'category' : q.kind), listenCategories: () => track('categories') }}
          >
            <Category />
          </NewsProvider>
        </AlertsProvider>
      </AppModeProvider>,
    );
    const all = { flags: 1, alerts: 1, recent: 1, pinned: 1, categories: 1, category: 1 };
    await act(async () => {});
    expect(openNow()).toEqual(all);

    await act(async () => appState('background'));
    expect(openNow()).toEqual({});

    await act(async () => appState('active'));
    expect(openNow()).toEqual(all);
  });
});
