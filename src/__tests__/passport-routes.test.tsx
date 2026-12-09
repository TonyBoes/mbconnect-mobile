import { describe, expect, it } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PassportHubScreen from '../app/passport/index';
import PassportHuntScreen from '../app/passport/hunt/[huntId]/index';
import { PassportProvider } from '../data/PassportProvider';
import type { PassportSource } from '../data/passportController';
import { createPassportStore } from '../data/passportStore';
import { applyHunts, emptyState, PASSPORT_STORAGE_KEY, type Hunt } from '../domain/passport';
import { ThemeProvider } from '../theme';

const hunt = (id: string): Hunt => ({
  id, name: `Hunt ${id}`, description: `About ${id}.`, instructions: '', prizeDescription: '', redemptionLocation: '',
  active: true, sharingMode: 'internal', disclaimerInternal: '', disclaimerBooths: '',
});
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

const open = async (hunts: Hunt[], url: string) => {
  const map = new Map([[PASSPORT_STORAGE_KEY, JSON.stringify(applyHunts(emptyState(), hunts, false))]]);
  const kv = { getItem: async (k: string) => map.get(k) ?? null, setItem: async (k: string, v: string) => void map.set(k, v), removeItem: async (k: string) => void map.delete(k) };
  const source: PassportSource = { fetchBooths: async () => [], watchHunts: () => () => {}, watchBooths: () => () => {}, ensureSignedIn: async () => 'u1', write: async () => {} };
  const Wrap = ({ children }: { children: React.ReactNode }) => (
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <PassportProvider source={source} store={createPassportStore(kv)}>{children}</PassportProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
  const Hub = () => <Wrap><PassportHubScreen /></Wrap>;
  const Hunt = () => <Wrap><PassportHuntScreen /></Wrap>;
  await renderRouter({ index: () => <></>, 'passport/index': Hub, 'passport/hunt/[huntId]/index': Hunt }, { initialUrl: url });
};

describe('passport routes', () => {
  it('opens the only listed hunt directly, replacing the hub', async () => {
    await open([hunt('h1')], '/passport');
    expect(await screen.findByText('About h1.')).toBeTruthy();
    expect(screen.getByText('Sign Up for This Hunt')).toBeTruthy();
    expect(screen).toHavePathname('/passport/hunt/h1');
  });

  it('lists several hunts in the hub, and a tap opens that hunt', async () => {
    await open([hunt('h1'), hunt('h2')], '/passport');
    expect(await screen.findByText('Join a hunt, win prizes')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /Hunt h2/ }));
    expect(await screen.findByText('About h2.')).toBeTruthy();
    expect(screen).toHavePathname('/passport/hunt/h2');
  });

  it('says the hub is coming soon when no hunt is listed', async () => {
    await open([], '/passport');
    expect(await screen.findByText('Scavenger Hunt Coming Soon')).toBeTruthy();
  });
});
