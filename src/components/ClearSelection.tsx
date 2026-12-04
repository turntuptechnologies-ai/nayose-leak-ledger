import type { Saved } from '../model/storage.ts';

interface Props {
  count: number;
  onChange: (patch: Partial<Saved>) => void;
}

/** 選んだサービスと連絡先の使い分けをまとめて外す。「漏洩確認の項目だけ」の切り替えは残す。 */
export function ClearSelection({ count, onChange }: Props) {
  if (count === 0) return null;
  return (
    <button
      type="button"
      className="text-button"
      onClick={() => {
        if (window.confirm(`選んだ ${count} つのサービスをすべて外しますか？`)) {
          onChange({ picked: [], labels: {}, labelCounts: {} });
        }
      }}
    >
      選択をすべて外す
    </button>
  );
}
