import type { Result } from '../model/nayose.ts';
import type { SiteIncident } from '../model/types.ts';

// つながった範囲ごとの色。隣り合う色は明るさも変えて、色だけに頼らず見分けられるようにする
const COLORS = ['#2457D6', '#B45309', '#0F766E', '#7C3AED', '#374151', '#9D174D', '#1E3A8A', '#4D7C0F'];

const W = 480;
const H = 300;
const RX = 165;
const RY = 105;
const MAX_CHARS = 9;

const shorten = (s: string) => (s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS - 1)}…` : s);
const nodeWidth = (label: string) => label.length * 12.5 + 16;

/** 事案を楕円上に並べ、共通の突合キーを線で結ぶ。強い連結は実線、弱い連結は破線 */
export function Graph({ result, byId }: { result: Result; byId: Map<string, SiteIncident> }) {
  const ids = [...result.groups, ...result.singles].flatMap((g) => g.members);
  const n = ids.length;
  const pos = new Map(
    ids.map((id, i) => {
      if (n === 1) return [id, { x: W / 2, y: H / 2 }];
      const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
      // 枠が図の端で切れないよう、横位置を枠の半分の幅だけ内側に収める
      const half = nodeWidth(shorten(byId.get(id)?.service_name ?? id)) / 2 + 4;
      const x = Math.min(W - half, Math.max(half, W / 2 + RX * Math.cos(t)));
      return [id, { x, y: H / 2 + RY * Math.sin(t) }];
    }),
  );
  const color = (id: string) => COLORS[(result.componentOf[id] ?? 0) % COLORS.length];
  const summary = result.edges.length
    ? `${n} 件のサービスと ${result.edges.length} 本のつながりの図`
    : `${n} 件のサービス。つながりはありません`;

  return (
    <div className="graph-scroll">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={summary} className="graph">
        {result.edges.map((e) => {
          const p = pos.get(e.a)!;
          const q = pos.get(e.b)!;
          return (
            <line
              key={`l-${e.a}|${e.b}`}
              x1={p.x}
              y1={p.y}
              x2={q.x}
              y2={q.y}
              stroke={e.weak ? '#8A909B' : '#16181D'}
              strokeWidth={2.5}
              strokeDasharray={e.weak ? '6 5' : undefined}
            />
          );
        })}
        {result.edges.map((e) => {
          const p = pos.get(e.a)!;
          const q = pos.get(e.b)!;
          const text = e.keys.map((k) => k.labelName ?? k.name).join('・');
          const w = text.length * 11 + 10;
          const x = (p.x + q.x) / 2;
          const y = (p.y + q.y) / 2;
          return (
            <g key={`t-${e.a}|${e.b}`}>
              <rect x={x - w / 2} y={y - 10} width={w} height={20} rx={4} fill="#FFFFFF" stroke="#D9DCE1" />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="#16181D">
                {text}
              </text>
            </g>
          );
        })}
        {ids.map((id) => {
          const p = pos.get(id)!;
          const full = byId.get(id)?.service_name ?? id;
          const label = shorten(full);
          const w = nodeWidth(label);
          return (
            <g key={`n-${id}`}>
              <title>{full}</title>
              <rect x={p.x - w / 2} y={p.y - 14} width={w} height={28} rx={8} fill="#FFFFFF" stroke={color(id)} strokeWidth={2.5} />
              <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#16181D">
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
