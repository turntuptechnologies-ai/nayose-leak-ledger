import { describe, expect, test } from 'vitest';
import { graphSize } from './Graph.tsx';
import { linkKeys } from './Results.tsx';

describe('graphSize', () => {
  test('選んだ数が多いほど広く描く（縮めない）', () => {
    const small = graphSize(3, 200);
    const large = graphSize(10, 200);
    expect(large.w).toBeGreaterThan(small.w);
    expect(small.w).toBeGreaterThanOrEqual(560);
    expect(graphSize(40, 300).w).toBeLessThanOrEqual(1600);
  });
});

describe('linkKeys', () => {
  test('同じ共通点は一度だけ並べ、弱い手がかりはそうと書く', () => {
    const email = { id: 'email', name: 'メールアドレス', labelName: 'メールA' };
    const phone = { id: 'phone', name: '電話番号', labelName: '電話1' };
    const nameAddr = { id: 'name_address', name: '氏名・住所' };
    expect(
      linkKeys([
        { a: 'a', b: 'b', keys: [email], weak: false },
        { a: 'a', b: 'c', keys: [email, phone], weak: false },
        { a: 'c', b: 'd', keys: [nameAddr], weak: true },
      ]),
    ).toBe('同じメールA・同じ電話1・氏名・住所の一致（弱い手がかり）');
  });
});
