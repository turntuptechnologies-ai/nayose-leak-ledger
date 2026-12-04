import type { Result, Scenario } from '../model/nayose.ts';
import type { SiteIncident, VocabEntry } from '../model/types.ts';

/** 成立条件を「メールアドレス ＋ 氏名 ＋ 住所または電話番号」の形にする */
export function needsText(s: Scenario, vocab: Record<string, VocabEntry>): string {
  const label = (c: string) => vocab[c]?.label ?? c;
  return s.all
    .map((alts) => {
      // 親コードと子コードが両方並ぶと冗長なので、親があれば子は省く
      const shown = alts.filter((c) => !(vocab[c]?.parent && alts.includes(vocab[c].parent!)));
      return shown.map(label).join('または');
    })
    .join(' ＋ ');
}

export function Scenarios({ result, byId, vocab }: { result: Result; byId: Map<string, SiteIncident>; vocab: Record<string, VocabEntry> }) {
  const all = [...result.groups, ...result.singles].flatMap((g) => g.scenarios.map((s) => ({ ...s, key: `${g.members.join('|')}:${s.scenario.id}` })));
  const name = (id: string) => byId.get(id)?.service_name ?? id;
  if (all.length === 0) return null;
  return (
    <section aria-labelledby="scenarios-title">
      <h2 id="scenarios-title">起こりうること</h2>
      <ul className="scenarios">
        {all.map((s) => (
          <li key={s.key} className="scenario">
            <p className="scenario-title">{s.scenario.title}</p>
            <p className="scenario-body">{s.scenario.body}</p>
            <p className="scenario-needs">{needsText(s.scenario, vocab)}</p>
            <p className="scenario-where">出どころ: {s.where.map(name).join('、')}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
