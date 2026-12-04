import type { SiteIncident } from './types.ts';

/** 検索用に NFKC・小文字・カタカナ→ひらがな・空白除去でそろえる */
export function foldForSearch(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/\s+/gu, '');
}

/** サービス名・会社名・別名・委託先に、空白で区切った語がすべて含まれる事案を返す */
export function searchIncidents(incidents: SiteIncident[], query: string): SiteIncident[] {
  const words = query.split(/[\s　]+/u).map(foldForSearch).filter(Boolean);
  if (!words.length) return incidents;
  return incidents.filter((inc) => {
    // 欄の境目をまたいで一致しないよう、区切りに検索語に現れない文字を挟む
    const hay = [inc.service_name, inc.organization, ...inc.aliases, inc.cause?.supplier ?? ''].map(foldForSearch).join('\u0000');
    return words.every((w) => hay.includes(w));
  });
}
