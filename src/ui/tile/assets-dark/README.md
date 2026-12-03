# ダーク牌画像素材 (assets-dark)

このディレクトリに含まれる SVG ファイルは、`src/ui/tile/assets/` の図柄 29 ファイルをダークテーマ向けに色変換した生成物です。手動での編集は行わないでください。
（ダーク表示用の表の下地は `src/ui/tile/base/dark-Front.svg`、裏は明暗共通で、色を変更した `src/ui/tile/base/Back.svg` を使用しています）

## 生成元・変換表・権利

- 生成元: `src/ui/tile/assets/*.svg` (29 ファイル)
  - 上流リポジトリ: https://github.com/FluffyStuff/riichi-mahjong-tiles
  - コミット: `26e127ba2117f45cdce5ea0225748cc0cfad3169`
  - ライセンス: CC0 1.0 Universal (パブリックドメイン)
- 変換表と色変換ロジックの所在: `scripts/dark-tiles.ts` (`DARK_COLOR_MAP`, `PASTEL_RATIO`, `INK_RATIO`, `toDarkTileSvg`)
- 生成スクリプトの所在: `scripts/gen-dark-tiles.ts`

## 再生成手順

```sh
npm run tiles:dark
```

上流の Regular 図柄を再取り込みした場合は、`npm run tiles:optimize` の後に `npm run tiles:dark` を実行してください。差分検査のみを行う場合は `npm run check:tiles-dark` を実行します。
