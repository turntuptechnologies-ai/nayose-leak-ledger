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

function DocIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6" />
      <path d="M9 17h6" />
    </svg>
  );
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
      <h2 id="selected-title">
        選んだサービス <span className="selected-count">{selected.length}つ</span>
      </h2>
      {selected.length > 0 && <p className="selected-help">連絡先を使い分けていれば、切り替えてください。</p>}
      <ul className="selected-list">
        {selected.map((inc) => {
          const latest = inc.disclosures[inc.disclosures.length - 1];
          return (
            <li key={inc.id} className="selected-card">
              <div className="selected-head">
                <p className="selected-name">
                  {inc.service_name}
                  {tags[inc.id] && <span className="incident-tag">（{tags[inc.id]}）</span>}
                  <a className="doc-link" href={latest.url} rel="noreferrer" aria-label={`${inc.service_name}の公表文を開く`} title="公表文を開く">
                    <DocIcon />
                  </a>
                </p>
                <button type="button" className="text-button remove-button" aria-label={`${inc.service_name}を外す`} onClick={() => remove(inc.id)}>
                  外す
                </button>
              </div>
              {inc.eligibility?.check_url && (
                <p className="selected-links">
                  <a href={inc.eligibility.check_url} rel="noreferrer">
                    対象か確認する窓口
                  </a>
                </p>
              )}
              {labelKindsOf(inc).map((kind) => {
                const count = Math.max(saved.labelCounts[kind] ?? 1, (saved.labels[inc.id]?.[kind] ?? 0) + 1);
                const current = saved.labels[inc.id]?.[kind] ?? 0;
                const word = LABEL_STYLES[kind]?.word ?? kind;
                return (
                  <div key={kind} role="group" aria-label={`登録した${word}`} className="label-row">
                    <span className="label-word" aria-hidden="true">
                      {word}
                    </span>
                    <span className="segmented">
                      {Array.from({ length: count }, (_, i) => {
                        const full = labelName(kind, i);
                        return (
                          <button
                            key={i}
                            type="button"
                            aria-pressed={current === i}
                            aria-label={full}
                            onClick={() => setLabel(inc.id, kind, i)}
                          >
                            {full.startsWith(word) ? full.slice(word.length) : full}
                          </button>
                        );
                      })}
                      <button type="button" className="segmented-add" aria-label={`別の${word}を足す`} title={`別の${word}を足す`} onClick={() => addLabel(inc.id, kind)}>
                        ＋
                      </button>
                    </span>
                  </div>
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
