import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';

import { radii, sizes, spacing } from '../theme';
import { Button, Text } from '../ui';

/** `starting` until the device and permission are known; `ready` shows the camera; the others explain why it cannot. */
type Status = 'starting' | 'ready' | 'denied' | 'unsupported';

/**
 * The camera half of the scan screen: asks for permission, shows the viewfinder and hands each decoded QR text to
 * `onScanned` (the page decides what to do with it, and ignores repeats). `fallback` (typing) shows when the camera can't.
 */
export function CameraScanner({ active, onScanned, onCancel, onManual, fallback }: { fallback: React.ReactNode; active: boolean; onScanned: (text: string) => void; onCancel: () => void; onManual: () => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    CameraView.isAvailableAsync().then((a) => live && setAvailable(a), () => live && setAvailable(false));
    return () => { live = false; };
  }, []);

  const undecided = !!permission && !permission.granted && permission.canAskAgain;
  useEffect(() => {
    if (available && undecided) void requestPermission();
  }, [available, undecided, requestPermission]);

  const status: Status = available === false ? 'unsupported'
    : available === null || !permission || undecided ? 'starting'
    : permission.granted ? 'ready' : 'denied';

  if (status === 'starting') return <Text c="textSecondary">Starting camera…</Text>;
  if (status === 'unsupported') return <><Text c="textSecondary">{"This device can't scan codes."}</Text>{fallback}</>;
  if (status === 'denied') {
    return (
      <>
        <Text c="textSecondary">Camera access is needed to scan booth codes.</Text>
        <Button label="Open Settings" filled onPress={() => void Linking.openSettings()} />
        {fallback}
      </>
    );
  }
  return (
    <>
      <View style={{ height: sizes.camera, borderRadius: radii.m, overflow: 'hidden' }}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={active ? ({ data }) => onScanned(data) : undefined}
        />
      </View>
      <Text c="textSecondary" align="center">{"Point your camera at the booth worker's badge"}</Text>
      <View style={{ gap: spacing.s }}>
        <Button label="Cancel" onPress={onCancel} />
        <Button label="Enter code manually" onPress={onManual} />
      </View>
    </>
  );
}
