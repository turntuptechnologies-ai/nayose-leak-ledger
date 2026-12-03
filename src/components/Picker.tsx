import { useId, useState } from 'react';
import { formatCount, formatDate, STATUS_LABEL } from '../model/format.ts';
import { LABEL_STYLES, labelKindsOf, labelName } from '../model/nayose.ts';
import { searchIncidents } from '../model/search.ts';
import type { Saved } from '../model/storage.ts';
import type { SiteIncident, VocabEntry } from '../model/types.ts';
import { CheckIcon } from './icons.tsx';

interface Props {
  incidents: SiteIncident[];
  vocab: Record<string, VocabEntry>;
  saved: Saved;
  onChange: (patch: Partial<Saved>) => void;
}

/** 新しい公表が上に来るように並べる */
const byRecent = (a: SiteIncident, b: SiteIncident) => b.last_published_at.localeCompare(a.last_published_at);

export function Picker({ incidents, vocab, saved, onChange }: Props) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const picked = new Set(saved.picked);

  const selected = saved.picked.map((id) => incidents.find((i) => i.id === id)).filter((i): i is SiteIncident => !!i);
  // 事案は多くても数百件なので、描画ごとに絞り込んでよい
  const others = searchIncidents(incidents, query)
    .filter((i) => !picked.has(i.id))
    .sort(byRecent);

  const toggle = (id: string) =>
    onChange({ picked: picked.has(id) ? saved.picked.filter((x) => x !== id) : [...saved.picked, id] });

  const setLabel = (id: string, kind: string, index: number) =>
    onChange({ labels: { ...saved.labels, [id]: { ...saved.labels[id], [kind]: index } } });

  const addLabel = (id: string, kind: string) => {
    const count = saved.labelCounts[kind] ?? 1;
    onChange({
      labelCounts: { ...saved.labelCounts, [kind]: count + 1 },
      labels: { ...saved.labels, [id]: { ...saved.labels[id], [kind]: count } },
    });
  };

  const card = (inc: SiteIncident) => {
    const on = picked.has(inc.id);
    const kinds = on ? labelKindsOf(inc) : [];
    const items = inc.data_items.map((d) => vocab[d.code]?.label ?? d.code);
    const latest = inc.disclosures[inc.disclosures.length - 1];
    return (
      <li key={inc.id} className={`incident${on ? ' is-on' : ''}`}>
        <button type="button" className="incident-toggle" aria-pressed={on} onClick={() => toggle(inc.id)}>
          <span className="checkbox" aria-hidden="true">
            {on && <CheckIcon />}
          </span>
          <span className="incident-body">
            <span className="incident-title">
              <span className="service">{inc.service_name}</span>
              <span className="org">{inc.organization}</span>
            </span>
            <span className="incident-meta">
              <span>{formatDate(inc.first_published_at)} 公表</span>
              {inc.disclosures.length > 1 && <span>第{inc.disclosures.length}報まで</span>}
              {inc.counts.map((c, i) => (
                <span key={i}>{formatCount(c)}</span>
              ))}
              <span className={`status status-${inc.status}`}>{STATUS_LABEL[inc.status]}</span>
              {!inc.reviewed && <span className="unreviewed">未確認</span>}
            </span>
            <span className="incident-items">{items.length ? items.join('・') : '項目は公表文から抽出待ちです'}</span>
          </span>
        </button>
        <p className="incident-links">
          <a href={latest.url} rel="noreferrer">
            公表文を開く
          </a>
          {inc.eligibility?.check_url && (
            <a href={inc.eligibility.check_url} rel="noreferrer">
              自分が対象か確認する窓口
            </a>
          )}
        </p>
        {kinds.length > 0 && (
          <div className="labels">
            {kinds.map((kind) => {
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
        )}
      </li>
    );
  };

  return (
    <section className="panel picker" aria-labelledby="picker-title">
      <div className="panel-head">
        <h2 id="picker-title">1. 使っているサービスを選ぶ</h2>
        <span className="muted">{selected.length} 件選択</span>
      </div>
      <label htmlFor={inputId} className="field-label">
        サービス名・会社名・読みで検索
      </label>
      <input
        id={inputId}
        type="search"
        className="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="例: たくはい、サンプル"
        autoComplete="off"
      />
      {selected.length > 0 && (
        <>
          <h3 className="list-title">選んだサービス</h3>
          <ul className="incident-list">{selected.map(card)}</ul>
        </>
      )}
      <h3 className="list-title">{query ? `検索結果（${others.length} 件）` : '新しい公表から順に'}</h3>
      {others.length ? (
        <ul className="incident-list">{others.map(card)}</ul>
      ) : (
        <p className="empty">
          {incidents.length === 0 ? '公開できる事案はまだありません。' : '当てはまるサービスはありません。'}
        </p>
      )}
      <p className="hint">
        最初は、すべて同じメールアドレス・電話番号で登録したものとして計算します。サービスごとに使い分けている場合は「+ 別のメール」などを押してください。実際のアドレスや番号は入力しません。
      </p>
    </section>
  );
}
