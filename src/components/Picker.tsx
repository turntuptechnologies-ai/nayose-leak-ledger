import { useId, useState } from 'react';
import { ClearSelection } from './ClearSelection.tsx';
import { formatCount, formatDate, STATUS_LABEL } from '../model/format.ts';
import { RESULT_HASH } from '../model/route.ts';
import { searchIncidents } from '../model/search.ts';
import type { Saved } from '../model/storage.ts';
import type { SiteCount, SiteIncident } from '../model/types.ts';
import { CheckIcon } from './icons.tsx';

interface Props {
  incidents: SiteIncident[];
  /** 事案を見分ける札（causeTags） */
  tags: Record<string, string>;
  saved: Saved;
  onChange: (patch: Partial<Saved>) => void;
}

type Order = 'recent' | 'size';

const PEOPLE_UNITS = new Set<SiteCount['unit']>(['person', 'account', 'email_address']);

/**
 * カードに出す件数は 1 つにする（詳しい内訳は公表文で見る）。
 * 人・アカウント・メールアドレスの件数があればその最大、なければ全体の最大。
 * 画像のメタデータ件数のように、人数と関係の薄い大きな数を出さないため。
 */
export function mainCount(inc: SiteIncident): SiteCount | undefined {
  const people = inc.counts.filter((c) => PEOPLE_UNITS.has(c.unit));
  const pool = people.length ? people : inc.counts;
  return pool.reduce<SiteCount | undefined>((best, c) => (!best || c.value > best.value ? c : best), undefined);
}

/** 2026-11-26 → 11月26日 */
const monthDay = (iso: string) => {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${m}月${d}日`;
};

const byRecent = (a: SiteIncident, b: SiteIncident) => b.last_published_at.localeCompare(a.last_published_at);
const bySize = (a: SiteIncident, b: SiteIncident) => (mainCount(b)?.value ?? 0) - (mainCount(a)?.value ?? 0);

export function Picker({ incidents, tags, saved, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<Order>('recent');
  const inputId = useId();
  const picked = new Set(saved.picked);

  const selected = saved.picked.map((id) => incidents.find((i) => i.id === id)).filter((i): i is SiteIncident => !!i);
  // 事案は多くても数百件なので、描画ごとに絞り込んでよい
  const shown = searchIncidents(incidents, query).sort(order === 'recent' ? byRecent : bySize);

  const toggle = (id: string) =>
    onChange({ picked: picked.has(id) ? saved.picked.filter((x) => x !== id) : [...saved.picked, id] });

  return (
    <>
      <section className="panel picker" aria-labelledby="picker-title">
        <div className="panel-head">
          <h2 id="picker-title">使っているサービスを選ぶ</h2>
          <span className="muted small">公開中の事案 {incidents.length} 件</span>
        </div>
        <div className="picker-tools">
          <div className="search-field">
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
          </div>
          <div className="order" role="group" aria-label="並び順">
            <span className="field-label">並び順</span>
            <button type="button" className="chip" aria-pressed={order === 'recent'} onClick={() => setOrder('recent')}>
              新しい順
            </button>
            <button type="button" className="chip" aria-pressed={order === 'size'} onClick={() => setOrder('size')}>
              件数の多い順
            </button>
          </div>
        </div>
        {query && <p className="muted small">検索結果 {shown.length} 件</p>}
        {shown.length ? (
          <ul className="incident-grid">
            {shown.map((inc) => {
              const on = picked.has(inc.id);
              const count = mainCount(inc);
              return (
                <li key={inc.id}>
                  <button
                    type="button"
                    className={`incident-card${on ? ' is-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggle(inc.id)}
                  >
                    <span className="incident-name">
                      <span className="checkbox" aria-hidden="true">
                        {on && <CheckIcon />}
                      </span>
                      <span className="incident-titles">
                        <span className="service">{inc.service_name}</span>
                        <span className="org">{inc.organization}</span>
                        {tags[inc.id] && <span className="cause-tag">{tags[inc.id]}</span>}
                      </span>
                    </span>
                    <span className="incident-meta">
                      <span>{formatDate(inc.first_published_at)} 公表</span>
                      {inc.last_published_at.slice(0, 10) !== inc.first_published_at.slice(0, 10) && (
                        <span>続報 {monthDay(inc.last_published_at)}</span>
                      )}
                      {count && <span>{formatCount({ ...count, scope: undefined })}</span>}
                      <span className={`status status-${inc.status}`}>{STATUS_LABEL[inc.status]}</span>
                      {!inc.reviewed && <span className="unreviewed">未確認</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="empty">
            {incidents.length === 0 ? '公開できる事案はまだありません。' : '当てはまるサービスはありません。'}
          </p>
        )}
        <p className="hint">漏れた項目や、サービスごとの連絡先の使い分けは「結果」の画面で表示・変更します。</p>
      </section>

      <div className="action-bar">
        <div className="action-bar-inner">
          <div className="action-summary">
            <span className="action-count">{selected.length} 件選択中</span>
            <span className="action-names">{selected.map((i) => i.service_name).join('、')}</span>
          </div>
          {selected.length > 0 ? (
            <div className="action-buttons">
              <ClearSelection count={selected.length} onChange={onChange} />
              <a className="primary-button" href={RESULT_HASH}>
                結果を見る
              </a>
            </div>
          ) : (
            <span className="muted small">サービスを選ぶと結果を見られます</span>
          )}
        </div>
      </div>
    </>
  );
}
