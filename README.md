# 個人情報漏洩名寄せシミュレーター（nayose-leak-ledger）

使っているサービスを選ぶと、そのサービスの漏洩した情報を突き合わせたときに、あなたについて何がまとめて知られるかを表示します。

公開ページ: https://turntuptechnologies-ai.github.io/nayose-leak-ledger/

- 計算はすべてブラウザの中で行います。選んだサービスや連絡先の使い分けを外部に送ることはありません（選んだ内容はそのタブの sessionStorage にだけ置き、タブを閉じると消えます）。
- 漏洩どうしは、共通のメールアドレスや電話番号などの「突合キー」でつながります。直接の共通点がない漏洩も、間の漏洩を介して同じ人の情報としてまとめられます。
- 数字と項目は各社の公表文に基づきます。各事案から公表文へのリンクを出しています。

## Stack

Vite + React + TypeScript（pnpm）。テストは Vitest。GitHub Actions で GitHub Pages に公開します。

## Quick start

```sh
pnpm install
pnpm data   # 架空のサンプルデータを置く
pnpm dev
```

## Layout

| パス | 中身 |
|---|---|
| `src/model/nayose.ts` | 名寄せの計算 |
| `src/rules/join_keys.json` | 突合キーの定義 |
| `src/rules/scenarios.json` | 悪用シナリオの成立条件 |
| `src/components/` | 画面 |
| `scripts/build-data.ts` | 画面用データの生成 |
| `scripts/og/` | OGP 画像（`public/og.png`）の元の SVG と、PNG にするスクリプト |
| `fixtures/` | 架空のサンプルデータ |

## Data

事案のデータは別のリポジトリで、公表文から共通の形式に変換して管理しています。このリポジトリにはデータを置かず、公開時に生成したものだけを Pages に載せます。

## OGP 画像

`scripts/og/og.svg` を直したら、Noto Sans JP の `NotoSansJP-Regular.otf` と `NotoSansJP-Bold.otf`（[noto-cjk](https://github.com/notofonts/noto-cjk) の `Sans/SubsetOTF/JP/`、SIL OFL）を置いたディレクトリを指定して作り直します。フォントはリポジトリに入れません。

```sh
OG_FONT_DIR=/path/to/fonts pnpm og   # public/og.png を書き出す
```

画像の URL は `index.html` に Pages の絶対 URL で書いています。

## License

[MIT](LICENSE)
