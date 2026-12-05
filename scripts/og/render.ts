// OGP 画像（public/og.png, 1200×630）を scripts/og/og.svg から作る。
// フォントはリポジトリに入れていないので、Noto Sans JP の Regular と Bold（OTF）を置いたディレクトリを OG_FONT_DIR で渡す。
//   OG_FONT_DIR=/path/to/fonts pnpm og
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const fontDir = process.env.OG_FONT_DIR;
if (!fontDir) {
  console.error('OG_FONT_DIR に NotoSansJP-Regular.otf と NotoSansJP-Bold.otf を置いたディレクトリを指定してください');
  process.exit(1);
}

const svg = readFileSync(new URL('./og.svg', import.meta.url), 'utf8');
const png = new Resvg(svg, {
  font: {
    fontFiles: [join(fontDir, 'NotoSansJP-Regular.otf'), join(fontDir, 'NotoSansJP-Bold.otf')],
    loadSystemFonts: false,
    defaultFontFamily: 'Noto Sans JP',
  },
})
  .render()
  .asPng();
writeFileSync(new URL('../../public/og.png', import.meta.url), png);
console.log(`public/og.png (${png.length} bytes)`);
