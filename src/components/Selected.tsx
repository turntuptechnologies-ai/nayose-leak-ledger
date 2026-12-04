import { ClearSelection } from './ClearSelection.tsx';
import { LABEL_STYLES, labelKindsOf, labelName } from '../model/nayose.ts';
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

/** 結果画面の右欄: 選んだサービスと、サービスごとの連絡先の使い分け */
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
    <aside className="selected" aria-labelledby="selected-title">
      <h2 id="selected-title">選んだサービス（{selected.length}つ）</h2>
      {selected.length > 0 && (
        <p className="note">登録したメールアドレスや電話番号がほかと違うサービスは、別のものを選んでください。</p>
      )}
      <ul className="selected-list">
        {selected.map((inc) => {
          const latest = inc.disclosures[inc.disclosures.length - 1];
          return (
            <li key={inc.id} className="selected-item">
              <p className="selected-name">
                {inc.service_name}
                {tags[inc.id] && <span className="incident-tag">（{tags[inc.id]}）</span>}
              </p>
              <p className="selected-links">
                <a href={latest.url} rel="noreferrer">
                  公表文
                </a>
                {inc.eligibility?.check_url && (
                  <a href={inc.eligibility.check_url} rel="noreferrer">
                    対象か確認する窓口
                  </a>
                )}
                <button type="button" className="text-button" onClick={() => remove(inc.id)}>
                  外す
                </button>
              </p>
              {labelKindsOf(inc).map((kind) => {
                const count = Math.max(saved.labelCounts[kind] ?? 1, (saved.labels[inc.id]?.[kind] ?? 0) + 1);
                const current = saved.labels[inc.id]?.[kind] ?? 0;
                const word = LABEL_STYLES[kind]?.word ?? kind;
                return (
                  <fieldset key={kind} className="label-group">
                    <legend>登録した{word}</legend>
                    <div className="label-options">
                      {Array.from({ length: count }, (_, i) => (
                        <label key={i} className="radio">
                          <input
                            type="radio"
                            name={`${inc.id}-${kind}`}
                            checked={current === i}
                            onChange={() => setLabel(inc.id, kind, i)}
                          />
                          {labelName(kind, i)}
                        </label>
                      ))}
                      <button type="button" className="text-button" onClick={() => addLabel(inc.id, kind)}>
                        別の{word}を足す
                      </button>
                    </div>
                  </fieldset>
                );
              })}
            </li>
          );
        })}
      </ul>
      <div className="selected-actions">
        <a className="button button-secondary" href={PICK_HASH}>
          サービスを選び直す
        </a>
        <ClearSelection count={selected.length} onChange={onChange} />
      </div>
    </aside>
  );
}
