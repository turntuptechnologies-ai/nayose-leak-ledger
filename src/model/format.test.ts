import { describe, expect, it } from 'vitest';
import { causeTags, formatCount, formatDate, formatJaNumber } from './format.ts';
import type { SiteIncident } from './types.ts';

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

describe('causeTags', () => {
  const inc = (id: string, organization: string, cause?: SiteIncident['cause']): SiteIncident => ({
    id,
    service_name: id,
    organization,
    aliases: [],
    status: 'confirmed',
    counts: [],
    data_items: [],
    first_published_at: '2026-01-01',
    last_published_at: '2026-01-01',
    disclosures: [],
    reviewed: false,
    ...(cause ? { cause } : {}),
  });

  it('委託先があれば「◯◯ 経由」、同じ会社の別事案には原因を出し、1社1事案で委託先がなければ出さない', () => {
    const tags = causeTags([
      inc('a', '架空商事', { category: 'supply_chain', supplier: '架空配信' }),
      inc('b', '架空商事', { category: 'unauthorized_access' }),
      inc('c', '架空商事'),
      inc('d', '架空電機', { category: 'credential_abuse' }),
    ]);
    expect(tags).toEqual({ a: '架空配信 経由', b: '不正アクセス' });
  });
});
