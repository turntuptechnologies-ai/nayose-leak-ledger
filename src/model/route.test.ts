import { describe, expect, it } from 'vitest';
import { PICK_HASH, RESULT_HASH, routeOf } from './route.ts';

describe('routeOf', () => {
  it('#/result だけを結果画面にする', () => {
    expect(routeOf(RESULT_HASH)).toBe('result');
  });

  it('それ以外（空・#/・知らない値）は選ぶ画面にする', () => {
    expect(routeOf('')).toBe('pick');
    expect(routeOf(PICK_HASH)).toBe('pick');
    expect(routeOf('#/unknown')).toBe('pick');
  });
});
