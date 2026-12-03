import { describe, expect, it } from 'vitest';
import { compute, labelKindsOf, labelName, type Options } from './nayose.ts';
import { searchIncidents } from './search.ts';
import type { SiteIncident, Status } from './types.ts';

const inc = (id: string, codes: string[], status: Status = 'confirmed', extra: Partial<SiteIncident> = {}): SiteIncident => ({
  id,
  service_name: id,
  organization: `${id}社`,
  aliases: [],
  status,
  counts: [],
  data_items: codes.map((code) => ({ code, status })),
  first_published_at: '2026-01-01',
  last_published_at: '2026-01-01',
  disclosures: [],
  reviewed: false,
  ...extra,
});

// 仕様の計算例: カーシェア(メール・電話)、メールサービス(メール)、宅配(電話)。いずれも架空
const carshare = inc('carshare', ['name', 'address', 'birth_date', 'phone', 'email', 'drivers_license', 'id_document'], 'suspected');
const mail = inc('mail', ['email']);
const delivery = inc('delivery', ['name', 'address', 'phone']);
const electronics = inc('electronics', ['login_id', 'password_encrypted']);

const worst: Options = { weak: true, confirmedOnly: false };

describe('compute', () => {
  it('共通キーのない事案どうしも、間の事案を介して 1 つにまとまる', () => {
    const r = compute([carshare, mail, delivery], {}, worst);
    expect(r.groups).toHaveLength(1);
    const g = r.groups[0];
    expect(g.members).toEqual(['carshare', 'mail', 'delivery']);
    expect(g.indirect).toBe(true);
    expect(g.edges.map((e) => [e.a, e.b, e.keys.map((k) => k.labelName)])).toEqual([
      ['carshare', 'mail', ['メールA']],
      ['carshare', 'delivery', ['電話1']],
    ]);
    // メールサービスと宅配は直接つながらない（氏名+住所の弱い連結はカーシェアとの間だけで、強い連結があるので重ねない）
    expect(r.edges.some((e) => e.a === 'mail' && e.b === 'delivery')).toBe(false);
  });

  it('ラベルを変えると、そのキーではつながらない', () => {
    const r = compute([carshare, mail, delivery], { mail: { email: 1 } }, worst);
    expect(r.groups[0].members).toEqual(['carshare', 'delivery']);
    expect(r.singles.map((s) => s.members)).toEqual([['mail']]);
  });

  it('弱い手がかりはオフにすると使わない', () => {
    const a = inc('a', ['name', 'birth_date']);
    const b = inc('b', ['name', 'birth_date', 'email']);
    expect(compute([a, b], {}, worst).edges).toEqual([
      { a: 'a', b: 'b', keys: [{ id: 'name_birth', name: '氏名+生年月日', labelName: undefined }], weak: true },
    ]);
    expect(compute([a, b], {}, { ...worst, weak: false }).groups).toEqual([]);
  });

  it('氏名+住所は住所のラベルが同じときだけ', () => {
    const a = inc('a', ['name', 'address']);
    const b = inc('b', ['name', 'address']);
    expect(compute([a, b], {}, worst).groups).toHaveLength(1);
    expect(compute([a, b], { b: { address: 1 } }, worst).groups).toHaveLength(0);
  });

  it('「漏洩確認だけ」では、おそれの項目を使わない', () => {
    const r = compute([carshare, mail], {}, { ...worst, confirmedOnly: true });
    expect(r.groups).toEqual([]);
    expect(r.singles.find((s) => s.members[0] === 'carshare')!.items).toEqual([]);
  });

  it('漏洩なしと判明した項目は使わない', () => {
    const x = inc('x', ['email'], 'not_leaked');
    expect(compute([x, mail], {}, worst).groups).toEqual([]);
  });

  it('揃った項目に出どころを付け、悪用シナリオをかたまり単位で判定する', () => {
    const r = compute([carshare, mail, electronics], {}, worst);
    const g = r.groups[0];
    expect(g.items.find((i) => i.code === 'email')!.sources).toEqual(['carshare', 'mail']);
    expect(g.scenarios.map((s) => s.scenario.id)).toEqual(['phishing', 'identity_document']);
    // 家電ECは login_id で誰ともつながらないので単独。単独でもパスワードのシナリオは成立する
    const single = r.singles.find((s) => s.members[0] === 'electronics')!;
    expect(single.scenarios.map((s) => s.scenario.id)).toEqual(['credential_reuse']);
  });

  it('メールでつながればパスワードのシナリオがかたまり全体に広がる', () => {
    const shop = inc('shop', ['email', 'password_hash']);
    const r = compute([mail, shop], {}, worst);
    expect(r.groups[0].scenarios.map((s) => s.scenario.id)).toEqual(['credential_reuse']);
  });

  it('componentOf は groups の後に singles が続く番号', () => {
    const r = compute([mail, electronics, carshare], {}, worst);
    expect(r.componentOf).toEqual({ mail: 0, carshare: 0, electronics: 1 });
  });
});

describe('labelName / labelKindsOf', () => {
  it('メールは英字、電話は数字', () => {
    expect(labelName('email', 0)).toBe('メールA');
    expect(labelName('email', 2)).toBe('メールC');
    expect(labelName('phone', 1)).toBe('電話2');
  });

  it('漏洩した項目に応じてラベルの種別を出す', () => {
    expect(labelKindsOf(carshare)).toEqual(['email', 'phone', 'address']);
    expect(labelKindsOf(electronics)).toEqual(['login_id']);
  });
});

describe('searchIncidents', () => {
  const list = [
    inc('restaurant', [], 'confirmed', { service_name: '焼肉キングダム(架空)', organization: 'サンプルフーズ', aliases: ['やきにくきんぐだむ'] }),
    inc('mailsys', [], 'confirmed', { service_name: 'XYZ メール(架空)', organization: 'サンプル通信', aliases: ['xyz', 'エックスワイゼット'] }),
  ];
  it('ひらがな・カタカナ・全角を同一視する', () => {
    expect(searchIncidents(list, 'キング').map((i) => i.id)).toEqual(['restaurant']);
    expect(searchIncidents(list, 'ＸＹＺ').map((i) => i.id)).toEqual(['mailsys']);
    expect(searchIncidents(list, 'えっくすわいぜっと').map((i) => i.id)).toEqual(['mailsys']);
  });
  it('空なら全件', () => {
    expect(searchIncidents(list, '  ')).toHaveLength(2);
  });
});
