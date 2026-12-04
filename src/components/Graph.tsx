import type { Result } from '../model/nayose.ts';
import type { SiteIncident } from '../model/types.ts';

// つながった範囲ごとの色。隣り合う色は明るさも変えて、色だけに頼らず見分けられるようにする
const COLORS = ['#0017C1', '#AC3E00', '#197A4B', '#5C10BE', '#4D4D4D', '#A90000', '#00428C', '#6E5600'];

const MAX_CHARS = 18;
const NODE_FONT = 16;
const EDGE_FONT = 14;

const shorten = (s: string) => (s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS - 1)}…` : s);
const nodeWidth = (label: string) => label.length * NODE_FONT + 28;

/** 図の大きさ。選んだ数とサービス名の長さに応じて広げ、縮めずに描く */
export function graphSize(count: number, widest: number): { w: number; h: number } {
  const w = Math.round(Math.min(1600, Math.max(560, 130 * count + widest)));
  const h = Math.round(Math.max(320, w * 0.55));
  return { w, h };
}

/** 事案を楕円上に並べ、共通の突合キーを線で結ぶ。強い連結は実線、弱い連結は破線 */
export function Graph({ result, byId }: { result: Result; byId: Map<string, SiteIncident> }) {
  const ids = [...result.groups, ...result.singles].flatMap((g) => g.members);
  const n = ids.length;
  const labelOf = (id: string) => shorten(byId.get(id)?.service_name ?? id);
  const widest = Math.max(0, ...ids.map((id) => nodeWidth(labelOf(id))));
  const { w: W, h: H } = graphSize(n, widest);
  const RX = Math.max(0, W / 2 - widest / 2 - 8);
  const RY = H / 2 - 36;
  const pos = new Map(
    ids.map((id, i) => {
      if (n === 1) return [id, { x: W / 2, y: H / 2 }];
      const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return [id, { x: W / 2 + RX * Math.cos(t), y: H / 2 + RY * Math.sin(t) }];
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
              stroke={e.weak ? '#767676' : '#1A1A1A'}
              strokeWidth={2.5}
              strokeDasharray={e.weak ? '6 5' : undefined}
            />
          );
        })}
        {result.edges.map((e) => {
          const p = pos.get(e.a)!;
          const q = pos.get(e.b)!;
          const text = e.keys.map((k) => k.labelName ?? k.name).join('・');
          const w = text.length * EDGE_FONT + 16;
          const x = (p.x + q.x) / 2;
          const y = (p.y + q.y) / 2;
          return (
            <g key={`t-${e.a}|${e.b}`}>
              <rect x={x - w / 2} y={y - 13} width={w} height={26} rx={6} fill="#FFFFFF" stroke="#CCCCCC" />
              <text x={x} y={y + 5} textAnchor="middle" fontSize={EDGE_FONT} fill="#1A1A1A">
                {text}
              </text>
            </g>
          );
        })}
        {ids.map((id) => {
          const p = pos.get(id)!;
          const full = byId.get(id)?.service_name ?? id;
          const label = labelOf(id);
          const w = nodeWidth(label);
          return (
            <g key={`n-${id}`}>
              <title>{full}</title>
              <rect x={p.x - w / 2} y={p.y - 20} width={w} height={40} rx={20} fill="#FFFFFF" stroke={color(id)} strokeWidth={2.5} />
              <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize={NODE_FONT} fontWeight={700} fill={color(id)}>
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
