// 利用者の選択は、このタブの sessionStorage にだけ保存する。外部には送らない。
// localStorage を使わないのは、ブラウザを閉じても残ること（共用端末で次の人に見える）と、
// オリジン（同じ組織の GitHub Pages のサイトすべて）で共有され、どれかに XSS があれば読まれうるため。
import type { Labels } from './nayose.ts';

export interface Saved {
  v: 1;
  picked: string[];
  labels: Labels;
  /** ラベル種別ごとに増やしたラベルの数（最低 1） */
  labelCounts: Record<string, number>;
  confirmedOnly: boolean;
}

const KEY = 'nayose-leak-ledger:v1';

export const EMPTY: Saved = { v: 1, picked: [], labels: {}, labelCounts: {}, confirmedOnly: false };

/** 以前 localStorage に保存していた分を消す（読み込みはしない） */
function purgeLegacy(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 使えない環境では何もしない
  }
}

export function load(): Saved {
  purgeLegacy();
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const s = JSON.parse(raw) as Partial<Saved>;
    if (s.v !== 1) return EMPTY;
    return {
      v: 1,
      picked: Array.isArray(s.picked) ? s.picked.filter((x) => typeof x === 'string') : [],
      labels: s.labels && typeof s.labels === 'object' ? s.labels : {},
      labelCounts: s.labelCounts && typeof s.labelCounts === 'object' ? s.labelCounts : {},
      confirmedOnly: s.confirmedOnly ?? false,
    };
  } catch {
    return EMPTY;
  }
}

export function save(s: Saved): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // プライベートモードなどで保存できなくても計算は続ける
  }
}
