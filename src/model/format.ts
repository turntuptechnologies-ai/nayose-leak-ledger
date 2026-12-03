import type { SiteCount, Status } from './types.ts';

export const STATUS_LABEL: Record<Status, string> = {
  confirmed: '漏洩確認',
  suspected: '漏洩のおそれ',
  exposed: '閲覧可能な状態',
  not_leaked: '漏洩なしと判明',
};

const UNIT: Record<SiteCount['unit'], string> = {
  person: '人',
  record: '件',
  account: 'アカウント',
  email_address: '件(メールアドレス)',
  card: '件(カード)',
  other: '件',
};

/** 6600000 → 「660万」、10788963 → 「1,078万8,963」 */
export function formatJaNumber(n: number): string {
  const oku = Math.floor(n / 1e8);
  const man = Math.floor((n % 1e8) / 1e4);
  const rest = n % 1e4;
  const f = (x: number) => x.toLocaleString('ja-JP');
  let s = '';
  if (oku) s += `${f(oku)}億`;
  if (man) s += `${f(man)}万`;
  if (rest || !s) s += f(rest);
  return s;
}

export function formatCount(c: SiteCount): string {
  const head = c.qualifier === 'approximate' ? '約' : c.qualifier === 'upper_bound' ? '最大' : '';
  const tail = c.qualifier === 'includes_duplicates' ? '(重複を含む)' : '';
  const scope = c.scope ? `${c.scope} ` : '';
  return `${scope}${head}${formatJaNumber(c.value)}${UNIT[c.unit]}${tail}`;
}

/** 2026-09-25 → 2026年9月25日 */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${y}年${m}月${d}日`;
}
