import type { Edge, Group, Result } from '../model/nayose.ts';
import { PICK_HASH } from '../model/route.ts';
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
  if (e.weak) return `${a}と${b}は、${e.keys.map((k) => k.name).join('・')}が一致します（別人の可能性もある弱い手がかりです）。`;
  return `${a}と${b}は、同じ${e.keys.map((k) => k.labelName ?? k.name).join('・')}で登録しています。`;
}

/** 結果画面の見出しと要点 */
export function Summary({ result, byId, selectedCount }: Pick<Props, 'result' | 'byId' | 'selectedCount'>) {
  if (selectedCount === 0) {
    return (
      <>
        <h1>サービスが選ばれていません</h1>
        <p className="lead">
          <a href={PICK_HASH}>使っているサービスを選んでください。</a>
        </p>
      </>
    );
  }
  const top = result.groups[0];
  if (!top) {
    return (
      <>
        <h1>選んだサービスの漏洩は、つながりません</h1>
        <div className="notice">
          <p className="notice-title">それぞれの漏洩は、別々の情報のままです</p>
          <p>共通する連絡先などがないか、サービスごとに使い分けているためです。</p>
        </div>
      </>
    );
  }
  const linked = result.groups.reduce((n, g) => n + g.members.length, 0);
  const names = top.members.map((id) => byId.get(id)?.service_name ?? id).join('、');
  return (
    <>
      <h1>あなたの情報が、{top.items.length}項目まとめて知られるおそれがあります</h1>
      <div className="notice">
        <p className="notice-title">
          選んだ{selectedCount}つのうち、{linked}つのサービスの漏洩がつながります
        </p>
        <p>
          {names}
          の漏洩は、同じ人の情報として突き合わせられます。悪用されたかどうかではなく、そうできてしまう組み合わせを示しています。
        </p>
      </div>
    </>
  );
}

export function Results(props: Props) {
  const { result, byId, vocab, selectedCount, confirmedOnly } = props;
  const name = (id: string) => byId.get(id)?.service_name ?? id;
  const many = result.groups.length > 1;

  const groupSection = (g: Group, i: number) => {
    const items = sortItems(g.items, vocab);
    return (
      <section key={g.members.join('|')} className="block">
        <h2>{many ? `まとまり${i + 1}: ${g.members.map(name).join('、')}` : 'まとめて知られる項目'}</h2>
        <table className="items-table">
          <thead>
            <tr>
              <th scope="col">項目</th>
              <th scope="col">どこから漏れたか</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const high = vocab[it.code]?.risk === 'high';
              return (
                <tr key={it.code}>
                  <td>
                    {high && <span className="tag-caution">要注意</span>}
                    {vocab[it.code]?.label ?? it.code}
                  </td>
                  <td>{it.sources.length === g.members.length && g.members.length > 2 ? `${it.sources.length}つすべて` : it.sources.map(name).join('、')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <h3>なぜつながるのか</h3>
        <ol className="reasons">
          {g.edges.map((e) => (
            <li key={`${e.a}|${e.b}`}>{edgeReason(e, byId)}</li>
          ))}
          {g.indirect && <li>これらをたどると、{g.members.length}つのサービスの漏洩が一人分にまとまります。</li>}
        </ol>
      </section>
    );
  };

  const singleText = (g: Group) => {
    const inc = byId.get(g.members[0]);
    const labels = sortItems(g.items, vocab).map((i) => vocab[i.code]?.label ?? i.code);
    if (labels.length) return `${inc?.service_name}: ${labels.join('、')}`;
    if (inc && inc.data_items.length === 0) return `${inc.service_name}: 漏れた項目は公表されていません`;
    return `${inc?.service_name}: 漏洩を確認した項目はありません`;
  };

  if (selectedCount === 0) return null;

  return (
    <div className="results">
      <label className="checkbox">
        <input type="checkbox" checked={confirmedOnly} onChange={props.onToggleConfirmedOnly} />
        漏洩を確認した項目だけで計算する（「漏洩のおそれ」を除く）
      </label>

      {result.groups.map(groupSection)}

      {result.singles.length > 0 && (
        <section className="block">
          <h2>ほかとつながらない漏洩</h2>
          <ul className="plain-list">
            {result.singles.map((g) => (
              <li key={g.members[0]}>{singleText(g)}</li>
            ))}
          </ul>
        </section>
      )}

      {result.edges.length > 0 && (
        <section className="block">
          <h2>つながりの図</h2>
          <Graph result={result} byId={byId} />
          {result.edges.some((e) => e.weak) && <p className="note">破線は、氏名と住所・生年月日の一致だけでつながったものです。</p>}
        </section>
      )}
    </div>
  );
}
