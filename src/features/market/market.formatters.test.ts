import { describe, expect, it } from 'vitest';
import { formatFullVolume, formatVolume } from './market.formatters';

describe('volume formatting', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1_000, '1K'],
    [583_277_890.1996, '583.28M'],
    [6_729_834_661.083656, '6.73B'],
  ])('formats %s compactly as %s', (value, expected) => {
    expect(formatVolume(value)).toBe(expected);
  });

  it('keeps the available precision in the full value', () => {
    expect(formatFullVolume(6_729_834_661.083656)).toBe('6,729,834,661.083656');
    expect(formatFullVolume(0)).toBe('0');
  });
});
