// 利用者の選択はこの端末の localStorage にだけ保存する。外部には送らない。
import type { Labels } from './nayose.ts';

export interface Saved {
  v: 1;
  picked: string[];
  labels: Labels;
  /** ラベル種別ごとに増やしたラベルの数（最低 1） */
  labelCounts: Record<string, number>;
  weak: boolean;
  confirmedOnly: boolean;
}

const KEY = 'nayose-leak-ledger:v1';

export const EMPTY: Saved = { v: 1, picked: [], labels: {}, labelCounts: {}, weak: true, confirmedOnly: false };

export function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const s = JSON.parse(raw) as Partial<Saved>;
    if (s.v !== 1) return EMPTY;
    return {
      v: 1,
      picked: Array.isArray(s.picked) ? s.picked.filter((x) => typeof x === 'string') : [],
      labels: s.labels && typeof s.labels === 'object' ? s.labels : {},
      labelCounts: s.labelCounts && typeof s.labelCounts === 'object' ? s.labelCounts : {},
      weak: s.weak ?? true,
      confirmedOnly: s.confirmedOnly ?? false,
    };
  } catch {
    return EMPTY;
  }
}

export function save(s: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // プライベートモードなどで保存できなくても計算は続ける
  }
}

export function clear(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 同上
  }
}
