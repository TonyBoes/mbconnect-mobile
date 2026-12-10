import makeQr from 'qrcode-generator';
import React, { useState } from 'react';
import { View } from 'react-native';

import { qrColors, sizes } from '../theme';

/** Modules of white around the code, as the QR standard asks, so scanners find its edges in dark mode too. */
const QUIET_ZONE = 4;

// Names may hold accents: the library's default keeps one byte per character. Its own UTF-8 helper exists only in the CommonJS build, which Metro does not use.
Object.assign(makeQr, { stringToBytes: (t: string) => Array.from(new TextEncoder().encode(t)) });

let last: { text: string; matrix: boolean[][] } | null = null;

/** The QR matrix for `text` at error correction M (the prize desk's contract), smallest version, UTF-8 bytes. The last one is kept, so a re-render does not build it again. */
export function qrMatrix(text: string): boolean[][] {
  if (last?.text === text) return last.matrix;
  const qr = makeQr(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const matrix = Array.from({ length: n }, (_r, r) => Array.from({ length: n }, (_c, c) => qr.isDark(r, c)));
  last = { text, matrix };
  return matrix;
}

/** The drawn square: as wide as the content allows, at most 400 points, 280 until the width is known. */
export function qrSize(contentWidth: number | null): number {
  if (!contentWidth) return sizes.qr;
  return Math.min(sizes.qrMax, Math.floor(contentWidth));
}

/**
 * A QR code drawn with Views: black squares on a white backing that stays white in dark mode (scanners need the
 * contrast). Each module is a whole number of points, so the edges stay crisp.
 */
export function QrCode({ payload, label = 'Completion code' }: { payload: string; label?: string }) {
  const matrix = qrMatrix(payload);
  const [width, setWidth] = useState<number | null>(null);
  const size = qrSize(width);
  const cell = Math.floor(size / (matrix.length + 2 * QUIET_ZONE));
  return (
    <View testID="qr-box" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ alignSelf: 'stretch', alignItems: 'center' }}>
      <View
        accessible accessibilityRole="image" accessibilityLabel={label}
        style={{ width: size, height: size, backgroundColor: qrColors.light, alignItems: 'center', justifyContent: 'center' }}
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
    </View>
  );
}
