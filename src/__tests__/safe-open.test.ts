import { describe, expect, it } from '@jest/globals';

// @types/node is not a project dependency, so declare the little we use.
declare const require: (id: string) => any;
const { readdirSync, readFileSync, statSync } = require('node:fs');
const { join, relative } = require('node:path');

const SRC = join(process.cwd(), 'src');
const HELPER = join(SRC, 'html', 'openUrl.ts');
const TESTS = join(SRC, '__tests__');

const files = (dir: string): string[] =>
  (readdirSync(dir) as string[]).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return p === TESTS ? [] : files(p);
    return /\.(ts|tsx)$/.test(f) ? [p] : [];
  });

describe('opening links', () => {
  it('only the safe-open helper calls Linking.openURL', () => {
    const offenders = files(SRC)
      .filter((p: string) => p !== HELPER)
      .filter((p: string) => readFileSync(p, 'utf8').includes('Linking.openURL'))
      .map((p: string) => relative(SRC, p));
    expect(offenders).toEqual([]);
  });
});
