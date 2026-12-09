import { describe, expect, it } from '@jest/globals';

import { sha256Hex } from '../domain/sha256';

describe('sha256Hex (known vectors)', () => {
  it('hashes "abc"', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('hashes the empty string', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });
  it('hashes a 56-character string spanning the padding boundary', () => {
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe(
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });
  it('hashes a long multi-block string', () => {
    expect(sha256Hex('a'.repeat(1000))).toBe('41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3');
  });
});

describe('sha256Hex (digests taken with node crypto, covering the padding boundaries)', () => {
  const cases: [string, string][] = [
    ['297T-VC8K-W3MV-MPBQ', '87468155ff47a0106eadcabd5f5fecf5775847e69aa0377799f7f087d3fd1963'],
    ['日本語😀emoji', '904ea72430ff08456a14941fe7918edbcf66591f8c20df5fe8fa3c192586c292'],
    ['x'.repeat(55), 'd5e285683cd4efc02d021a5c62014694958901005d6f71e89e0989fac77e4072'],
    ['x'.repeat(56), '04c26261370ee7541549d16dee320c723e3fd14671e66a099afe0a377c16888e'],
    ['x'.repeat(63), '75220b47218278e656f2013bb8f0c455a25eaf01e86c64924e9d48d89776d6f2'],
    ['x'.repeat(64), '7ce100971f64e7001e8fe5a51973ecdfe1ced42befe7ee8d5fd6219506b5393c'],
    ['x'.repeat(65), '9537c5fdf120482f7d58d25e9ed583f52c02b4e304ea814db1633ad565aed7e9'],
    ['x'.repeat(200), 'aa20c23e3201834050679e1d88941b9a6fed0557c9a705cb2c315e2e63fd486d'],
  ];
  for (const [input, hash] of cases) {
    it(`length ${input.length}`, () => expect(sha256Hex(input)).toBe(hash));
  }
});

describe('sha256Hex (seed code hashes from scripts/passport-seed/generate.mjs --seed mbc-passport-test)', () => {
  const vectors: [string, string][] = [
    ['FB74-CT6R-WCM6-NAQH', '8820fb6c2904d26a40546c41b6bed6ce44886190596781882883228bbff38047'],
    ['PRYU-DAZU-BUDZ-QDQA', '5c4c9506d28a4e2ff4eb5f9bdb88d1f4dbb66533027a78d8a8a18ee24fa655fa'],
    ['3VLN-MZPH-86AC-WBZS', 'adb9de7bb90c0978136adc462c494949606f9515f34c8fe5c744f870792734bf'],
  ];
  for (const [code, hash] of vectors) {
    it(code, () => expect(sha256Hex(code)).toBe(hash));
  }
});
