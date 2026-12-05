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
            計算と保存はこのブラウザの中だけで行い、外部には送信しません。
            <button
              type="button"
              className="text-button footer-clear"
              onClick={() => {
                clear();
                setSaved(EMPTY);
              }}
            >
              保存した選択を消す
            </button>
          </p>
          <div className="footer-bottom">
            <p className="copyright">© 2026 Turnt Up Technologies, Inc.</p>
            <a className="footer-github" href={REPO_URL} aria-label="ソースコード（GitHub）" title="ソースコード（GitHub）">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                <path d="M12 1C5.923 1 1 5.923 1 12c0 4.867 3.149 8.979 7.521 10.436.55.096.756-.233.756-.522 0-.262-.013-1.128-.013-2.049-2.764.509-3.479-.674-3.699-1.292-.124-.317-.66-1.293-1.127-1.554-.385-.207-.936-.715-.014-.729.866-.014 1.485.797 1.691 1.128.99 1.663 2.571 1.196 3.204.907.096-.715.385-1.196.701-1.471-2.448-.275-5.005-1.224-5.005-5.432 0-1.196.426-2.186 1.128-2.956-.111-.275-.496-1.402.11-2.915 0 0 .921-.288 3.024 1.128a10.193 10.193 0 0 1 2.75-.371c.936 0 1.871.123 2.75.371 2.104-1.43 3.025-1.128 3.025-1.128.605 1.513.221 2.64.111 2.915.701.77 1.127 1.747 1.127 2.956 0 4.222-2.571 5.157-5.019 5.432.399.344.743 1.004.743 2.035 0 1.471-.014 2.654-.014 3.025 0 .289.206.632.756.522C19.851 20.979 23 16.854 23 12c0-6.077-4.922-11-11-11Z" />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
