import { useEffect, useMemo, useState } from 'react';
import { Picker } from './components/Picker.tsx';
import { Results, Summary } from './components/Results.tsx';
import { Scenarios } from './components/Scenarios.tsx';
import { Selected } from './components/Selected.tsx';
import { PICK_HASH, useRoute } from './model/route.ts';
import { compute } from './model/nayose.ts';
import { causeTags, formatDate } from './model/format.ts';
import { type Saved, clear, EMPTY, load, save } from './model/storage.ts';
import type { SiteData, SiteIncident } from './model/types.ts';

const REPO_URL = 'https://github.com/turntuptechnologies-ai/nayose-leak-ledger';

export default function App() {
  const [data, setData] = useState<SiteData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [saved, setSaved] = useState<Saved>(load);
  const route = useRoute();

  useEffect(() => {
    fetch('./data/incidents.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? (r.json() as Promise<SiteData>) : Promise.reject(new Error(String(r.status)))))
      .then(setData)
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => save(saved), [saved]);

  const tags = useMemo(() => causeTags(data?.incidents ?? []), [data]);
  const byId = useMemo(() => new Map((data?.incidents ?? []).map((i) => [i.id, i])), [data]);
  // 保存していた id のうち、いまのデータにないもの（取り下げ・改番）は無視する
  const selected = useMemo(
    () => saved.picked.map((id) => byId.get(id)).filter((i): i is SiteIncident => !!i),
    [saved.picked, byId],
  );
  const result = useMemo(
    () => compute(selected, saved.labels, { weak: true, confirmedOnly: saved.confirmedOnly }),
    [selected, saved.labels, saved.confirmedOnly],
  );

  const update = (patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch }));

  return (
    <>
      <a className="skip-link" href="#main">本文へ移動</a>
      <header className="site-header">
        <div className="container">
          <a className="site-title" href={PICK_HASH}>
            個人情報漏洩名寄せシミュレーター
          </a>
          <ol className="steps" aria-label="手順">
            <li aria-current={route === 'pick' ? 'step' : undefined}>
              <span className="step-no">1</span>選ぶ
            </li>
            <li aria-current={route === 'result' ? 'step' : undefined}>
              <span className="step-no">2</span>結果を見る
            </li>
          </ol>
        </div>
      </header>

      <main id="main" className={`container page-main${route === 'pick' ? ' has-action-bar' : ''}`}>
        {data?.source === 'sample' && (
          <div className="notice notice-warning" role="status">
            <p>
              いま表示しているのは動作確認用の<strong>架空のサンプル</strong>です。実在の会社・サービスではありません。
            </p>
          </div>
        )}
        {loadError && (
          <div className="notice notice-error" role="alert">
            <p>データを読み込めませんでした。時間をおいて再読み込みしてください。</p>
          </div>
        )}

        {data && route === 'pick' && <Picker incidents={data.incidents} tags={tags} saved={saved} onChange={update} />}

        {data && route === 'result' && (
          <>
            <div className="result-layout">
              <div className="result-main">
                <Summary result={result} byId={byId} selectedCount={selected.length} />
                <Results
                  result={result}
                  byId={byId}
                  vocab={data.vocab}
                  selectedCount={selected.length}
                  confirmedOnly={saved.confirmedOnly}
                  onToggleConfirmedOnly={() => update({ confirmedOnly: !saved.confirmedOnly })}
                />
                {selected.length > 0 && <Scenarios result={result} byId={byId} vocab={data.vocab} />}
              </div>
              <Selected selected={selected} tags={tags} saved={saved} onChange={update} />
            </div>
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>
            各社の公表に基づいています{data && <>（{formatDate(data.generated_at)} 更新）</>}。実際に悪用されたかどうかは示しません。
          </p>
          <p>
            計算と保存はこのブラウザの中だけで行い、外部には送信しません。{' '}
            <button
              type="button"
              className="text-button"
              onClick={() => {
                clear();
                setSaved(EMPTY);
              }}
            >
              保存した選択を消す
            </button>
          </p>
          <p>
            <a href={REPO_URL}>ソースコード（GitHub）</a>
          </p>
        </div>
      </footer>
    </>
  );
}
