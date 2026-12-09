import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { ScanPage } from '../passport/ScanPage';
import { light, ThemeProvider } from '../theme';

type Perm = { granted: boolean; canAskAgain: boolean; status: string };
const mockCam = {
  perm: { granted: true, canAskAgain: true, status: 'granted' } as Perm | null,
  request: jest.fn<() => Promise<Perm>>(),
  available: true,
  onScanned: undefined as undefined | ((e: { data: string }) => void),
  settings: undefined as unknown,
};
jest.mock('expo-camera', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const CameraView = (props: { onBarcodeScanned?: (e: { data: string }) => void; barcodeScannerSettings?: unknown }) => {
    mockCam.onScanned = props.onBarcodeScanned;
    mockCam.settings = props.barcodeScannerSettings;
    return <View testID="camera" />;
  };
  CameraView.isAvailableAsync = () => Promise.resolve(mockCam.available);
  return { CameraView, useCameraPermissions: () => [mockCam.perm, mockCam.request] };
});

const setup = async (onSubmit = jest.fn<(t: string) => Promise<never>>()) => {
  const props = { huntId: 'h1', onSubmit: onSubmit as never, onBackToHunt: jest.fn(), onBackToHunts: jest.fn(), onComplete: jest.fn(), onOpenHunt: jest.fn() };
  await render(<ThemeProvider colors={light}><ScanPage {...props} camera /></ThemeProvider>);
  return props;
};

beforeEach(() => {
  mockCam.perm = { granted: true, canAskAgain: true, status: 'granted' };
  mockCam.available = true;
  mockCam.request = jest.fn<() => Promise<Perm>>().mockResolvedValue({ granted: true, canAskAgain: true, status: 'granted' });
});

describe('scan with the camera', () => {
  it('opens on the camera with the hint, Cancel and manual entry, scanning QR only', async () => {
    await setup();
    expect(await screen.findByTestId('camera')).toBeTruthy();
    expect(screen.getByText("Point your camera at the booth worker's badge")).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    expect(mockCam.settings).toEqual({ barcodeTypes: ['qr'] });
    expect(screen.queryByLabelText('Booth code')).toBeNull();
  });

  it('Cancel goes back to the hunt', async () => {
    const p = await setup();
    await fireEvent.press(await screen.findByRole('button', { name: 'Cancel' }));
    expect(p.onBackToHunt).toHaveBeenCalled();
  });

  it('switches to typing and back to the camera', async () => {
    await setup();
    await fireEvent.press(await screen.findByRole('button', { name: 'Enter code manually' }));
    expect(screen.getByLabelText('Booth code')).toBeTruthy();
    expect(screen.queryByTestId('camera')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Use camera instead' }));
    expect(await screen.findByTestId('camera')).toBeTruthy();
  });

  it('sends a scanned payload through the same matching as typing', async () => {
    const onSubmit = jest.fn<(t: string) => Promise<never>>().mockResolvedValue({ kind: 'not-a-booth' } as never);
    await setup(onSubmit);
    await screen.findByTestId('camera');
    await act(async () => mockCam.onScanned?.({ data: 'MBCB1:ABCD-2345-EFGH-6789' }));
    expect(onSubmit).toHaveBeenCalledWith('MBCB1:ABCD-2345-EFGH-6789');
  });

  it('ignores further scans while a result is being shown', async () => {
    const onSubmit = jest.fn<(t: string) => Promise<never>>().mockResolvedValue({ kind: 'not-a-booth' } as never);
    await setup(onSubmit);
    await screen.findByTestId('camera');
    await act(async () => { mockCam.onScanned?.({ data: 'MBCB1:A' }); });
    await act(async () => { mockCam.onScanned?.({ data: 'MBCB1:B' }); });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('asks for permission when it has not been decided, and starts when granted', async () => {
    mockCam.perm = { granted: false, canAskAgain: true, status: 'undetermined' };
    await setup();
    expect(screen.getByText('Starting camera…')).toBeTruthy();
    await waitFor(() => expect(mockCam.request).toHaveBeenCalled());
  });

  it('explains a denied permission, offers Settings and typing', async () => {
    mockCam.perm = { granted: false, canAskAgain: false, status: 'denied' };
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await setup();
    expect(await screen.findByText('Camera access is needed to scan booth codes.')).toBeTruthy();
    expect(screen.queryByTestId('camera')).toBeNull();
    expect(screen.getByLabelText('Booth code')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Open Settings' }));
    expect(open).toHaveBeenCalled();
  });

  it('says so when the device cannot scan, and still allows typing', async () => {
    mockCam.available = false;
    await setup();
    expect(await screen.findByText("This device can't scan codes.")).toBeTruthy();
    expect(screen.queryByTestId('camera')).toBeNull();
    expect(screen.getByLabelText('Booth code')).toBeTruthy();
  });
});
