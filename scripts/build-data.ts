// 画面が読む public/data/incidents.json を用意する。
// いまは架空のサンプル（fixtures/sample-incidents.json）を置くだけ。leak-ledger からの生成は Issue #2 で足す。
import { copyFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const out = join(ROOT, 'public', 'data', 'incidents.json');
mkdirSync(join(ROOT, 'public', 'data'), { recursive: true });
copyFileSync(join(ROOT, 'fixtures', 'sample-incidents.json'), out);
console.log('架空のサンプルを public/data/incidents.json に置きました');
