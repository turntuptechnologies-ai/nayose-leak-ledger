import { useRef } from 'react';
import type { Result } from '../model/nayose.ts';
import type { SiteIncident } from '../model/types.ts';
import { Graph } from './Graph.tsx';

function GraphIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <circle cx="5" cy="12" r="2.5" />
      <circle cx="19" cy="5" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="M7.3 11 16.7 6M7.3 13l9.4 5" />
    </svg>
  );
}

/** 「つながりの図を見る」ボタンと、図を大きく出すモーダル（<dialog>。Esc・閉じる・背景のクリックで閉じる） */
export function GraphDialog({ result, byId }: { result: Result; byId: Map<string, SiteIncident> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const name = (id: string) => byId.get(id)?.service_name ?? id;
  const close = () => ref.current?.close();

  return (
    <>
      <button type="button" className="button button-secondary graph-open" onClick={() => ref.current?.showModal()}>
        <GraphIcon />
        つながりの図を見る
      </button>
      <dialog
        ref={ref}
        className="graph-dialog"
        aria-labelledby="graph-title"
        onClick={(e) => {
          // 背景（dialog 自身）を押したときだけ閉じる
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="graph-dialog-inner">
          <div className="graph-dialog-head">
            <h2 id="graph-title">つながりの図</h2>
            <button type="button" className="icon-button" aria-label="閉じる" title="閉じる" onClick={close}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <p className="graph-legend">
            線は同じ連絡先などでつながったもの、色はつながったまとまりごとです。
            {result.edges.some((e) => e.weak) && '破線は、氏名と住所・生年月日の一致だけでつながったもの（別人の可能性もある弱い手がかり）です。'}
          </p>
          <div className="graph-frame">
            <Graph result={result} byId={byId} />
          </div>
          {result.groups
            .filter((g) => g.indirect)
            .map((g) => (
              <p key={g.members.join('|')} className="link-note">
                {g.members.map(name).join('、')}は、間のサービスをたどると一人分にまとまります。
              </p>
            ))}
        </div>
      </dialog>
    </>
  );
}
