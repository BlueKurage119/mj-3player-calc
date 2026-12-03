# Issue #112 牌画像のダークテーマ(v2) 設計書

- 状態: 第3版補5(設計承認済み 2026-12-03。UI 監修終了後の検収中)
- 設計担当モデル: Claude Opus 5.5
- 前提: [issue-41-tile-images.md](issue-41-tile-images.md)(C3)の §2・§4

## 0. 改訂履歴

| 版 | 日付 | 内容 |
| --- | --- | --- |
| 初版 | 2026-12-03 | 新規作成 |
| 第3版補6 | 2026-12-03 | 検収: 条件 8 の検査書式を実物の minify 形式に修正。3類の申し送りと SW 項目の実機確認を §4 に記録 |
| 第3版補5 | 2026-12-03 | 検収の測定で、手牌カード内の選択の規則(Issue #89)が tile.css の明るくする規則を上書きしていると判明。main-screen.css に暗い牌用の上書きを追加(§2.7)。冒頭の状態行を更新 |
| 第3版補4 | 2026-12-03 | UI 監修終了。暗い牌用の別の裏は作らず共通の裏(C 案)で確定。選択時の不透明度 0.24 も確定 |
| 第3版補3 | 2026-12-03 | UI 監修(オーナー指示): 裏の色を橙から `#489da6`(C 案)に変更。「裏は明暗とも橙」の確定を覆す(§2.3・§5) |
| 第3版補2 | 2026-12-03 | UI 監修(オーナー指示): 手牌編集などで暗い牌を選択したときは、アプリのテーマによらず明るくする(§2.7)。混色比は問題なし(確定: 色 0.5・紺 0.8) |
| 第3版補 | 2026-12-03 | `data-tile-theme` は暗のときだけ付ける(既存テストの HTML 正規表現を保つため。統括判断) |
| 第3版 | 2026-12-03 | 設計承認の条件を反映: 共有画像は常にライトテーマ・明るい牌【確定】、docs/requirements.md:76 に「ダーク牌は実行時キャッシュ」を追記(設計書の変更範囲に含める) |
| 第2版 | 2026-12-03 | オーナー確定(§5)を反映。独立レビュー指摘 R-01〜R-16 を反映(暗の出力件数 29、受入条件のコマンド具体化、ライセンス画面は変更不要、ギャラリーは dev 専用、SW 制御前提、Workbox クレジット、型の置き場所 等) |

## 1. 参照資料と設計判断の根拠

### 1.1 ヒアリングで確定した事項(オーナー回答 2026-12-03、統括担当より)

1. ダーク用素材は、提供元の Black 版や livewing の dark 版の図柄を使わず、**現行の Regular 図柄(`src/ui/tile/assets/` の 29 ファイル)から色変換で生成**する。黒系の線は白へ、緑・赤・青は白を混ぜたパステル調にする。下地・裏は黒系のダーク用を用意する。変換は再現可能なスクリプトにする。
2. **牌のテーマ設定をアプリのテーマとは別に持つ**(牌だけ明/暗を選べる)。
3. 暗い牌では、状態層で牌を**明るくする**(C3 §4 のユーザー方針)。
4. **ダーク牌は実行時にキャッシュする**(プリキャッシュを増やさない)。オフラインで初めてダークを選ぶと牌が出ないリスクは、オーナーが了承済み。

### 1.2 参照資料

- `src/ui/tile/`(`tile-image.ts`・`Tile.tsx`・`tile.css`・`assets/`・`base/`)、`scripts/optimize-tiles.sh`
- `src/ui/theme/theme-config.ts`・`apply-theme.ts`・`use-theme.ts`、`src/ui/settings/ThemeSection.tsx`、`src/ui/screen/SettingsScreen.tsx`
- `vite.config.ts`(VitePWA の `workbox.globPatterns`)、`src/ui/share/render-share-image.ts`(共有画像も `tileImageOf` を使う)
- livewing/mahjong-calc(参照リポジトリ。親フォルダの `ref-repo/mahjong-calc/`): `src/components/tile/images/dark/bg.svg`、`src/components/tile/index.tsx`、`src/lib/config.ts`
- 06号「色トークン使用義務の例外(牌画像)」、09号(バンドル目標値)

### 1.3 実測・実物調査の結果(作業用ディレクトリで実施。リポジトリには何も残していない)

| 対象 | 実行したこと | 結果 |
| --- | --- | --- |
| 図柄の色 | `grep -oE '(fill\|stroke):[^;"]*' src/ui/tile/assets/*.svg \| sort \| uniq -c` | 色付きは `fill`/`stroke` の `#fff` `#004900` `#b93c3c` `#000037` `#000` `#d71e1e` `#19328c` `#142896` の 8 色だけ。`fill="..."` 属性形式は 0 件(すべて `style` 内) |
| 半透明の影 | `opacity:.29670332` を含む要素を表示 | `Pin3`〜`Pin9`・`Pin5-Dora` の該当箇所は **`fill:none;fill-opacity:.29670332`** で、塗りが無いため描画に効いていない。変換不要 |
| `stroke:#fff` の用途 | 同上 | 筒子の色付き円の上の白い破線の輪(`stroke-dasharray`) |
| 変換の試作 | 作業用ディレクトリで §2.2 の変換表を Node スクリプトで 29 ファイルに適用 | 表に無い色の出現なし。出力 29 ファイル合計 **264,583 B**(元と同じ。色文字列の長さが同じため) |
| livewing の dark 下地 | `ref-repo/mahjong-calc/src/components/tile/images/dark/bg.svg` を表示 | `<rect width=300 height=400 fill="#404040" rx="30"/>` と `<rect x=4 y=4 width=292 height=392 fill="black" rx="26"/>` |
| livewing の裏 | `images/` 配下を確認、`index.tsx` 36 行目 | dark 用の裏は**無い**。明暗どちらも同じ `back.svg`(設計時点では本プロジェクトの `base/Back.svg` と同じ橙。のち UI 監修で色を変更、§2.3)を使う |
| livewing の設定 | `src/lib/config.ts` | `tileColor: 'auto' \| 'auto-inverted' \| 'light' \| 'dark'`、既定 `'light'`(`src/lib/store/state.ts` 23 行目) |
| 出力ファイル名 | 既存の本番ビルド出力 `ls dist/assets` | `Back-D4SkAiAl.svg` のように `[name]-[hash].svg`。SVG 30 件、`dist/sw.js` 内の `.svg` 31 件(30 件+アイコン等) |
| workbox の設定項目 | `node_modules/workbox-build/build/types.d.ts` を grep | `globIgnores?: Array<string>`(377 行目)、`runtimeCaching?: Array<RuntimeCaching>`(334 行目)がある |
| AppSettings の保存 | `apply-theme.ts` の `setPreference` | `saveAppSettings({ theme: newPref }, storage)` で**全体を上書き**している。項目を足すと他の項目を消すため、マージ保存が必要 |

| `#fff` の stroke 用途(追記) | 同上 | 筒子の破線の輪に加え、索子の図柄の一部にも `stroke:#fff` がある。§2.2 の表で同じく `#000` に変換される |
| 依存の版 | `node -p "require('./node_modules/vite-plugin-pwa/package.json').version+' '+require('./node_modules/workbox-build/package.json').version"` | `0.21.2 7.4.1` |
| precache 一覧の書式 | 親チェックアウトの既存 `dist/sw.js` を `tr ',' '\n' \| grep -n Back-D4` | `"url": "assets/Back-D4SkAiAl.svg"` の形(コロンの後に空白あり)。**この dist のビルド元コミットは未確認**(2026-12-03 07:24 生成のファイル)。上の「出力ファイル名」の行も同じ dist の観察 |

変換後の見た目は、作業環境のサムネイル生成が透明部分を白で描くため確認できなかった(§6 実挙動未確認)。

## 2. 設計

### 2.1 ファイル構成

```text
scripts/
  dark-tiles.ts                   新規: 変換表と純関数 toDarkTileSvg(svg, fileName): string
  dark-tiles.test.ts              新規: 変換の単体テスト+コミット済み生成物との一致検査
  gen-dark-tiles.ts               新規: assets/ → assets-dark/ を生成。--check で差分検査のみ
src/ui/tile/
  assets-dark/                    新規: 生成物 29 ファイル dark-<元の名前>.svg(コミットする。手で編集しない)
    README.md                     新規: 生成元・変換表の所在・再生成コマンド・権利
  base/
    dark-Front.svg                新規: livewing dark/bg.svg の内容そのまま(改名)
    README.md                     変更: dark-Front.svg の出典を追記
  tile-image.ts                   変更: TileTheme 引数、ダーク URL 一覧(DARK_TILE_URLS)
  tile-theme-context.ts           新規: TileThemeContext(既定 'light')
  prefetch-dark-tiles.ts          新規: ダーク牌の先読み
  Tile.tsx / tile.css             変更
  TileGallery.tsx                 変更: 明暗を並べて表示
src/ui/theme/
  theme-config.ts                 変更: TileThemePreference、tileTheme 項目、updateAppSettings
  apply-theme.ts                  変更: 保存をマージ保存に
  use-tile-theme.ts               新規: 牌テーマの store/hook
src/ui/settings/ThemeSection.tsx  変更: 牌の行を追加
src/ui/App.tsx                    変更: TileThemeContext.Provider と先読みの起動
vite.config.ts                    変更: globIgnores・runtimeCaching
package.json                      変更: scripts 2 本
CREDITS.md・README.md             変更(§2.9)
tsconfig.node.json                変更: files に scripts/dark-tiles.ts・scripts/gen-dark-tiles.ts を追記
```

- `src/ui/tile/index.ts` の公開 API: `TileThemeContext`・`DARK_TILE_URLS`・`prefetchDarkTiles` を追加する(`tileImageOf` は第2引数が増えるが既定値付きで互換)。`TileTheme` 型は tile からは再 export しない(正本は theme 側。§2.4)。
- `src/ui/license/license-data.ts`(アプリ内ライセンス画面の `CREDIT_GROUPS`)は**変更しない**。`CreditEntry` に加工内容の欄は無く、FluffyStuff(CC0)・livewing(MIT)は記載済みのため(統括が実物確認)。

```text
```

ファイル名に `dark-` を前置するのは、ビルド出力(`assets/dark-Pin1-<hash>.svg`)をグロブ 1 本でプリキャッシュ対象から外すため(§2.6)。ディレクトリ名は出力に残らないので、ファイル名で区別する必要がある。

### 2.2 色変換(`scripts/dark-tiles.ts`)

- 変換は**色文字列の置換だけ**とする。`style` 内の `fill:`/`stroke:` の値をすべて拾い、小文字に正規化して下表と照合し置き換える。値が `none` なら変えない。表に無い値(未知の HEX、8 桁 HEX、`rgb(` 等の別表記)と、属性形式の `fill="…"`/`stroke="…"` が 1 つでもあれば、ファイル名と値を含む `Error` を投げる(上流の再取り込みで色や書式が変わったときに気付くため)。`opacity`・`fill-opacity` は変更しない(1.3 のとおり影は描画に効いていない)。
- パステル化は `mixWithWhite(hex, t)` = 各チャンネル `round(c + (255 − c) × t)` の 2 桁小文字 HEX。変換表は `scripts/dark-tiles.ts` にだけ書く(CSS・TSX には書かない。06号例外3)。

| 元の色 | 役割 | 変換後 | 根拠 |
| --- | --- | --- | --- |
| `#fff` | 図柄内の地(筒子の円の内側等)・筒子の破線の輪 | `#000` | 下地の内側(`black`)と同じ色にして「地」を保つ |
| `#000` | 黒の線 | `#fff` | 確定事項(黒系の線は白へ) |
| `#000037` | 紺の線・塗り(筒子の外輪等) | `mixWithWhite(#000037, 0.8)` = `#ccccd7` | 黒系の線として白寄りにする |
| `#004900` | 緑 | `mixWithWhite(.., 0.5)` = `#80a480` | パステル調 |
| `#b93c3c` | 赤 | 同 0.5 = `#dc9e9e` | 〃 |
| `#d71e1e` | 赤(赤ドラ等) | 同 0.5 = `#eb8f8f` | 〃 |
| `#19328c` | 青 | 同 0.5 = `#8c99c6` | 〃 |
| `#142896` | 青 | 同 0.5 = `#8a94cb` | 〃 |

- **【確定】混色比の初期値**(オーナー 2026-12-03): 色 0.5、紺 0.8。製造後に TileGallery(§2.8)で目視し、UI 監修で調整する前提。比率は `dark-tiles.ts` の定数 2 つ(`PASTEL_RATIO`・`INK_RATIO`)だけで変えられるようにする。赤(`#dc9e9e`)と赤ドラ用の赤(`#eb8f8f`)が近くなるため、赤ドラの見分けは目視で確認する(§6)。
- 生成スクリプト `scripts/gen-dark-tiles.ts`(`vite-node` で実行。`icons:gen` と同じ形):
  - `src/ui/tile/assets/*.svg`(29 ファイル)を読み、`toDarkTileSvg` を通して `src/ui/tile/assets-dark/dark-<名前>.svg` に書く。SVGO は通さない(入力が最適化済みのため)。
  - `--check` を付けると書き込まず、生成結果とコミット済みファイルが 1 バイトでも違えば、またはファイルの過不足があれば、非 0 で終了する。
- `package.json`: `"tiles:dark": "vite-node scripts/gen-dark-tiles.ts"`、`"check:tiles-dark": "npm run tiles:dark -- --check"`。
- 上流の Regular を再取り込みしたときは `tiles:optimize` の後に `tiles:dark` を実行する(assets-dark/README.md に書く)。

#### 生成物をコミットするか、ビルド時に生成するか

| 案 | 得るもの | 失うもの |
| --- | --- | --- |
| **A. コミットする(推奨)** | C3・アイコンと同じ運用。`?no-inline` の静的 import がそのまま使え、Vite 設定に生成処理を足さない。差分がレビューで見える | 生成物 約 265 KB がリポジトリに増える |
| B. ビルド時生成(Vite プラグイン等) | リポジトリが軽い | dev・test・build の全経路で生成が要る。静的 import 先が生成前に存在しない問題の対処が要り、設定が複雑 |

A を採る。生成物と変換表のずれは、`scripts/dark-tiles.test.ts` が全 29 ファイルを変換してコミット済みファイルと一致することを毎回の `npm test` で検査して防ぐ(`check:tiles-dark` は手動確認用)。

### 2.3 下地と裏

- 表の下地: `base/dark-Front.svg` = livewing `images/dark/bg.svg` の内容そのまま(外枠 `#404040`・内側 `black`、`rx` 30/26)。MIT。改名のみ。
- **【確定】裏**(オーナー 2026-12-03、UI 監修で改訂): 明暗とも `base/Back.svg` を使う。ただし色は livewing 原本の橙 `#fb923c`(色相55・クロマ55・トーン70)から、**アプリのターシャリー色相(206)でクロマを 24→36 に上げた `#489da6`(トーン60)に変更**する(オーナーの指示「ターシャリーカラーのクロマ値を少し上げた色」・C 案採用)。これにより、従来【確定】としていた「裏は明暗とも橙」を、オーナー判断(2026-12-03)で覆した。
  - 方式: `Back.svg` の `fill` を焼き込む(SVG 内の色。06 号例外 3 のとおり牌画像側で色を持つ)。トークンへの追従はしない(`<img>` の SVG では CSS 変数が効かないため。追従方式は影響が大きく採らない)。明の裏も同じ色に変わる。ファイル数・precache・バンドルは変わらない(ファイルは 1 つのまま、サイズはほぼ同じ)。
  - 権利表示: `Back.svg` は livewing の `back.svg` の形(`rx`)を使い、色だけ変更した派生物。`base/README.md`・`CREDITS.md` に「色のみ変更」と記載(license-data.ts は素材名・MIT・著作権表示のみで変更不要)。
  - 暗い牌用の別の裏(`dark-Back.svg`)は作らない【確定】(オーナー 2026-12-03: 共通の裏で検収へ)。暗の牌でも共通の `Back.svg` を使うので、ダーク SVG は 29 件のまま。
  - 検査: `grep -c 'fill="#489da6"' src/ui/tile/base/Back.svg` が 1、`fb923c` が `src/` に残っていない。

### 2.4 牌テーマの設定(`theme-config.ts`)

```ts
export type TileThemePreference = 'auto' | 'light' | 'dark';
export type TileTheme = 'light' | 'dark'; // 正本はここ。tile 側は import type で参照する
export const TILE_THEME_PREFERENCES: readonly TileThemePreference[];
export function isTileThemePreference(v: unknown): v is TileThemePreference;

export interface AppSettings {
  theme: ThemePreference;
  tileTheme: TileThemePreference;
}
// DEFAULT_APP_SETTINGS.tileTheme は 'light'(【確定】)

/** 保存済みの設定を読み、patch を重ねて保存する。保存の成否を返す */
export function updateAppSettings(
  patch: Partial<AppSettings>,
  storage?: AppSettingsStorage | null
): boolean;

/** 牌テーマの解決: 'auto' はアプリの解決済みテーマに従う */
export function resolveTileTheme(pref: TileThemePreference, app: ResolvedTheme): TileTheme;
```

- 選択肢【確定】(オーナー 2026-12-03): **自動/明/暗の 3 択**。「自動」はアプリの**解決済み**テーマ(`useTheme().resolved`)に従う(OS に直接は従わない。アプリをライト固定にしていれば牌も白)。livewing にある「自動(反転)」は入れない。
- 既定値【確定】(オーナー 2026-12-03): **`'light'`**。理由: 現行の見た目(どのテーマでも白い牌)が変わらず、ダーク牌は実行時キャッシュのため、既定で使うとオフライン初回に牌が出ない人が出る。livewing の既定も `'light'`。代案は `'auto'`(ダークテーマの利用者がすぐ恩恵を受けるが、上記のリスクを全員に負わせる)。
- 永続化・マイグレーション: キー `mj3calc.settings`・`version: 1` は**変えない**。`settings.tileTheme` を任意項目として足し、無い・不正値なら既定値にする(既存の保存データはそのまま読める。版を上げると既存利用者の `theme` が消えるため上げない)。`serializeAppSettings` は両項目を書く。
- `updateAppSettings` は「読み込んだ設定に、`patch` のうち値が `undefined` でない項目だけを明示的に重ねる」(スプレッドで `undefined` を上書きしない)。
- 既存テストの更新対象: `theme-config.test.ts`(シリアライズ結果に `tileTheme` が入る等)、`apply-theme.test.ts`(保存内容の期待値)。
- `apply-theme.ts` の `setPreference` の保存を `updateAppSettings({ theme: newPref }, storage)` に変え、`tileTheme` を消さない。牌側も `updateAppSettings({ tileTheme })` で保存する。

### 2.5 牌テーマの状態と Tile への渡し方

- `src/ui/theme/use-tile-theme.ts`: `useTheme` と同じ `useSyncExternalStore` の小さな store(既定ストアは `loadAppSettings().tileTheme` で初期化)。

```ts
export interface TileThemeState { preference: TileThemePreference; resolved: TileTheme; }
export function useTileTheme(): TileThemeState & { setPreference(p: TileThemePreference): void };
```
`resolved` は `resolveTileTheme(preference, useTheme().resolved)`。`theme/index.ts` から export する。

- `src/ui/tile/tile-theme-context.ts`: `export const TileThemeContext = createContext<TileTheme>('light');`。`App.tsx` のルートで `<TileThemeContext.Provider value={useTileTheme().resolved}>` を張る。フックは `App` の早期 return(gallery 分岐等)より前に置けないため、`AppContent` の中、またはプロバイダー用の小部品の中で呼ぶ。既定値が `'light'` なので、Provider の無い既存テスト・共有画像は今のまま白い牌になる。
- `tile-image.ts`: `export function tileImageOf(tile: TileOrBack, theme: TileTheme = 'light'): TileImage`。`'dark'` では表の下地を `dark-Front`、図柄を `assets-dark/dark-*` にする。裏は §2.3 のとおり。対応表・例外は C3 §2.3 のまま。`TileTheme` 型は `theme-config.ts` を正本とし、tile 側は `import type` で参照する(型のみなので実行時の循環は生じない)。
- `export const DARK_TILE_URLS: readonly string[]`(**29 本** = ダーク下地 1+図柄 28。白は `face: null` なので `dark-Haku` は import しない。`assets-dark/` の生成物は `dark-Haku.svg` を含む 29 ファイルだが、ビルド出力されるのは import される 29 件=下地 1+図柄 28)を `tile-image.ts` から公開する(先読み用)。
- `Tile.tsx`: `const theme = useContext(TileThemeContext)` を `tileImageOf(tile, theme)` に渡す。`props` は増やさない。外側の要素に、暗のときだけ `data-tile-theme="dark"` を付ける(状態層 CSS 用。明のときは属性を出さない。製造時に既存テスト 5 ファイルの HTML 正規表現が属性追加で壊れたため、統括が変更。挙動は同じ)。
- **【確定】読み込み失敗時の代替**(オーナー 2026-12-03): `Tile` は `<img>` の `onError` を受けたら、その牌だけ明の画像一式(下地と図柄の両方)に切り替える。状態は「失敗した暗の URL」(下地または図柄)として持ち、現在の暗 URL と一致するときだけ明に切り替える。`tile` やテーマが変わって URL が変われば自動的に解除される(リセット用の effect は不要)。
- 共有画像(`render-share-image.ts`)は `tileImageOf(placed.tile)` のまま=常に明。共有画像の配色は明るい固定(`share/light-colors.ts`)のため合わせる。【確定】(オーナー 2026-12-03: 共有画像は常にライトテーマ・明るい牌)。

### 2.6 キャッシュ(`vite.config.ts`)

- `workbox.globIgnores: ['**/node_modules/**/*', '**/dark-*.svg']`(既定値 `**/node_modules/**/*` を上書きで失わないよう併記)。`globPatterns` は変えない。明の SVG・`Back`・`Front` は従来どおりプリキャッシュ。
- `workbox.runtimeCaching`:

```ts
[{
  urlPattern: ({ url, sameOrigin }) =>
    sameOrigin && /\/assets\/dark-[^/]*\.svg$/.test(url.pathname),
  handler: 'CacheFirst',
  options: {
    cacheName: 'tiles-dark',
    expiration: { maxEntries: 64 },
    cacheableResponse: { statuses: [200] }
  }
}]
```
ハッシュ付きファイル名なので CacheFirst で古い版を出す心配は無い。旧版のエントリは `maxEntries` で押し出される(上限 64 は 29 件の約 2 版分)。

- `clientsClaim: false` のため、SW 登録直後の最初のページは SW に制御されない。runtimeCaching が効くのは再読み込み後(SW 制御下)である。
- 先読み(`prefetch-dark-tiles.ts`): `export function prefetchDarkTiles(urls = DARK_TILE_URLS): void`。牌の解決済みテーマが初めて `'dark'` になった時点(起動時を含む)で、`navigator.serviceWorker?.controller` があり `navigator.onLine` のとき、`requestIdleCallback`(無ければ `setTimeout(…, 0)`)の中で各 URL を `fetch(url)` する。SW の runtimeCaching を通るのでキャッシュに入る。セッション内で 1 回だけ。実行済みフラグ(モジュール変数)は、controller あり・onLine ありの条件を満たして先読みを**スケジュールした時点でのみ**立てる。条件を満たさずスキップしたときは立てない(後で条件が揃えば再試行される。呼び出し側は牌テーマ変更時と `controllerchange`・`online` イベントで再度呼ぶ)。失敗は握りつぶす。`App.tsx` の `useEffect` から呼ぶ。
  - SW 未制御時(初回訪問の直後等)は先読みしない。そのときは `<img>` の通常読み込みでも SW 経由にならずキャッシュに入らないが、次回以降の表示で入る。
- 要件との食い違い: `docs/requirements.md` 76 行目は「牌画像もプリキャッシュする」を【確定】としている。暗の牌を実行時キャッシュにする本 Issue の方針(確定事項 4)はこれと食い違う。オーナーの承認条件(2026-12-03)として、`docs/requirements.md` 76 行目に「ダークテーマ用の牌画像は実行時キャッシュとし、プリキャッシュに含めない」旨を追記済み(設計承認時に統括がコミット)。
- 完全オフラインの既定方針との整合: 既定の牌テーマ(【確定】明)では従来どおり全牌がプリキャッシュにあり、完全オフラインで動く。ダークを選んだ利用者だけ、オンラインで一度ダーク牌を読むまでオフライン表示が保証されない(確定事項 4 のとおりオーナー了承済み)。

### 2.7 状態層(`tile.css`)

- 現行の `button.tile::after { background: var(--md-sys-color-scrim) }` は明の牌用として残す。
- 追加: `button.tile[data-tile-theme="dark"]::after { background: var(--md-sys-color-secondary-fixed); }`。不透明度(0.08/0.10)は共通。
- 選定理由: 牌テーマはアプリのテーマと独立なので、アプリのテーマで明暗が反転するトークン(`inverse-surface` 等)は使えない。`*-fixed` 系はライト・ダークで同じ値(`secondary-fixed` は `tokens.css` 38・108 行目で確認)で明るい。【確定】(オーナー 2026-12-03): 色・不透明度は製造後にギャラリーで UI 監修して調整する。`secondary-fixed` はわずかに緑みがある。
- **選択時の明るさ**【確定】(オーナー 2026-12-03 UI 監修): `button.tile[data-tile-theme="dark"][aria-pressed="true"]::after { opacity: 0.24; }` を足す。背景は上の `secondary-fixed`(明暗で同じ値)のままなので、アプリのテーマ(明/暗・ダイナミックカラー)によらず暗い牌が明るく見える。HEX は書かない(06 号)。不透明度 0.24 は初期値で、ホバー・押下(0.08/0.10)より大きい。選択はホバーより優先する(詳細度が上)。値は UI 監修で調整する。明の牌は従来どおり(選択は outline のみ)。
- **手牌カード内の選択**(第3版補5。測定で発見): 手牌カードには Issue #89 の選択用の規則 `.hand-card__tiles button.tile[aria-pressed="true"]::after`(`src/ui/screen/main-screen.css`、`on-primary-fixed-variant`・不透明度 0.38 の暗色の重ね)があり、`tile.css` の規則より詳細度が高く、暗い牌では明るくならない(オーナー指示の「手牌編集で暗い牌を選択したとき」はこちら)。そこで同じファイルに、暗い牌(`[data-tile-theme="dark"]`)の選択を `secondary-fixed`・不透明度 0.24 に上書きする規則(通常・ホバー・フォーカス・押下の 4 状態)を足した。明の牌の選択は従来どおり。
- 選択・フォーカスの `outline` は変えない(牌の外側に描くため牌の色に依存しない)。

### 2.8 設定 UI と確認用表示

- `ThemeSection.tsx`: 既存の「テーマ」の行の下に、見出し「牌」を `.settings-theme-row` の**外**の独立要素として置き、その下に別の `.settings-theme-row` で 2 つ目の `ConnectedButtonGroup<TileThemePreference>` を置く。`label`(aria)は「牌のテーマ」。表示名は**自動/明/暗**【確定】(オーナー 2026-12-03)。
- `TileGallery.tsx`(`?gallery=tiles`、`import.meta.env.DEV` 専用): 全牌を明・暗の 2 段で並べる(`TileThemeContext.Provider` を段ごとに張る)。既存の「状態バリエーション」に、`TileThemeContext.Provider value="dark"` の中の `onClick` 付き `Tile`(押下可能・選択あり/なし)を並べ、暗の状態層を確認できるようにする。

### 2.9 権利表示

- 生成物の図柄は CC0(FluffyStuff)由来の改変物であり義務は無いが、加工内容を記録する。下地は livewing(MIT)。`LICENSE` の著作権表示は既存のまま。
- `CREDITS.md`(アプリ内ライセンス画面は `license-data.ts` の別定義で、変更不要。§2.1):
  - 「牌画像素材」の加工内容に追記: 「ダーク表示用に、取り込んだ 29 ファイルの色を置き換えた版を `scripts/dark-tiles.ts` で生成(黒の線を白、白の地を黒、緑・赤・青を白と混ぜた淡い色に変換)」
  - 「牌の下地・裏」の使用内容に追記: 「ダーク表示用の表の下地 `images/dark/bg.svg` を内容そのままで `dark-Front.svg` に改名して使用」
- `CREDITS.md` の Workbox の行(現在 `workbox-core`・`workbox-precaching`・`workbox-routing`)に、runtimeCaching で SW に入る `workbox-strategies`・`workbox-expiration`・`workbox-cacheable-response` を追記する。実際に入ったかはビルド出力の `dist/workbox-*.js` を grep して確認し、入っていたものだけ書く。
- `src/ui/tile/base/README.md`・新設 `assets-dark/README.md` に出典・再生成コマンドを書く。
- `README.md`: 機能一覧に「牌の色(明/暗)をアプリのテーマとは別に選べる」旨を 1 行追加(文言は UI 監修対象)。

### 2.10 バンドル(09号)

- 基準値: **未測定**(設計時に本番ビルドを実行していない。最新の記録は 09号表の 131,391 B だが、その後 #196〜#198・#113 がマージ済みのため基準にできない)。製造担当が着手時に `main`(`4a5d113` 以降の base)で実測して報告に書く。
- 増分の見込み(gzip): ダーク URL 29 本の import と `DARK_TILE_URLS` 約 +500 B、牌テーマの store・`updateAppSettings`・Context 約 +500 B、設定 UI の 2 つ目のボタン群 約 +200 B、先読み約 +200 B。**計 約 +1,400 B**。目標値 = 基準値 + 1,400 B。超過は不合格にしない。
- SVG(初回 JS に含まない。別に記録): プリキャッシュ対象の SVG は**増えない**こと(件数 30・合計は C3 の予算 ≤ 320,000 B のまま)。ダーク SVG は 29 件(下地 1+図柄 28)・約 265 KB が `dist/assets` に出るが、`dist/sw.js` には載らない。

## 3. 受け入れ条件

各項目に【軽】(差分確認・grep・単体テスト。数分以内)/【重】(本番ビルド・プレビュー・目視)を付ける。【重】のうち 7〜9 は 1 回の `npm run build` を共有できる。

1. 【軽】`npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` がすべて成功する。
2. 【軽】`npm run check:tiles-dark` が終了コード 0。続けて `src/ui/tile/assets-dark/` の任意の 1 ファイルを 1 文字変えて再実行すると非 0 になる(確認後 `git checkout` で戻す)。
3. 【軽】`ls src/ui/tile/assets-dark/*.svg | wc -l` が 29、全ファイル名が `dark-` で始まる。`grep -ohE '(fill|stroke):#[0-9a-fA-F]+' src/ui/tile/assets-dark/*.svg | sort -u` が §2.2 の変換後の 8 色(`#000` `#fff` `#ccccd7` `#80a480` `#dc9e9e` `#eb8f8f` `#8c99c6` `#8a94cb`、混色比を監修で変えた場合はその値)だけ。
4. 【軽】`scripts/dark-tiles.test.ts` に次のテストがあり通る: 変換表どおりの置換、表に無い色で `Error`(メッセージにファイル名と色)、`opacity` 文字列が変わらない、29 ファイルの変換結果がコミット済みと一致。
5. 【軽】`theme-config.test.ts` 等に次のテストがあり通る: `tileTheme` の無い v1 データ → `tileTheme` は既定値・`theme` は保存値のまま/不正値 → 既定値/`updateAppSettings({ theme })` の後も `tileTheme` が残る(逆も)/`resolveTileTheme` の 3×2 通り。
6. 【軽】`tile-image.test.ts`・`Tile.test.tsx` に次のテストがあり通る: `tileImageOf(t)` と `tileImageOf(t, 'light')` が従来と同じ/`'dark'` で下地が `dark-Front`・図柄が `dark-` 付き・裏は明と同じ `Back`/Provider なしの `Tile` は明/`TileThemeContext` が `'dark'` なら `data-tile-theme="dark"` と dark の URL(明のときは属性なし)/`img` の `error` 発火で明の URL に切り替わる。
7. 【重】`npm run build` 後、`ls dist/assets | grep -c '^dark-.*\.svg$'` が 29(`dark-Haku` は import されないため出力されない)、`ls dist/assets | grep '\.svg$' | grep -vc '^dark-'` が 30(明は従来どおり)。
8. 【重】7 のビルドで (a) `grep -oE 'url: *"assets/dark-' dist/sw.js | wc -l` が 0(precache 一覧に暗が無い。書式は §1.3 の観察による。書式が違っていた場合は `url` キーの値に `assets/dark-` を含む要素が無いことを同等の方法で確認し、使ったコマンドを報告する) (b) `grep -c 'tiles-dark' dist/sw.js` が 1 以上 (c) `grep -oE 'url: *"assets/[^"]*\.svg"' dist/sw.js | wc -l` が 30(明の SVG) (d) `find dist/assets -maxdepth 1 -name '*.svg' ! -name 'dark-*.svg' -exec cat {} + | wc -c` ≤ 320,000 を記録する。 (第3版補6)実物の `dist/sw.js` は minify 済みで、precache の書式は `{url:"assets/Ton-xxxx.svg",revision:null}`(引用符・空白なし)。上の `url: *` は空白の有無を吸収する。検収では実物の書式に合わせて判定し、使ったコマンドを報告する。
9. 【重】初回 JS の合計を 09号の方法で実測し、基準値・実測値・増分・目標値(基準値+約 1,400 B)との差を報告に書く(超過は不合格にしない)。
10. 【重】`npm run preview` で開き、一度再読み込みして SW が制御している状態(DevTools の Application → Service Workers で activated かつ制御中)にしてから、設定で牌を「暗」にすると、入力パレット・手牌・結果表示の牌が黒地の牌になり、アプリのテーマ(ライト/ダーク)を切り替えても牌は暗のまま。「自動」ではアプリのテーマに追従する。再読み込み後も選択が保持され、アプリのテーマ設定も消えていない。
11. 【重】10 の状態で DevTools の Application → Cache Storage に `tiles-dark` があり、ダーク SVG(29 件)が入っている(SW 制御下での先読みで、牌を表示していない画面でも入っていること)。その後オフラインにして再読み込みしても暗の牌が表示される。
12. 【重】(第3版補5)暗い牌のとき、手牌カードで牌を選択(タップ)すると、選択した牌の `::after` が `secondary-fixed` の色・不透明度 0.24 になる(`getComputedStyle`。明の牌は `on-primary-fixed-variant`・0.38 のまま)。ギャラリーの暗の選択状態も 0.24 のこと。あわせて、`npm run dev` で `?gallery=tiles` を開き(dev 専用)、明・暗の全牌と暗の状態バリエーションを目視し、暗の牌で (a) 筒子・索子・萬子・字牌の図柄が判別できる (b) 赤ドラ(赤 5 筒・赤 5 索)と通常の 5 が見分けられる (c) ホバー/押下で暗の牌が明るくなる、をスクリーンショットで報告する(見た目の良否は UI 監修でオーナーが判断。ここでは報告まで)。
13. 【重】共有画像を生成し、牌が明(白い牌)で描かれている(牌テーマを暗にしていても)。
14. 【軽】`git diff main -U0 -- 'src/**/*.css' 'src/**/*.tsx' 'src/ui/tile/*.ts' | grep -E '^\+' | grep -v '^+++' | grep -nE '#[0-9a-fA-F]{3,8}([^0-9a-fA-F]|$)|rgba?\('` が 0 件(06号例外3。macOS の `git grep` では `\b` が効かないため使わない)。ヒットがコメント中の Issue 番号(`#112` 等)だけなら合格とし、その旨を報告する。`scripts/dark-tiles.ts` の HEX は対象外(生成スクリプトであり CSS・TSX ではない)。
15. 【軽】(第3版補3)`grep -c 'fill="#489da6"' src/ui/tile/base/Back.svg` が 1、`git grep -ci fb923c -- src` が 0、`base/README.md`・`CREDITS.md` に `Back.svg` は色のみ変更と書かれている。あわせて、`CREDITS.md`(Workbox 追記を含む)・`base/README.md`・`assets-dark/README.md`・`README.md` に §2.9 の内容がある。`git diff main -- src/ui/license/license-data.ts` が空(素材名・CC0/MIT 表示が変わっていない)。ホームディレクトリ名・絶対パスが差分に無い(`git diff main -- . ':!docs/design/issue-112-dark-tiles.md' | grep -n '/Users/\|/home/'` が 0 件。本設計書はこの検査文字列自体を含むため除外し、本設計書はホームディレクトリ名を目視で確認する)。

## 4. 後続 Issue への引き継ぎ

- 混色比・状態層の色・設定の表示名は UI 監修で調整される前提。変えるときは `scripts/dark-tiles.ts` の定数を変えて `npm run tiles:dark` で再生成し、受け入れ条件 3 の色一覧も更新する。
- 上流の Regular を再取り込みする場合は `tiles:optimize` → `tiles:dark` の順。表に無い色が出たら生成が止まるので、変換表に追加する。
- 牌の新しい表示箇所を作るときは `Tile` を使えば牌テーマに自動で従う。`tileImageOf` を直接使う箇所(共有画像のような画像生成)はテーマ引数を明示的に判断すること。
- 「自動(反転)」(アプリがダークのとき白い牌)などの選択肢を足す場合は `TileThemePreference` と `resolveTileTheme` を拡張する。

- 検収(2026-12-03)の3類の申し送り(オーナー判断で Issue 化はしない): (1) `Tile` の下地 `<img>` の `onError` を検査するテストが無い(ミューテーションで、下地 URL との比較を外しても全テストが通る=SURVIVED)。(2) `toDarkTileSvg` の `STYLE_ATTR_REGEX` は、引用符を含む `style` の値を途中で切る(現行の素材には該当なし)。(3) 初回 JS は目標(基準+1,400 B)を 77 B 超過(09号は目標値の運用のため記録のみ)。
- 条件 10 の「SW 制御下」と条件 11(`tiles-dark` に 29 件、オフライン再読込)は、内蔵ブラウザペインで SW が登録できない(アプリ側の不具合ではなくペイン側の制約。最小の SW でも同じ TypeError)ため未検証。オーナーがマージ後に実機で確認する(オーナー判断 2026-12-03、C-02 の逆発注)。

## 5. 確定事項と未確定事項の一覧

| 項目 | タグ | 内容 |
| --- | --- | --- |
| 選択肢の構成 | 【確定】(オーナー 2026-12-03) | 自動/明/暗。自動は OS ではなくアプリのテーマ設定の解決後の値に追従 |
| 既定値 | 【確定】(同) | 明 |
| 設定の見出し・表示名 | 【確定】(同) | 見出し「牌」、自動/明/暗 |
| 裏の色 | 【確定】(オーナー 2026-12-03、UI 監修で改訂) | 明暗とも `Back.svg`、色は橙から `#489da6`(ターシャリー色相・クロマ36・トーン60)に変更(従来の橙の確定を覆した) |
| 読み込み失敗時に明へ切り替える代替 | 【確定】(同) | 採用(onError、その牌だけ) |
| パステルの混色比・暗の状態層の色 | 【確定】(同) | 初期値は色 0.5・紺 0.8、`secondary-fixed`。製造後にギャラリーで UI 監修して調整 |
| 共有画像の牌は常に明 | 【確定】(オーナー 2026-12-03) | 共有画像は常にライトテーマ・明るい牌(牌テーマが暗でも変わらない) |
| requirements.md 76 行目「牌画像もプリキャッシュする」【確定】との食い違い | 【確定】(オーナー 2026-12-03) | 暗の牌は実行時キャッシュ(確定事項 4)。requirements.md:76 に追記する(本 Issue の変更範囲に含める) |

## 6. 実挙動未確認の箇所

- 変換後の図柄の見た目全般(作業環境で描画を確認できなかった)。特に `#fff`→黒で筒子の破線の輪が黒になる見え方、赤と赤ドラ用の赤の見分け。
- `globIgnores` と `runtimeCaching` を入れた本番ビルドで、ダーク SVG が `dist/sw.js` の precache 一覧から外れ、runtimeCaching の経路が生成されること(workbox-build の型定義で項目の存在のみ確認。受け入れ条件 7・8・11 で確認)。
- `?no-inline` の `dark-*.svg` が `dist/assets/dark-<name>-<hash>.svg` で出力されること(既存の明の出力名から推定)。
- 索子の `stroke:#fff` を黒に変えたときの見え方。
- `dist/sw.js` の precache 書式(§1.3 はビルド元コミット未確認の dist の観察)。
- 先読みの `fetch` が SW の runtimeCaching を経由してキャッシュに入ること、SW 未制御時に先読みを止める判定で十分なこと。
- 状態層 `secondary-fixed` を黒地に 0.08/0.10 で重ねたときに「明るくなった」と知覚できるか(弱い場合は不透明度の調整を UI 監修で判断)。
- 初回 JS の基準値(§2.10)。
