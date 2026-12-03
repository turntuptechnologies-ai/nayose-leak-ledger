import { useEffect, useMemo, useState } from 'react';
import { Picker } from './components/Picker.tsx';
import { Results } from './components/Results.tsx';
import { Scenarios } from './components/Scenarios.tsx';
import { Selected } from './components/Selected.tsx';
import { useRoute } from './model/route.ts';
import { compute } from './model/nayose.ts';
import { formatDate } from './model/format.ts';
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

  const byId = useMemo(() => new Map((data?.incidents ?? []).map((i) => [i.id, i])), [data]);
  // 保存していた id のうち、いまのデータにないもの（取り下げ・改番）は無視する
  const selected = useMemo(
    () => saved.picked.map((id) => byId.get(id)).filter((i): i is SiteIncident => !!i),
    [saved.picked, byId],
  );
  const result = useMemo(
    () => compute(selected, saved.labels, { weak: saved.weak, confirmedOnly: saved.confirmedOnly }),
    [selected, saved.labels, saved.weak, saved.confirmedOnly],
  );

  const update = (patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch }));

  return (
    <div className="page">
      <header className="site-header">
        <div>
          <p className="eyebrow">NAYOSE LEAK LEDGER</p>
          <h1>名寄せシミュレーター</h1>
          <p className="lead">
            使っているサービスを選ぶと、漏洩した情報を突き合わせたときに、あなたについて何がまとめて知られるかを表示します。
          </p>
        </div>
        <ol className="steps" aria-label="手順">
          <li aria-current={route === 'pick' ? 'step' : undefined}>
            <span className="step-no">1</span>選ぶ
          </li>
          <li aria-current={route === 'result' ? 'step' : undefined}>
            <span className="step-no">2</span>結果を見る
          </li>
        </ol>
        <p className="notice">
          選択内容はこのブラウザの中だけで計算し、外部に送信しません。数字と項目は各社の公表に基づきます。
          {data && <> データの最終更新: {formatDate(data.generated_at)}</>}
        </p>
      </header>

      {data?.source === 'sample' && (
        <p className="banner" role="status">
          いま表示しているのは動作確認用の<strong>架空のサンプル</strong>です。実在の会社・サービスではありません。
        </p>
      )}
      {loadError && (
        <p className="banner banner-error" role="alert">
          データを読み込めませんでした。時間をおいて再読み込みしてください。
        </p>
      )}

      {data && route === 'pick' && <Picker incidents={data.incidents} saved={saved} onChange={update} />}

      {data && route === 'result' && (
        <div className="result-screen">
          <Selected selected={selected} saved={saved} onChange={update} />
          <div className="layout">
            <Results
              result={result}
              byId={byId}
              vocab={data.vocab}
              selectedCount={selected.length}
              weak={saved.weak}
              confirmedOnly={saved.confirmedOnly}
              onToggleWeak={() => update({ weak: !saved.weak })}
              onToggleConfirmedOnly={() => update({ confirmedOnly: !saved.confirmedOnly })}
            />
            <Scenarios result={result} byId={byId} vocab={data.vocab} />
          </div>
        </div>
      )}

      <footer className="site-footer">
        <p>
          ここでの「まとめられる」は、漏洩した情報どうしを共通の連絡先などで突き合わせれば同じ人のものと見なせる、という意味です。
          実際に悪用されたかどうかを示すものではありません。
        </p>
        <p>
          選んだサービスと連絡先の使い分けは、次に開いたときのためにこのブラウザ（localStorage）にだけ保存します。
          <button
            type="button"
            className="link-button"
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
      </footer>
    </div>
  );
}
