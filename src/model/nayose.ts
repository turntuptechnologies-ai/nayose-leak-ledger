// 名寄せの計算。選んだ事案を点、共通の突合キーを線とみなし、つながった範囲（連結成分）ごとに
// 揃う情報と成立する悪用シナリオを出す。画面から切り離した純粋な関数にしてテストする。
import joinKeysJson from '../rules/join_keys.json';
import scenariosJson from '../rules/scenarios.json';
import type { SiteIncident, Status } from './types.ts';

export interface JoinKey {
  id: string;
  name: string;
  requires: string[];
  strength: 'strong' | 'weak';
  /** 連絡先ラベルを見るキー（同じラベルのときだけつながる） */
  label?: string;
}

export interface LabelStyle {
  word: string;
  style: 'alpha' | 'number';
}

export interface Scenario {
  id: string;
  title: string;
  body: string;
  /** 各組のどれか 1 つが揃えば、その組は満たされる */
  all: string[][];
}

export const JOIN_KEYS = joinKeysJson.keys as JoinKey[];
export const LABEL_STYLES = joinKeysJson.labels as Record<string, LabelStyle>;
export const SCENARIOS = scenariosJson.scenarios as Scenario[];

/** 事案ごと・ラベル種別ごとに選んだラベルの番号（0 始まり）。未指定は 0 = 全サービス同じ（最悪ケース） */
export type Labels = Record<string, Record<string, number>>;

export interface Options {
  /** 氏名+生年月日などの弱い手がかりも使う */
  weak: boolean;
  /** 「漏洩確認」の項目だけで計算する（既定は「おそれ」も含めた最悪ケース） */
  confirmedOnly: boolean;
}

export interface EdgeKey {
  id: string;
  name: string;
  /** ラベルを見るキーなら、両者に共通のラベル名（例: メールA） */
  labelName?: string;
}

export interface Edge {
  a: string;
  b: string;
  keys: EdgeKey[];
  weak: boolean;
}

export interface ProfileItem {
  code: string;
  /** その項目を漏洩した事案の id（選択順） */
  sources: string[];
}

export interface Group {
  /** 選択順に並べた事案 id */
  members: string[];
  items: ProfileItem[];
  edges: Edge[];
  /** 直接の共通点がない組が、間の事案を介してまとめられているか */
  indirect: boolean;
  scenarios: { scenario: Scenario; where: string[] }[];
}

export interface Result {
  /** 2 件以上がつながった範囲。大きい順 */
  groups: Group[];
  /** 他とつながらない事案。scenarios はその事案だけで成立するもの */
  singles: Group[];
  edges: Edge[];
  /** 事案 id → 所属する範囲の番号（groups の添字。singles は groups.length から続く） */
  componentOf: Record<string, number>;
}

/** ラベル番号を表示名にする（メールA、電話1 など） */
export function labelName(kind: string, index: number): string {
  const s = LABEL_STYLES[kind];
  if (!s) return String(index + 1);
  if (s.style === 'number') return `${s.word}${index + 1}`;
  const letter = String.fromCharCode(65 + (index % 26));
  return `${s.word}${letter}${index >= 26 ? Math.floor(index / 26) + 1 : ''}`;
}

const labelOf = (labels: Labels, id: string, kind: string) => labels[id]?.[kind] ?? 0;

/** 計算に使う項目コード（「漏洩なし」は除き、確認済みだけなら confirmed に絞る） */
export function effectiveItems(incident: SiteIncident, confirmedOnly: boolean): Set<string> {
  const ok = (s: Status) => (confirmedOnly ? s === 'confirmed' : s !== 'not_leaked');
  return new Set(incident.data_items.filter((d) => ok(d.status)).map((d) => d.code));
}

/** その事案が漏洩した項目で、ラベルを付けられる種別（画面にラベルのボタンを出す対象） */
export function labelKindsOf(incident: SiteIncident, keys: JoinKey[] = JOIN_KEYS): string[] {
  const codes = new Set(incident.data_items.filter((d) => d.status !== 'not_leaked').map((d) => d.code));
  const kinds: string[] = [];
  for (const k of keys) {
    if (k.label && k.requires.every((c) => codes.has(c)) && !kinds.includes(k.label)) kinds.push(k.label);
  }
  // 住所は氏名+住所のキーに使うので、住所だけ漏れた事案でも出す
  if (codes.has('address') && !kinds.includes('address') && keys.some((k) => k.label === 'address')) kinds.push('address');
  return kinds;
}

export function compute(
  selected: SiteIncident[],
  labels: Labels,
  options: Options,
  keys: JoinKey[] = JOIN_KEYS,
  scenarios: Scenario[] = SCENARIOS,
): Result {
  const n = selected.length;
  const items = selected.map((s) => effectiveItems(s, options.confirmedOnly));

  const parent = selected.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };

  const matches = (k: JoinKey, i: number, j: number) =>
    k.requires.every((c) => items[i].has(c) && items[j].has(c)) &&
    (!k.label || labelOf(labels, selected[i].id, k.label) === labelOf(labels, selected[j].id, k.label));

  const edges: Edge[] = [];
  const pairEdge = new Map<string, Edge>();
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const toKey = (k: JoinKey): EdgeKey => ({
        id: k.id,
        name: k.name,
        labelName: k.label ? labelName(k.label, labelOf(labels, selected[i].id, k.label)) : undefined,
      });
      let found = keys.filter((k) => k.strength === 'strong' && matches(k, i, j)).map(toKey);
      let weak = false;
      if (!found.length && options.weak) {
        found = keys.filter((k) => k.strength === 'weak' && matches(k, i, j)).map(toKey);
        weak = found.length > 0;
      }
      if (!found.length) continue;
      const e: Edge = { a: selected[i].id, b: selected[j].id, keys: found, weak };
      edges.push(e);
      pairEdge.set(`${i}:${j}`, e);
      parent[find(i)] = find(j);
    }
  }

  const byRoot = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    byRoot.set(r, [...(byRoot.get(r) ?? []), i]);
  }
  const comps = [...byRoot.values()].sort((x, y) => y.length - x.length || x[0] - y[0]);

  const build = (members: number[]): Group => {
    const sourceMap = new Map<string, string[]>();
    for (const i of members) {
      for (const code of items[i]) sourceMap.set(code, [...(sourceMap.get(code) ?? []), selected[i].id]);
    }
    const have = new Set(sourceMap.keys());
    const groupEdges: Edge[] = [];
    let direct = 0;
    for (let x = 0; x < members.length; x++) {
      for (let y = x + 1; y < members.length; y++) {
        const e = pairEdge.get(`${members[x]}:${members[y]}`);
        if (e) {
          groupEdges.push(e);
          direct++;
        }
      }
    }
    const pairs = (members.length * (members.length - 1)) / 2;
    return {
      members: members.map((i) => selected[i].id),
      items: [...sourceMap].map(([code, sources]) => ({ code, sources })),
      edges: groupEdges,
      indirect: members.length >= 3 && direct < pairs,
      scenarios: scenarios
        .filter((s) => s.all.every((alts) => alts.some((c) => have.has(c))))
        .map((s) => ({
          scenario: s,
          where: members
            .filter((i) => s.all.some((alts) => alts.some((c) => items[i].has(c))))
            .map((i) => selected[i].id),
        })),
    };
  };

  const groups = comps.filter((c) => c.length >= 2).map(build);
  const singles = comps.filter((c) => c.length === 1).map(build);
  const componentOf: Record<string, number> = {};
  [...groups, ...singles].forEach((g, gi) => g.members.forEach((id) => (componentOf[id] = gi)));
  return { groups, singles, edges, componentOf };
}
