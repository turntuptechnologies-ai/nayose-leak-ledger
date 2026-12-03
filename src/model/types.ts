// 画面が読む incidents.json の形。scripts/build-data.ts が leak-ledger の JSON から作る。
// 原文の引用（source_text）は含めない。

export type Status = 'confirmed' | 'suspected' | 'exposed' | 'not_leaked';

export interface VocabEntry {
  label: string;
  category: string;
  risk: 'high' | 'normal';
  parent?: string;
}

export interface SiteCount {
  value: number;
  unit: 'person' | 'record' | 'account' | 'email_address' | 'card' | 'other';
  qualifier: 'exact' | 'approximate' | 'upper_bound' | 'includes_duplicates';
  scope?: string;
}

export interface SiteDisclosure {
  sequence: number | null;
  title: string;
  published_at: string;
  url: string;
  status: Status;
}

export interface SiteEligibility {
  registered_from?: string;
  registered_to?: string;
  includes_former_members?: boolean;
  member_types?: string[];
  check_url?: string;
}

export interface SiteIncident {
  id: string;
  service_name: string;
  organization: string;
  aliases: string[];
  status: Status;
  counts: SiteCount[];
  data_items: { code: string; status: Status }[];
  first_published_at: string;
  last_published_at: string;
  disclosures: SiteDisclosure[];
  /** すべての報を人が原文と見比べたか */
  reviewed: boolean;
  /** 架空のサンプル（動作確認用） */
  sample?: boolean;
  eligibility?: SiteEligibility;
}

export interface SiteData {
  version: 1;
  generated_at: string;
  /** leak-ledger = 実データ / sample = 架空のサンプルだけ */
  source: 'leak-ledger' | 'sample';
  vocab: Record<string, VocabEntry>;
  incidents: SiteIncident[];
}
