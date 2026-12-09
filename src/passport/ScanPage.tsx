import React, { useCallback, useRef, useState } from 'react';

import { BOOTH_QR_PREFIX, normalizeManualCode, type ScanResult } from '../domain/passport';
import { CameraScanner } from './CameraScanner';
import { Button, Dialog, Text, TextField } from '../ui';
import { SCAN_ERROR, scanDialog, type ScanAction, type ScanDialogContent } from './scanDialog';

export interface ScanPageProps {
  huntId: string;
  /** Matches scanned or typed text (`MBCB1:` + code) against this hunt and records the visit. May throw. */
  onSubmit: (text: string) => Promise<ScanResult>;
  onBackToHunt: () => void;
  onBackToHunts: () => void;
  /** The scan that was just recorded completed the hunt. */
  onComplete: () => void;
  onOpenHunt: (huntId: string) => void;
  /** Open on the camera (native); off means typing only (web, as mbc-app). */
  camera?: boolean;
}

/**
 * The scan screen. `resolve` is the one place scanned text becomes a result dialog: typing calls it now, and the
 * camera calls it with the scanned text. While a result dialog is open (or a scan is being matched) further
 * scans are ignored.
 */
export function ScanPage({ onSubmit, onBackToHunt, onBackToHunts, onComplete, onOpenHunt, camera = false }: ScanPageProps) {
  const [useCamera, setUseCamera] = useState(camera);
  const [code, setCode] = useState('');
  const [dialog, setDialog] = useState<ScanDialogContent | null>(null);
  const busy = useRef(false);

  const resolve = useCallback(async (text: string) => {
    if (busy.current) return;
    busy.current = true;
    try {
      setDialog(scanDialog(await onSubmit(text)));
    } catch (err) {
      console.error('[passport] failed to resolve scan', err);
      setDialog(SCAN_ERROR);
    }
  }, [onSubmit]);

  const submitTyped = () => {
    const raw = code.trim();
    if (!raw) return;
    setCode('');
    void resolve(`${BOOTH_QR_PREFIX}${normalizeManualCode(raw)}`);
  };

  const act = (a: ScanAction) => {
    setDialog(null);
    busy.current = false;
    switch (a.do) {
      case 'again': return;
      case 'back-to-hunt': return onBackToHunt();
      case 'back-to-hunts': return onBackToHunts();
      case 'complete': return onComplete();
      case 'open-hunt': return onOpenHunt(a.huntId);
    }
  };

  const typing = (
    <>
      <Text c="textSecondary">{"Type the code from the booth worker's badge."}</Text>
      <TextField label="Booth code" value={code} onChange={setCode} onSubmit={submitTyped} placeholder="e.g. ABCD-2345-EFGH-6789" capitalize="characters" />
      <Button label="Submit" filled onPress={submitTyped} />
    </>
  );

  return (
    <>
      {useCamera ? (
        <CameraScanner active={!dialog} onScanned={(t) => void resolve(t)} onCancel={onBackToHunt} onManual={() => setUseCamera(false)} fallback={typing} />
      ) : (
        <>
          {typing}
          {camera ? <Button label="Use camera instead" onPress={() => setUseCamera(true)} /> : null}
        </>
      )}
      <Dialog
        visible={!!dialog}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        actions={(dialog?.actions ?? []).map((a, i) => ({ label: a.label, filled: i === 0, onPress: () => act(a) }))}
      />
    </>
  );
}
