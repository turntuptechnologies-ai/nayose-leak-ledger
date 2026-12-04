import { describe, expect, it } from 'vitest';
import { buildSiteData, type LedgerIncident, type LedgerVocab } from './ledger.ts';

// leak-ledger の形をまねた架空の事案（原文の引用やスナップショットなど、公開しない欄も入れておく）
const ledgerIncident = {
  incident_id: 'JP-2026-0101-example',
  github_issue: 3,
  organization: { name: 'サンプル株式会社' },
  service_name: 'サンプルサービス',
  aliases: ['さんぷる'],
  disclosures: [
    {
      sequence: 1,
      title: '第1報',
      published_at: '2026-01-01',
      url: 'https://example.com/1',
      status: 'suspected',
      data_items: [{ code: 'email', source_text: 'メールアドレス' }],
      snapshot: { path: 'archive/JP-2026-0101-example/1.txt', sha256: '0'.repeat(64), fetched_at: '2026-01-02T00:00:00Z' },
      review: { extracted_by: 'claude', status: 'human_reviewed' },
    },
    {
      sequence: 2,
      title: '第2報',
      published_at: '2026-02-01',
      url: 'https://example.com/2',
      status: 'confirmed',
      eligibility: { includes_former_members: true, check_url: 'https://example.com/check', source_text: '退会者を含む' },
      counts: [{ value: 1000, unit: 'person', qualifier: 'approximate', source_text: '約1,000名' }],
      snapshot: { path: 'archive/JP-2026-0101-example/2.txt', sha256: '1'.repeat(64), fetched_at: '2026-02-02T00:00:00Z' },
      review: { extracted_by: 'claude', status: 'machine_checked' },
    },
  ],
  latest_status: 'confirmed',
  latest_counts: [{ value: 1000, unit: 'person', qualifier: 'approximate', source_text: '約1,000名' }],
  latest_data_items: [{ code: 'email', status: 'suspected', source_text: 'メールアドレス' }],
} as unknown as LedgerIncident;

const vocab: LedgerVocab = {
  items: [{ code: 'email', label: 'メールアドレス', category: 'basic', risk: 'normal' }],
};

describe('buildSiteData', () => {
  const site = buildSiteData([ledgerIncident], vocab, '2026-12-01T00:00:00Z');
  const inc = site.incidents[0];

  it('画面に要る欄だけに変換する', () => {
    expect(inc).toEqual({
      id: 'JP-2026-0101-example',
      service_name: 'サンプルサービス',
      organization: 'サンプル株式会社',
      aliases: ['さんぷる'],
      status: 'confirmed',
      counts: [{ value: 1000, unit: 'person', qualifier: 'approximate' }],
      data_items: [{ code: 'email', status: 'suspected' }],
      first_published_at: '2026-01-01',
      last_published_at: '2026-02-01',
      disclosures: [
        { sequence: 1, title: '第1報', published_at: '2026-01-01', url: 'https://example.com/1', status: 'suspected' },
        { sequence: 2, title: '第2報', published_at: '2026-02-01', url: 'https://example.com/2', status: 'confirmed' },
      ],
      reviewed: false,
      eligibility: { includes_former_members: true, check_url: 'https://example.com/check' },
    });
    expect(site.source).toBe('leak-ledger');
  });

  it('原文の引用・スナップショット・Issue 番号は出力に含めない', () => {
    const json = JSON.stringify(site);
    expect(json).not.toContain('source_text');
    expect(json).not.toContain('約1,000名');
    expect(json).not.toContain('archive/');
    expect(json).not.toContain('github_issue');
  });

  it('原因は分類と委託先だけを出す（委託先は最初に書かれた報、分類は最新の報）', () => {
    const src = structuredClone(ledgerIncident);
    src.disclosures[0].cause = { category: 'supply_chain', supplier: '架空配信サービス', source_text: '架空配信サービスへの不正アクセス' };
    src.disclosures[1].cause = { category: 'supply_chain', source_text: '委託先への不正アクセス' };
    const out = buildSiteData([src], vocab, '2026-12-01T00:00:00Z');
    expect(out.incidents[0].cause).toEqual({ category: 'supply_chain', supplier: '架空配信サービス' });
    expect(JSON.stringify(out)).not.toContain('不正アクセス');
  });

  it('原因の書かれていない事案には cause を出さない', () => {
    expect(inc.cause).toBeUndefined();
  });

  it('語彙にない項目コードがあれば止める', () => {
    const bad = structuredClone(ledgerIncident);
    bad.latest_data_items = [{ code: 'unknown_code' }];
    expect(() => buildSiteData([bad], vocab, '2026-12-01T00:00:00Z')).toThrow(/unknown_code/u);
  });
});
