# 牌の下地・裏素材 (base)

このディレクトリに含まれる SVG ファイルは、livewing/mahjong-calc から取り込んだ牌の表の下地および裏の画像です。
出典の値を保つため、手動で値の変更を行わないでください。

## 出典

- 提供元: livewing / mahjong-calc
- URL: https://github.com/livewing/mahjong-calc
- バージョン: v2.1.4
- コミット: `6550200`
- 元パス:
  - `src/components/tile/images/light/bg.svg` -> `Front.svg` として配置
  - `src/components/tile/images/dark/bg.svg` -> `dark-Front.svg` として配置
  - `src/components/tile/images/back.svg` -> `Back.svg` として配置(**色のみ変更**: `fill` を元の橙からターシャリー色相の `#489da6` へ。Issue #112、オーナー判断 2026-12-03)
- ライセンス: MIT License (Copyright 2021 livewing.net、全文はリポジトリルートの `LICENSE` を参照)

## 備考

既存の命名およびテスト規約との整合性のため、元ファイル名 (`bg.svg` / `back.svg`) から `Front.svg` / `dark-Front.svg` / `Back.svg` へ改名して配置しています。`Front.svg`・`dark-Front.svg` の内容は元ファイルそのままであり、`Back.svg` は上記の `fill` の色だけを変更しています(形・`rx` は元のまま)。SVGO による再加工は行っていません。
