import { describe, expect, it } from 'vitest';
import { exactNumber } from '@/lib/exact-number';

const LARGEST_SAFE = 9_007_199_254_740_991n;

describe('exactNumber', () => {
  it('converts anything a number holds exactly', () => {
    expect(exactNumber(0n)).toBe(0);
    expect(exactNumber(-1_250n)).toBe(-1250);
    expect(exactNumber(LARGEST_SAFE)).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('refuses a value that would be rounded', () => {
    expect(() => exactNumber(LARGEST_SAFE + 1n)).toThrow(RangeError);
    expect(() => exactNumber(-LARGEST_SAFE - 1n)).toThrow(RangeError);
  });
});
