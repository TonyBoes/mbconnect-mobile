import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Banner, Text } from '../ui';
import { spacing, useTheme } from '../theme';
import { openPdf, type PdfSource } from './openPdf';

const NOTICE_MS = 5000;

/** Open a PDF with a busy state and an error that clears itself. Render `status` where the user will see it. */
export function usePdfOpener() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const opening = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const open = useCallback(async (source: PdfSource) => {
    if (opening.current) return; // one open at a time
    opening.current = true;
    clearTimeout(timer.current);
    setError(null);
    setBusy(true);
    const result = await openPdf(source);
    opening.current = false;
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      timer.current = setTimeout(() => setError(null), NOTICE_MS);
    }
  }, []);

  const status = <PdfStatus busy={busy} error={error} />;
  return { open, busy, error, status };
}

function PdfStatus({ busy, error }: { busy: boolean; error: string | null }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: spacing.s }}>
      {busy ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.m }}>
          <ActivityIndicator color={colors.primary} />
          <Text c="textSecondary">Opening the document…</Text>
        </View>
      ) : null}
      {error ? <Banner tone="danger" icon="alert-circle" text={error} /> : null}
    </View>
  );
}
