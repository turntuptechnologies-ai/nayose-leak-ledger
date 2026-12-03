import { describe, expect, it } from 'vitest';
import { formatCount, formatDate, formatJaNumber } from './format.ts';

describe('format', () => {
  it.each([
    [6_600_000, '660万'],
    [10_788_963, '1,078万8,963'],
    [77_000_000, '7,700万'],
    [120_000_000, '1億2,000万'],
    [500, '500'],
    [0, '0'],
  ])('%d → %s', (n, s) => expect(formatJaNumber(n)).toBe(s));

  it('件数に「約」「最大」と単位を付ける', () => {
    expect(formatCount({ value: 6_600_000, unit: 'account', qualifier: 'approximate' })).toBe('約660万アカウント');
    expect(formatCount({ value: 320_000, unit: 'card', qualifier: 'upper_bound' })).toBe('最大32万件(カード)');
  });

  it('日付', () => expect(formatDate('2026-09-05')).toBe('2026年9月5日'));
});
