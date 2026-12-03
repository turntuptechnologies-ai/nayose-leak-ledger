import { useState } from 'react';
import type { Edge, Group, Result } from '../model/nayose.ts';
import type { SiteIncident, VocabEntry } from '../model/types.ts';
import { Graph } from './Graph.tsx';

interface Props {
  result: Result;
  byId: Map<string, SiteIncident>;
  vocab: Record<string, VocabEntry>;
  selectedCount: number;
  weak: boolean;
  confirmedOnly: boolean;
  onToggleWeak: () => void;
  onToggleConfirmedOnly: () => void;
}

/** 危険度の高い項目を先に、同じ危険度なら語彙の並び順で */
export function sortItems<T extends { code: string }>(items: T[], vocab: Record<string, VocabEntry>): T[] {
  const order = Object.keys(vocab);
  const rank = (code: string) => (vocab[code]?.risk === 'high' ? 0 : 1);
  return [...items].sort((a, b) => rank(a.code) - rank(b.code) || order.indexOf(a.code) - order.indexOf(b.code));
}

export function edgeReason(e: Edge, byId: Map<string, SiteIncident>): string {
  const a = byId.get(e.a)?.service_name ?? e.a;
  const b = byId.get(e.b)?.service_name ?? e.b;
  if (e.weak) return `${a} と ${b}: ${e.keys.map((k) => k.name).join('・')}が一致（弱い手がかり）`;
  return `${a} と ${b}: 同じ${e.keys.map((k) => k.labelName ?? k.name).join('・')}で登録`;
}

export function Results(props: Props) {
  const { result, byId, vocab, selectedCount, weak, confirmedOnly } = props;
  const [showGraph, setShowGraph] = useState(false);
  const name = (id: string) => byId.get(id)?.service_name ?? id;

  const groupCard = (g: Group) => {
    const items = sortItems(g.items, vocab);
    return (
      <article key={g.members.join('|')} className="group">
        <p className="group-lead">
          {g.members.map(name).join('、')} の漏洩は、同じ人の情報としてまとめられます。揃うのは次の{items.length}項目です。
        </p>
        <ul className="profile">
          {items.map((it) => {
            const high = vocab[it.code]?.risk === 'high';
            return (
              <li key={it.code} className={high ? 'is-high' : undefined}>
                <span className="profile-label">
                  {vocab[it.code]?.label ?? it.code}
                  {high && <span className="visually-hidden">（悪用されやすい項目）</span>}
                </span>
                <span className="profile-source">{it.sources.map(name).join('、')}</span>
              </li>
            );
          })}
        </ul>
        <h4 className="reasons-title">まとめられる理由</h4>
        <ul className="reasons">
          {g.edges.map((e) => (
            <li key={`${e.a}|${e.b}`}>{edgeReason(e, byId)}</li>
          ))}
          {g.indirect && <li>直接の共通点がないサービスどうしも、間のサービスを介してまとめられます。</li>}
        </ul>
      </article>
    );
  };

  const singleText = (g: Group) => {
    const inc = byId.get(g.members[0]);
    const labels = sortItems(g.items, vocab).map((i) => vocab[i.code]?.label ?? i.code);
    if (labels.length) return `${inc?.service_name}: ${labels.join('・')}。他の漏洩とはまとめられません。`;
    if (inc && inc.data_items.length === 0) return `${inc.service_name}: 項目は公表文から抽出待ちです。`;
    return `${inc?.service_name}: 漏洩確認の項目はありません。`;
  };

  return (
    <section className="panel" aria-labelledby="results-title">
      <div className="panel-head">
        <h2 id="results-title">2. まとめて知られる情報</h2>
        <button type="button" className="toggle" aria-pressed={confirmedOnly} onClick={props.onToggleConfirmedOnly}>
          漏洩確認の項目だけで計算: {confirmedOnly ? 'オン' : 'オフ'}
        </button>
      </div>
      {!confirmedOnly && selectedCount > 0 && (
        <p className="muted small">「漏洩のおそれ」の項目も漏れたものとして、最悪の場合を計算しています。</p>
      )}

      {selectedCount === 0 && <p className="empty">左からサービスを選ぶと、ここに結果が表示されます。</p>}
      {selectedCount > 0 && result.groups.length === 0 && (
        <p className="empty">選んだサービスの漏洩どうしは結びつきません。それぞれの情報は別々のままです。</p>
      )}

      <div className="groups">{result.groups.map(groupCard)}</div>

      {result.singles.length > 0 && (
        <>
          <h3 className="list-title">他と結びつかない漏洩</h3>
          <ul className="singles">
            {result.singles.map((g) => (
              <li key={g.members[0]}>{singleText(g)}</li>
            ))}
          </ul>
        </>
      )}

      {selectedCount > 0 && (
        <>
          <p className="muted small">オレンジの枠は、本人確認書類や認証情報など、単独でも悪用されやすい項目です。</p>
          <button
            type="button"
            className="secondary"
            aria-expanded={showGraph}
            aria-controls="graph-area"
            onClick={() => setShowGraph((v) => !v)}
          >
            {showGraph ? '図を閉じる' : 'なぜまとめられるの？（図で見る）'}
          </button>
        </>
      )}

      {showGraph && selectedCount > 0 && (
        <div id="graph-area" className="graph-area">
          <p className="small">
            同じ連絡先などが共通する漏洩どうしを線で結んでいます。線をたどって行き着けるサービスの情報は、すべて同じ人のものとしてまとめられます。
          </p>
          <Graph result={result} byId={byId} />
          <div className="weak-row">
            <button type="button" className="toggle" aria-pressed={weak} onClick={props.onToggleWeak}>
              弱い手がかりも使う: {weak ? 'オン' : 'オフ'}
            </button>
            <span className="muted small">
              氏名と住所、氏名と生年月日の一致は、別人の可能性が残る弱い手がかりです（図では破線）。オフにすると確実な手がかりだけで計算します。
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
