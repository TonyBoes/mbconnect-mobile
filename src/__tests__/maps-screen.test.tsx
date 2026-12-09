import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';
import { Linking, Platform } from 'react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import MapsScreen from '../app/maps';
import { meetingLocation } from '../maps/navigation';
import { CANT_OPEN } from '../documents/openPdf';
import { fake } from '../test-support/fakeFileSystem';

jest.mock('expo-file-system', () => (jest.requireActual('../test-support/fakeFileSystem') as typeof import('../test-support/fakeFileSystem')).fakeFileSystem);
// Two made-up module ids stand for the bundled map files; every other asset (fonts) is left alone.
jest.mock('../documents/bundledPdfs', () => ({
  bundledPdf: {
    upperMap: { bundled: 9001, name: '2026 Upper Level Map.pdf' },
    lowerMap: { bundled: 9002, name: '2026 Lower Level Map.pdf' },
  },
}));
jest.mock('expo-asset', () => {
  const actual = jest.requireActual('expo-asset') as { Asset: { fromModule: (m: unknown) => unknown } };
  const { fake: fs } = jest.requireActual('../test-support/fakeFileSystem') as typeof import('../test-support/fakeFileSystem');
  const fromModule = actual.Asset.fromModule.bind(actual.Asset);
  actual.Asset.fromModule = (m: unknown) => {
    if (m !== 9001 && m !== 9002) return fromModule(m);
    const asset = { uri: `http://metro/${String(m)}`, localUri: null as string | null, downloadAsync: async () => {
      asset.localUri = `file:///assets/${String(m)}`;
      fs.files.set(asset.localUri, 'pdf-bytes');
      return asset;
    } };
    return asset;
  };
  return actual;
});

const open = () => renderRouter({ maps: MapsScreen, index: () => <></> }, { initialUrl: '/maps' });

beforeEach(() => {
  fake.reset();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('Maps screen', () => {
  it('shows Facility Layout with Upper and Lower Level Map buttons', async () => {
    await open();
    expect(await screen.findByText('Facility Layout')).toBeTruthy();
    expect(screen.getByText('Upper Level Map')).toBeTruthy();
    expect(screen.getByText('Lower Level Map')).toBeTruthy();
  });

  it('opens the bundled upper map, then the lower map, as PDFs', async () => {
    await open();
    await fireEvent.press(await screen.findByText('Upper Level Map'));
    await fireEvent.press(screen.getByText('Lower Level Map'));
    const names = fake.previewed.map((p) => p.uri.split('/').pop());
    expect(names).toEqual(['2026 Upper Level Map.pdf', '2026 Lower Level Map.pdf']);
  });

  it('shows the could-not-open message when no viewer is available', async () => {
    await open();
    fake.canPreview = false;
    await fireEvent.press(await screen.findByText('Upper Level Map'));
    expect(await screen.findByText(CANT_OPEN)).toBeTruthy();
  });

  it('shows Directions with the venue and a Navigate button that opens directions', async () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    try {
      await open();
      expect(await screen.findByText('Directions')).toBeTruthy();
      expect(screen.getByText('The 2026 Annual Meeting will take place at the St. Charles Convention Center in St. Charles, MO.')).toBeTruthy();
      await fireEvent.press(screen.getByText('Navigate to the Meeting'));
      expect(openURL).toHaveBeenCalledWith(meetingLocation.link);
    } finally {
      Platform.OS = original;
    }
  });
});
