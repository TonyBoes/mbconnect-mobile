import { describe, expect, it } from '@jest/globals';
// @types/node is not a project dependency, so declare the little we use.
declare const require: (id: string) => any;
declare const __dirname: string;
const fs = require('node:fs');
const path = require('node:path');
type Entry = { name: string; isDirectory(): boolean };

const root = path.join(__dirname, '..');

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e: Entry) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'theme' || e.name === '__tests__' ? [] : sources(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

const rawColour = /#[0-9a-fA-F]{3,8}\b|\brgba?\(/;
const rawSize = /\b(fontSize|lineHeight|margin\w*|padding\w*|borderRadius\w*|\w*Radius)\s*:\s*-?[1-9]/;

function violations(re: RegExp): string[] {
  return sources(root).flatMap((f) =>
    fs.readFileSync(f, 'utf8').split('\n').flatMap((line: string, i: number) => (re.test(line) ? [`${path.relative(root, f)}:${i + 1}: ${line.trim()}`] : [])),
  );
}

describe('theme rules', () => {
  it('finds source files to check', () => {
    expect(sources(root).length).toBeGreaterThan(5);
  });
  it('no raw hex or rgb colour outside src/theme', () => {
    expect(violations(rawColour)).toEqual([]);
  });
  it('no numeric font size, margin, padding or radius outside src/theme', () => {
    expect(violations(rawSize)).toEqual([]);
  });
  it('the check itself catches offenders', () => {
    expect(rawColour.test("color: '#fff'")).toBe(true);
    expect(rawSize.test('padding: 13,')).toBe(true);
    expect(rawSize.test('paddingHorizontal: spacing.m,')).toBe(false);
  });
});
