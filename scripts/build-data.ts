// 画面が読む public/data/incidents.json を用意する。
//   LEDGER_DIR が leak-ledger の checkout を指していれば、そのデータから生成する（CI の本番公開）。
//   無ければ fixtures/sample-incidents.json の架空サンプルを置く（手元と PR のビルド）。
//   LEDGER_UPDATED_AT（ISO 8601）があれば、画面の「データの最終更新」に使う。
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildSiteData, type LedgerIncident, type LedgerVocab } from './lib/ledger.ts';

const ROOT = resolve(import.meta.dirname, '..');
const outDir = join(ROOT, 'public', 'data');
const out = join(outDir, 'incidents.json');
mkdirSync(outDir, { recursive: true });

const ledgerDir = process.env.LEDGER_DIR;
if (!ledgerDir) {
  copyFileSync(join(ROOT, 'fixtures', 'sample-incidents.json'), out);
  console.log('LEDGER_DIR が無いので、架空のサンプルを public/data/incidents.json に置きました');
  process.exit(0);
}

const ledger = resolve(ledgerDir);
const read = <T>(p: string) => JSON.parse(readFileSync(p, 'utf8')) as T;
const incidentsDir = join(ledger, 'data', 'incidents');
let files: string[] = [];
try {
  files = readdirSync(incidentsDir).filter((f) => f.endsWith('.json')).sort();
} catch {
  // 事案がまだ 1 件も無い（ディレクトリが無い）
}
const incidents = files.map((f) => read<LedgerIncident>(join(incidentsDir, f)));
const vocab = read<LedgerVocab>(join(ledger, 'schema', 'vocab', 'data_items.json'));
const generatedAt = process.env.LEDGER_UPDATED_AT || new Date().toISOString();

writeFileSync(out, `${JSON.stringify(buildSiteData(incidents, vocab, generatedAt))}\n`, 'utf8');
console.log(`leak-ledger の事案 ${incidents.length} 件から public/data/incidents.json を作りました`);
