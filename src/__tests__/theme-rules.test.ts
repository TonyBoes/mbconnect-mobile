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

// Sizes and fades that are design decisions too: dialog max sizes, window fractions, opacity levels.
const rawLayout = /\b(max|min)(Width|Height)\s*:\s*['"]?[1-9]|\bopacity\s*:.*\b0?\.\d|\*\s*0?\.\d/i;

// Fixed pixel widths and heights of any size (a player bar, a photo box, a camera view) are design decisions: they belong in `sizes`.
const rawDimension = /\b(width|height)\s*:\s*[1-9]/;

function violations(re: RegExp): string[] {
  return sources(root).flatMap((f) =>
    fs.readFileSync(f, 'utf8').split('\n').flatMap((line: string, i: number) => (re.test(line) ? [`${path.relative(root, f)}:${i + 1}: ${line.trim()}`] : [])),
  );
}

describe('theme rules', () => {
  it('every TextInput takes the shared inputText style (Roboto, scaled size)', () => {
    const bad = sources(root).flatMap((f) => {
      const lines = fs.readFileSync(f, 'utf8').split('\n');
      return lines.flatMap((line: string, i: number) =>
        line.includes('<TextInput') && !lines.slice(i, i + 20).some((l: string) => l.includes('inputText(')) ? [`${path.relative(root, f)}:${i + 1}`] : [],
      );
    });
    expect(bad).toEqual([]);
  });
  it('finds source files to check', () => {
    expect(sources(root).length).toBeGreaterThan(5);
  });
  it('no raw hex or rgb colour outside src/theme', () => {
    expect(violations(rawColour)).toEqual([]);
  });
  it('no numeric font size, margin, padding or radius outside src/theme', () => {
    expect(violations(rawSize)).toEqual([]);
  });
  it('no numeric dialog size, window fraction or opacity outside src/theme', () => {
    expect(violations(rawLayout)).toEqual([]);
  });
  it('no fixed pixel width or height outside src/theme', () => {
    expect(violations(rawDimension)).toEqual([]);
  });
  it('the check itself catches offenders', () => {
    expect(rawColour.test("color: '#fff'")).toBe(true);
    expect(rawDimension.test('style={{ height: 320 }}')).toBe(true);
    expect(rawDimension.test('{ width: 240, height: 140 }')).toBe(true);
    expect(rawDimension.test('{ position: "absolute", height: 80 }')).toBe(true);
    expect(rawDimension.test('height: sizes.camera')).toBe(false);
    expect(rawSize.test('padding: 13,')).toBe(true);
    expect(rawLayout.test("maxHeight: '92%',")).toBe(true);
    expect(rawLayout.test('maxWidth: 560,')).toBe(true);
    expect(rawLayout.test('opacity: disabled ? 0.5 : 1,')).toBe(true);
    expect(rawLayout.test('height: Math.round(height * 0.4)')).toBe(true);
    expect(rawLayout.test('minHeight: layout.listMinHeight')).toBe(false);
    expect(rawSize.test('paddingHorizontal: spacing.m,')).toBe(false);
  });
});
