import makeQr from 'qrcode-generator';
import React from 'react';
import { View } from 'react-native';

import { qrColors, sizes } from '../theme';

/** Modules of white around the code, as the QR standard asks, so scanners find its edges in dark mode too. */
const QUIET_ZONE = 4;

/** The QR matrix for `text` at error correction M (the prize desk's contract), smallest version, UTF-8 bytes. */
export function qrMatrix(text: string): boolean[][] {
  // Names may hold accents: the library's default keeps one byte per character. Its own UTF-8 helper exists only in the CommonJS build, which Metro does not use.
  Object.assign(makeQr, { stringToBytes: (t: string) => Array.from(new TextEncoder().encode(t)) });
  const qr = makeQr(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_r, r) => Array.from({ length: n }, (_c, c) => qr.isDark(r, c)));
}

/**
 * A QR code drawn with Views: black squares on a white backing that stays white in dark mode (scanners need the
 * contrast). Each module is a whole number of points, so the edges stay crisp.
 */
export function QrCode({ payload, label = 'Completion code' }: { payload: string; label?: string }) {
  const matrix = qrMatrix(payload);
  const cell = Math.floor(sizes.qr / (matrix.length + 2 * QUIET_ZONE));
  return (
    <View
      accessible accessibilityRole="image" accessibilityLabel={label}
      style={{ width: sizes.qr, height: sizes.qr, backgroundColor: qrColors.light, alignItems: 'center', justifyContent: 'center' }}
    >
      <View>
        {matrix.map((row, r) => (
          <View key={r} testID="qr-row" style={{ flexDirection: 'row' }}>
            {row.map((dark, c) => (
              <View key={c} testID={dark ? 'qr-dark' : 'qr-light'} style={{ width: cell, height: cell, backgroundColor: dark ? qrColors.dark : qrColors.light }} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
