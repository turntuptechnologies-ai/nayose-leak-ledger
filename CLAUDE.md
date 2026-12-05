# nayose-leak-ledger

使っているサービスを選ぶと、漏洩した情報を突き合わせたときに何がまとめて知られるか（名寄せ）を表示する静的サイト（public）。
Vite + React + TypeScript。計算はすべてブラウザの中で行い、外部への送信・アクセス解析・外部フォントは入れない。

データは private リポジトリ `leak-ledger` にある。このリポジトリにはデータを置かず、Actions が `leak-ledger` から
画面用の `public/data/incidents.json` を生成して Pages の成果物にだけ入れる（原文の引用 `source_text` は出さない）。

## 進め方

- 変更は必ず **Issue → ブランチ → PR → squash merge** の順で行う。`main` へ直接 push しない（ruleset で禁止している）。
- ブランチ名は `<type>/<Issue番号>-<短い説明>`（例: `fix/12-graph-label`）。
- コミットと PR タイトルは Conventional Commits（`feat:` `fix:` `chore:` など）。Issue・PR は日本語で書く。
- PR 本文に `Closes #<番号>` を書く。CI の `build`（型チェック・テスト・ビルド）が通らないとマージできない。
- マージすると GitHub Actions が GitHub Pages に公開する。
- 公開リポジトリなので、実在の事案データ・原文・private リポジトリの中身をコミットしない。テスト用のデータは架空のものだけ。

## コマンド

```sh
mise exec pnpm@10.33.0 -- pnpm install
pnpm data        # public/data/incidents.json を用意する（既定は fixtures の架空サンプル）
pnpm dev
pnpm typecheck
pnpm test
pnpm build
```

- パッケージマネージャーは pnpm。npm / yarn は使わない。
- `pnpm-workspace.yaml` の `minimumReleaseAge`（3日）と `onlyBuiltDependencies`（空）はサプライチェーン対策。

## 構成

- `src/model/nayose.ts` 名寄せの計算（突合キーでエッジ → Union-Find で連結成分 → 項目の和集合と悪用シナリオ）。`nayose.test.ts` でテストする。
- `src/rules/join_keys.json` 突合キー（強い / 弱い、連絡先ラベルを見るか）。`src/rules/scenarios.json` 悪用シナリオの成立条件。
- `src/model/types.ts` 画面用データ（incidents.json）の形。`scripts/build-data.ts` が作る。
- `src/model/storage.ts` 選択と連絡先ラベルを sessionStorage にだけ保存する（タブを閉じると消える）。localStorage は使わない（閉じても残り、同じオリジン＝組織の Pages 全体で共有されるため）。以前の localStorage の分は読み込み時に消す。
- `src/components/` 画面。「選ぶ」画面（Picker）と「結果」画面（Selected / Results / GraphDialog・Graph / Scenarios）の 2 つ。
- `src/model/route.ts` 画面の切り替え。URL の `#/result` で結果画面、それ以外は選ぶ画面（ブラウザの戻るが効く）。
- `fixtures/sample-incidents.json` 架空のサンプル。項目コードは leak-ledger の語彙と同じ。
- `scripts/og/` OGP 画像。`og.svg` を直したら `OG_FONT_DIR=<Noto Sans JP の OTF を置いた場所> pnpm og` で `public/og.png` を作り直す（フォントはコミットしない）。

## 公開の流れ

- `pages.yml` が、main への push・手動実行・leak-ledger からの `workflow_dispatch` で動く。
- GitHub App（Secrets `LEDGER_APP_ID` / `LEDGER_APP_PRIVATE_KEY`）があれば、leak-ledger を読み取り専用で `ledger/` に checkout し、
  `LEDGER_DIR=ledger pnpm data` で生成してから公開する。App が無い間と PR のビルドは架空のサンプルで作る（画面にその旨が出る）。
- App に要る権限: Contents 読み取り（leak-ledger を読む）、Actions 読み書き（leak-ledger からこのリポジトリの `pages.yml` を起動する）。
  App は両方のリポジトリに入れ、両方の Secrets に同じ値を置く。
- `scripts/lib/ledger.ts` が leak-ledger の形から画面用の形に変換する。原文の引用・スナップショット・Issue 番号は出さない（`ledger.test.ts` で確認）。

## 計算の決まり

- 2 つの事案が同じ突合キーを漏洩し、ラベルを見るキーなら利用者のラベルも同じとき、線を張る。強いキーでつながった組には弱いキーを重ねない。
- 既定は「漏洩のおそれ」も含めた最悪ケース。切り替えで「漏洩確認」の項目だけにできる。「漏洩なしと判明」の項目は常に除く。
- 連絡先ラベルの既定は全サービス同じ（最悪ケース）。実際のアドレスや番号は入力させない。
