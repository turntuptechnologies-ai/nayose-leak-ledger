import { LABEL_STYLES, labelKindsOf, labelName } from '../model/nayose.ts';
import { ClearSelection } from './ClearSelection.tsx';
import { PICK_HASH } from '../model/route.ts';
import type { Saved } from '../model/storage.ts';
import type { SiteIncident } from '../model/types.ts';

interface Props {
  selected: SiteIncident[];
  /** 事案を見分ける札（causeTags） */
  tags: Record<string, string>;
  saved: Saved;
  onChange: (patch: Partial<Saved>) => void;
}

/** 結果画面の上: 選んだサービスと、サービスごとの連絡先の使い分け */
export function Selected({ selected, tags, saved, onChange }: Props) {
  const setLabel = (id: string, kind: string, index: number) =>
    onChange({ labels: { ...saved.labels, [id]: { ...saved.labels[id], [kind]: index } } });

  const addLabel = (id: string, kind: string) => {
    const count = saved.labelCounts[kind] ?? 1;
    onChange({
      labelCounts: { ...saved.labelCounts, [kind]: count + 1 },
      labels: { ...saved.labels, [id]: { ...saved.labels[id], [kind]: count } },
    });
  };

  const remove = (id: string) => onChange({ picked: saved.picked.filter((x) => x !== id) });

  return (
    <section className="panel" aria-labelledby="selected-title">
      <div className="panel-head">
        <h2 id="selected-title">選んだサービス（{selected.length} 件）</h2>
        <div className="action-buttons">
          <ClearSelection count={selected.length} onChange={onChange} />
          <a className="secondary-button" href={PICK_HASH}>
            選び直す
          </a>
        </div>
      </div>
      {selected.length === 0 ? (
        <p className="empty">サービスが選ばれていません。「選び直す」から使っているサービスを選んでください。</p>
      ) : (
        <>
          <p className="muted small">
            最初は、すべて同じメールアドレス・電話番号で登録したものとして計算します。サービスごとに使い分けていれば変えてください。結果がすぐ変わります。実際のアドレスや番号は入力しません。
          </p>
          <ul className="selected-list">
            {selected.map((inc) => {
              const latest = inc.disclosures[inc.disclosures.length - 1];
              return (
                <li key={inc.id} className="selected-row">
                  <div className="selected-name">
                    <span className="service">{inc.service_name}</span>
                    {tags[inc.id] && <span className="cause-tag">{tags[inc.id]}</span>}
                    <span className="selected-links">
                      <a href={latest.url} rel="noreferrer">
                        公表文を開く
                      </a>
                      {inc.eligibility?.check_url && (
                        <a href={inc.eligibility.check_url} rel="noreferrer">
                          自分が対象か確認する窓口
                        </a>
                      )}
                      <button type="button" className="link-button" onClick={() => remove(inc.id)}>
                        外す
                      </button>
                    </span>
                  </div>
                  <div className="labels">
                    {labelKindsOf(inc).map((kind) => {
                      const count = Math.max(saved.labelCounts[kind] ?? 1, (saved.labels[inc.id]?.[kind] ?? 0) + 1);
                      const current = saved.labels[inc.id]?.[kind] ?? 0;
                      const word = LABEL_STYLES[kind]?.word ?? kind;
                      return (
                        <div key={kind} className="label-row" role="group" aria-label={`${inc.service_name} に登録した${word}`}>
                          <span className="label-caption">登録した{word}</span>
                          {Array.from({ length: count }, (_, i) => (
                            <button
                              key={i}
                              type="button"
                              className="pill"
                              aria-pressed={current === i}
                              onClick={() => setLabel(inc.id, kind, i)}
                            >
                              {labelName(kind, i)}
                            </button>
                          ))}
                          <button type="button" className="pill pill-add" onClick={() => addLabel(inc.id, kind)}>
                            + 別の{word}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
