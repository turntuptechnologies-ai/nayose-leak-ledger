// leak-ledger の事案 JSON を、画面用の形（src/model/types.ts の SiteIncident）に変換する。
// 原文の引用（source_text）、スナップショットの場所、Issue 番号など公開に要らないものは落とす。
import type { CauseCategory, SiteData, SiteIncident, Status, VocabEntry } from '../../src/model/types.ts';

/** leak-ledger 側の形のうち、ここで読むところだけ */
export interface LedgerIncident {
  incident_id: string;
  organization: { name: string };
  service_name?: string;
  aliases?: string[];
  disclosures: {
    sequence: number | null;
    title: string;
    published_at: string;
    url: string;
    status: Status;
    cause?: { category: CauseCategory; supplier?: string; source_text: string };
    eligibility?: {
      registered_from?: string;
      registered_to?: string;
      includes_former_members?: boolean;
      member_types?: string[];
      check_url?: string;
      source_text: string;
    };
    review: { status: 'machine_checked' | 'human_reviewed' };
  }[];
  latest_status?: Status;
  latest_counts?: { value: number; unit: SiteIncident['counts'][number]['unit']; qualifier: SiteIncident['counts'][number]['qualifier']; scope?: string }[];
  latest_data_items?: { code: string; status?: Status }[];
}

export interface LedgerVocab {
  items: { code: string; label: string; category: string; risk: 'high' | 'normal'; parent?: string }[];
}

export function toSiteIncident(src: LedgerIncident): SiteIncident {
  const ds = src.disclosures;
  const last = ds[ds.length - 1];
  const status = src.latest_status ?? last.status;
  const withEligibility = [...ds].reverse().find((d) => d.eligibility);
  let eligibility: SiteIncident['eligibility'];
  if (withEligibility?.eligibility) {
    const { source_text, ...rest } = withEligibility.eligibility;
    void source_text;
    eligibility = rest;
  }
  const withCause = [...ds].reverse().find((d) => d.cause);
  const supplier = ds.find((d) => d.cause?.supplier)?.cause?.supplier;
  const cause: SiteIncident['cause'] = withCause?.cause
    ? supplier
      ? { category: withCause.cause.category, supplier }
      : { category: withCause.cause.category }
    : undefined;
  return {
    id: src.incident_id,
    service_name: src.service_name ?? src.organization.name,
    organization: src.organization.name,
    aliases: src.aliases ?? [],
    status,
    counts: (src.latest_counts ?? []).map(({ value, unit, qualifier, scope }) => (scope ? { value, unit, qualifier, scope } : { value, unit, qualifier })),
    data_items: (src.latest_data_items ?? []).map((d) => ({ code: d.code, status: d.status ?? status })),
    first_published_at: ds[0].published_at,
    last_published_at: last.published_at,
    disclosures: ds.map(({ sequence, title, published_at, url, status }) => ({ sequence, title, published_at, url, status })),
    reviewed: ds.every((d) => d.review.status === 'human_reviewed'),
    ...(eligibility ? { eligibility } : {}),
    ...(cause ? { cause } : {}),
  };
}

export function toVocab(src: LedgerVocab): Record<string, VocabEntry> {
  return Object.fromEntries(
    src.items.map(({ code, label, category, risk, parent }) => [code, parent ? { label, category, risk, parent } : { label, category, risk }]),
  );
}

/** 事案と語彙から画面用データを作る。語彙にないコードがあれば例外（leak-ledger の検証漏れ） */
export function buildSiteData(incidents: LedgerIncident[], vocab: LedgerVocab, generatedAt: string): SiteData {
  const v = toVocab(vocab);
  const site = incidents.map(toSiteIncident);
  for (const inc of site) {
    for (const d of inc.data_items) {
      if (!v[d.code]) throw new Error(`${inc.id}: 語彙にない項目コード ${d.code}`);
    }
  }
  return { version: 1, generated_at: generatedAt, source: 'leak-ledger', vocab: v, incidents: site };
}
