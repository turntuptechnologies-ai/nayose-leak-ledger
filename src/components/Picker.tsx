import { useId, useState } from 'react';
import { ClearSelection } from './ClearSelection.tsx';
import { formatCount, formatDate, STATUS_LABEL } from '../model/format.ts';
import { RESULT_HASH } from '../model/route.ts';
import { searchIncidents } from '../model/search.ts';
import type { Saved } from '../model/storage.ts';
import type { SiteCount, SiteIncident } from '../model/types.ts';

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
 * 一覧に出す件数は 1 つにする（詳しい内訳は公表文で見る）。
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
      <h1>使っているサービスを選んでください</h1>
      <p className="lead">漏洩が公表されたサービスの中から、登録しているものを選びます。選ぶほど、まとめて知られる情報が分かります。</p>

      <div className="picker-tools">
        <div className="search-field">
          <label htmlFor={inputId} className="field-label">
            サービス名・会社名で探す
          </label>
          <input
            id={inputId}
            type="search"
            className="text-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ひらがなの読みでも探せます"
            autoComplete="off"
          />
        </div>
        <fieldset className="radio-group">
          <legend className="visually-hidden">並び順</legend>
          <label className="radio">
            <input type="radio" name="order" checked={order === 'recent'} onChange={() => setOrder('recent')} />
            公表が新しい順
          </label>
          <label className="radio">
            <input type="radio" name="order" checked={order === 'size'} onChange={() => setOrder('size')} />
            件数が多い順
          </label>
        </fieldset>
      </div>

      <p className="list-count" aria-live="polite">
        {query ? `「${query}」に当てはまる事案 ${shown.length}件` : `公開中の事案 ${incidents.length}件`}
      </p>

      {shown.length ? (
        <ul className="incident-list">
          {shown.map((inc) => {
            const on = picked.has(inc.id);
            const count = mainCount(inc);
            return (
              <li key={inc.id}>
                <label className={`incident-row${on ? ' is-on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(inc.id)} />
                  <span className="incident-body">
                    <span className="incident-name">
                      {inc.service_name}
                      {tags[inc.id] && <span className="incident-tag">（{tags[inc.id]}）</span>}
                    </span>
                    <span className="incident-org">{inc.organization}</span>
                    <span className="incident-meta">
                      <span>{formatDate(inc.first_published_at)} 公表</span>
                      {inc.last_published_at.slice(0, 10) !== inc.first_published_at.slice(0, 10) && (
                        <span>続報 {monthDay(inc.last_published_at)}</span>
                      )}
                      {count && <span>{formatCount({ ...count, scope: undefined })}</span>}
                      <span className={`status status-${inc.status}`}>{STATUS_LABEL[inc.status]}</span>
                      {!inc.reviewed && <span className="status">未確認</span>}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">{incidents.length === 0 ? '公開できる事案はまだありません。' : '当てはまるサービスはありません。'}</p>
      )}

      <div className="action-bar">
        <div className="action-bar-inner">
          <p className="action-summary">
            <strong className="action-count">{selected.length}つ</strong> 選択中
            <span className="action-names">{selected.map((i) => i.service_name).join('、')}</span>
          </p>
          {selected.length > 0 && (
            <div className="action-buttons">
              <ClearSelection count={selected.length} onChange={onChange} />
              <a className="button button-primary" href={RESULT_HASH}>
                結果を見る
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
