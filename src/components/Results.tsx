import type { Edge, Group, Result } from '../model/nayose.ts';
import { PICK_HASH } from '../model/route.ts';
import type { SiteIncident, VocabEntry } from '../model/types.ts';

interface Props {
  result: Result;
  byId: Map<string, SiteIncident>;
  vocab: Record<string, VocabEntry>;
  selectedCount: number;
  confirmedOnly: boolean;
  onToggleConfirmedOnly: () => void;
}

/** 項目の枠に添える分類名（要注意の項目は「要注意」を出すので使わない） */
const CATEGORY_NAMES: Record<string, string> = {
  basic: '連絡先・本人',
  identifier: 'ID',
  credential: 'ログイン',
  financial: 'お金',
  public_document: '公的書類',
  behavior: '行動',
  sensitive: '要配慮',
  other: 'その他',
};

/** 危険度の高い項目を先に、同じ危険度なら語彙の並び順で */
export function sortItems<T extends { code: string }>(items: T[], vocab: Record<string, VocabEntry>): T[] {
  const order = Object.keys(vocab);
  const rank = (code: string) => (vocab[code]?.risk === 'high' ? 0 : 1);
  return [...items].sort((a, b) => rank(a.code) - rank(b.code) || order.indexOf(a.code) - order.indexOf(b.code));
}

/** 線に添える短い言葉（同じメールA、氏名・住所が一致 など） */
export function edgeLabel(e: Edge): string {
  if (e.weak) return `${e.keys.map((k) => k.name).join('・')}が一致`;
  return `同じ${e.keys.map((k) => k.labelName ?? k.name).join('・')}`;
}

/** 結果画面の見出しと要点 */
export function Summary({ result, byId, selectedCount }: Pick<Props, 'result' | 'byId' | 'selectedCount'>) {
  if (selectedCount === 0) {
    return (
      <div className="summary">
        <h1>サービスが選ばれていません</h1>
        <p className="lead">
          <a href={PICK_HASH}>使っているサービスを選んでください。</a>
        </p>
      </div>
    );
  }
  const top = result.groups[0];
  if (!top) {
    return (
      <div className="summary">
        <h1>選んだサービスの漏洩は、つながりません</h1>
        <p className="summary-note">共通する連絡先などがないか、サービスごとに使い分けているためです。</p>
      </div>
    );
  }
  const names = top.members.map((id) => byId.get(id)?.service_name ?? id).join('・');
  return (
    <div className="summary">
      <p className="summary-kicker">{names} の漏洩をつなぐと</p>
      <h1>
        <span className="summary-number">{top.items.length}</span> 項目が、一人分の情報としてそろいます
      </h1>
      <p className="summary-note">悪用されたかどうかではなく、そうできてしまう組み合わせを示しています。</p>
    </div>
  );
}

export function Results(props: Props) {
  const { result, byId, vocab, selectedCount, confirmedOnly } = props;
  const name = (id: string) => byId.get(id)?.service_name ?? id;
  const many = result.groups.length > 1;

  if (selectedCount === 0) return null;

  const confirmedToggle = (
    <label className="checkbox confirmed-toggle">
      <input type="checkbox" checked={confirmedOnly} onChange={props.onToggleConfirmedOnly} />
      漏洩を確認した項目だけ
    </label>
  );

  const sourcesText = (g: Group, sources: string[]) =>
    sources.length === g.members.length && g.members.length > 2 ? `${sources.length}つすべて` : sources.map(name).join('、');

  const itemsCard = (g: Group, i: number) => (
    <section key={g.members.join('|')} className="card" aria-labelledby={`items-${i}`}>
      <div className="card-head">
        <h2 id={`items-${i}`}>{many ? `そろう項目（${g.members.map(name).join('、')}）` : 'そろう項目'}</h2>
        {i === 0 && confirmedToggle}
      </div>
      <ul className="item-grid">
        {sortItems(g.items, vocab).map((it) => {
          const v = vocab[it.code];
          const high = v?.risk === 'high';
          return (
            <li key={it.code} className={`item-tile${high ? ' is-high' : ''}`}>
              <span className="item-kind">{high ? '要注意' : (CATEGORY_NAMES[v?.category ?? ''] ?? 'その他')}</span>
              <span className="item-name">{v?.label ?? it.code}</span>
              <span className="item-source">{sourcesText(g, it.sources)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const singleText = (g: Group) => {
    const inc = byId.get(g.members[0]);
    const labels = sortItems(g.items, vocab).map((i) => vocab[i.code]?.label ?? i.code);
    if (labels.length) return `ほかとはつながりません。漏れた項目: ${labels.join('、')}`;
    if (inc && inc.data_items.length === 0) return 'ほかとはつながりません。漏れた項目は公表されていません。';
    return 'ほかとはつながりません。漏洩を確認した項目はありません。';
  };

  return (
    <>
      {result.groups.length === 0 && <div className="confirmed-only-row">{confirmedToggle}</div>}
      {result.groups.map(itemsCard)}

      <section className="card" aria-labelledby="links-title">
        <h2 id="links-title">どうつながるか</h2>
        {result.groups.map((g) => (
          <div key={g.members.join('|')} className="link-group">
            <ul className="link-rows">
              {g.edges.map((e) => (
                <li key={`${e.a}|${e.b}`} className={`link-row${e.weak ? ' is-weak' : ''}`}>
                  <span className="service-pill">{name(e.a)}</span>
                  <span className="link-line">
                    <span className="link-label">{edgeLabel(e)}</span>
                  </span>
                  <span className="service-pill">{name(e.b)}</span>
                </li>
              ))}
            </ul>
            {g.indirect && <p className="link-note">これらをたどると、{g.members.length}つのサービスの漏洩が一人分にまとまります。</p>}
          </div>
        ))}
        {result.edges.some((e) => e.weak) && (
          <p className="link-note">点線は、氏名と住所・生年月日の一致だけでつながったものです（別人の可能性もある弱い手がかり）。</p>
        )}
        {result.singles.length > 0 && (
          <ul className="single-rows">
            {result.singles.map((g) => (
              <li key={g.members[0]}>
                <span className="service-pill is-alone">{name(g.members[0])}</span>
                <span>{singleText(g)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
