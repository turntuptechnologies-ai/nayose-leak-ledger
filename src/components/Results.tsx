import type { Edge, Group, Result } from '../model/nayose.ts';
import type { SiteIncident, VocabEntry } from '../model/types.ts';
import { Graph } from './Graph.tsx';

interface Props {
  result: Result;
  byId: Map<string, SiteIncident>;
  vocab: Record<string, VocabEntry>;
  selectedCount: number;
  confirmedOnly: boolean;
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
  const { result, byId, vocab, selectedCount, confirmedOnly } = props;
  const name = (id: string) => byId.get(id)?.service_name ?? id;

  const groupCard = (g: Group) => {
    const items = sortItems(g.items, vocab);
    return (
      <article key={g.members.join('|')} className="group">
        <p className="group-lead">
          {g.members.map(name).join('、')}<span className="group-count">{items.length}項目</span>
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
        <h2 id="results-title">まとめて知られる情報</h2>
        <button type="button" className="toggle" aria-pressed={confirmedOnly} onClick={props.onToggleConfirmedOnly}>
          漏洩確認の項目だけで計算: {confirmedOnly ? 'オン' : 'オフ'}
        </button>
      </div>
      {selectedCount > 0 && result.groups.length === 0 && <p className="empty">つながる漏洩はありません。</p>}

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
        <div id="graph-area" className="graph-area">
          <h3 className="list-title">つながり</h3>
          <Graph result={result} byId={byId} />
          <p className="legend">
            <span className="legend-high">オレンジ</span> 単独でも悪用されやすい項目
            {result.edges.some((e) => e.weak) && <>　<span className="legend-weak">破線</span> 氏名と住所・生年月日の一致だけ（別人の可能性あり）</>}
          </p>
        </div>
      )}
    </section>
  );
}
