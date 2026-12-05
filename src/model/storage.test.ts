import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { EMPTY, load, save } from './storage.ts';

class MemoryStorage {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

const KEY = 'nayose-leak-ledger:v1';
let local: MemoryStorage;
let session: MemoryStorage;

beforeEach(() => {
  local = new MemoryStorage();
  session = new MemoryStorage();
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
});
afterEach(() => vi.unstubAllGlobals());

describe('storage', () => {
  test('sessionStorage にだけ保存し、localStorage には書かない', () => {
    const s = { ...EMPTY, picked: ['a', 'b'] };
    save(s);
    expect(session.getItem(KEY)).toBe(JSON.stringify(s));
    expect(local.data.size).toBe(0);
    expect(load().picked).toEqual(['a', 'b']);
  });

  test('以前 localStorage に保存した分は読まずに消す', () => {
    local.setItem(KEY, JSON.stringify({ ...EMPTY, picked: ['old'] }));
    expect(load()).toEqual(EMPTY);
    expect(local.getItem(KEY)).toBeNull();
  });

  test('壊れた値は空として扱う', () => {
    session.setItem(KEY, '{');
    expect(load()).toEqual(EMPTY);
  });
});
