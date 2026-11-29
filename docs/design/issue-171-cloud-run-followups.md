# Issue #171 設計書: Cloud Run プレビュー環境の申し送り 3 点の整理(nginx 404 キャッシュ・CR-T5 テスト・設定重複)

- 対象 Issue: #171(v2.0.1)
- 基準コミット: `main` `8b0c83e`(2026-11-29 時点)
- ブランチ: `chore/issue-171-cloud-run-followups`
- 状態: **設計確定(第 2 版)**。独立レビュー(AGY Neon)の指摘と、Q3 の γ への変更を反映した。未決事項なし
- 設計担当モデル: Claude Opus 5.5
- 設計承認: オーナー、2026-11-29(第 2 版を承認)。製造はサブエージェント式(mj3calc-builder・Sonnet)。承認スコープは PR 作成と Codex レビュー対応まで
- 前段設計書: [issue-123-cloud-run-preview.md](issue-123-cloud-run-preview.md)

## 1. 参照資料と設計判断の根拠

### 1.1 確定事項(再検討・上書きしない)

| ID | 確定内容 | 反映先 |
| --- | --- | --- |
| Q1=A | `deploy/cloud-run/nginx.conf` の `/assets/`(ネストした `.wasm` を含む)の `Cache-Control "public, max-age=31536000, immutable"` から `always` を外す。`/assets/` 外の拡張子 location(`max-age=3600`)も同様に外す。`X-Robots-Tag` は 404 にも付けたいので `always` を維持する | §3.1 |
| Q2=A | 検証はローカル Docker と curl で行う(CR-AC7 と同じ要領)。JS・WASM のそれぞれについて 200/404 を対で検証し、`/assets/` 外の拡張子も 200/404 を検証する。実 Cloud Run での確認は受け入れ条件に含めない | §6.2 |
| Q3=γ | **経緯:** 第 1 版は A(`AppHeader` に `isPreview` prop を追加する案)だった。独立レビューの P1-1 で、prop にすると本番 JS にバッジの文字列が残ることが指摘された(統括の実測: 131,368 B → 131,381 B、文字列が残る)。オーナーの条件は「本番でプレビュー表示が絶対に出ないことを約束する実装」であり、これを受けて統括の判断で γ に変更した。**内容:** `AppHeader.tsx` は変更しない(`{IS_PREVIEW && ...}` と、本番ビルドで DCE が効く状態を保つ)。プレビュー時のバッジのテスト(CR-T5-2)は、`__IS_PREVIEW__` を `true` に置き換えた vitest の別設定で実行する。`npm test` の 1 回の実行で両方が走り、既定の実行ではプレビュー専用のファイルを除外する。手段は設計担当が決める | §3.2 |
| Q4=A | `scripts/theme-colors.test.ts` の CR-T4 で、存在しないロールの例外の正規表現を `readTokenValues` 由来の文言(「必須トークン」を含む)に絞る。テストのみの変更 | §3.3 |
| Q5=A(gcloud) | `--max 1` と `--max-instances 1` は両方残し、意味の違い(サービス単位/リビジョン単位)をワークフローのコメントで明記する | §3.4 |
| Q5=A(robots) | `deploy/cloud-run/robots.txt` をクロール許可(`User-agent: *` / `Allow: /`)に変更し、検索避けは `X-Robots-Tag: noindex, nofollow` に一本化する。ファイルは残すため、Dockerfile と vite.config の `navigateFallbackDenylist` は変更しない | §3.5 |
| 担保 | 本番ビルドの `dist/assets/*.js` に `app-header__preview-badge`・`プレビュー` が 0 件であることを、機械的に検査する。対として、プレビュービルドの JS では `app-header__preview-badge` が 1 件以上あることを検査する | §6.4 |
| 整合 | #123 設計書の該当記述を今回の結論にそろえる改訂も本 Issue の範囲に含める。改訂は製造で行う | §4 |

統括が実物で確認し、設計担当も再確認した事実:

- `--max` はサービス単位、`--max-instances` はリビジョン単位の上限であり、Issue のいう「重複」ではない(§1.4 E2)。
- `__IS_PREVIEW__` は vite.config.ts の `define` で置換され、vitest でも `false` になる。そのため、既定の設定のままではテスト内でプレビュー状態に切り替えられない(§1.3 M3 で、既定の設定でプレビューのテストが失敗することを実測した)。
- `readStatusBarColors(tokensCss, 'no-such-role')` の例外は、`readTokenValues` の requiredRoles 検査が先に投げる(`scripts/theme-colors.ts` 45 行「…必須トークン --md-sys-color-${role} が見つかりません。」)。`readStatusBarColors` 自身の throw(90 行「--md-sys-color-${role} が取得できません。」)も現行の正規表現 `/--md-sys-color-no-such-role/` に一致する。このため、現行のテストでは発生元を識別できない。

### 1.2 参照した資料

- `docs/rules/02-design-protocol.md`・`docs/rules/05-verification-protocol.md`(対照実験、部分一致のコメント、`-t` の `:`)・`docs/rules/09-bundle-budget-protocol.md`・`docs/rules/advisory/G-04-verification-basics.md`
- [issue-123-cloud-run-preview.md](issue-123-cloud-run-preview.md)(§2.1・§3.1・§3.5・§4.2・§4.3・§5.2・§6.2・§7.1・§7.2・§8.1〜§8.5・§9.2・§9.5・末尾の注意事項)
- `deploy/cloud-run/nginx.conf`・`deploy/cloud-run/robots.txt`・`deploy/cloud-run/Dockerfile`
- `.github/workflows/preview-cloud-run.yml`(106〜119 行の `gcloud run deploy`)・`.github/workflows/ci.yml`(92 行で `npm test` を実行)
- `src/ui/screen/AppHeader.tsx`・`src/ui/screen/AppHeader.test.tsx`(185 行付近の CR-T5)
- `scripts/theme-colors.ts`・`scripts/theme-colors.test.ts`(121 行付近の CR-T4)
- `vite.config.ts`(`export default {...} satisfies UserConfig`。`test` キーはなく、vitest は現在このファイルを読む)・`tsconfig.node.json`(`files` に `vite.config.ts` 等を列挙)・`package.json`(`"test": "vitest run"`)

### 1.3 実測・実物調査の記録(設計担当が実行したもの)

**M1. nginx の `add_header` と `always` の挙動(ローカル Docker)**

- **環境:** `nginx/nginx-unprivileged:stable-alpine`(`nginx -v` は `nginx/1.30.8`)。
- **準備:** 作業ツリー外の一時ディレクトリに、`deploy/cloud-run/nginx.conf` から 2 種の長期・中期 `Cache-Control` の `always` だけを `sed` で外した設定を置いた。あわせて、ダミーの `index.html`・`assets/index-abc123.js`・`assets/decomposer_bg-abc.wasm`・`assets/sub/nested-abc.wasm`・`favicon.svg`・`robots.txt`・`sw.js` を用意した。
- **手順:** これらをボリュームでマウントしてコンテナを起動し、`curl -sI` で確かめた。比較のため、現行の設定でも 404 を確かめた。
- **後始末:** 終わったあとコンテナは削除した。イメージは pull したまま残している。

| パス | 変更後 | 現行設定 |
| --- | --- | --- |
| `/assets/index-abc123.js` | 200、X-Robots-Tag あり、`Cache-Control: public, max-age=31536000, immutable` | 同じ |
| `/assets/non-existent.js` | 404、X-Robots-Tag あり、**Cache-Control なし** | 404、`max-age=31536000, immutable`(不具合) |
| `/assets/decomposer_bg-abc.wasm` | 200、`application/wasm`、immutable | 同じ |
| `/assets/non-existent.wasm` | 404、X-Robots-Tag あり、**Cache-Control なし** | 404、immutable(不具合) |
| `/assets/sub/nested-abc.wasm` / `/assets/sub/non-existent.wasm` | 200・immutable / 404・Cache-Control なし | — |
| `/favicon.svg` | 200、`Cache-Control: public, max-age=3600` | 同じ |
| `/non-existent.js`・`/non-existent.wasm` | 404、X-Robots-Tag あり、Cache-Control なし | `/non-existent.js` は 404、`max-age=3600`(不具合) |
| `/robots.txt`・`/sw.js`・`/non-existent-route` | 200、`Cache-Control: no-cache` | 同じ |
| `If-Modified-Since` を付けた `/assets/index-abc123.js` | 304、immutable が付く | — |

`docker logs` に `warn`・`error`・`emerg` は出なかった。

**M2. 成果物検査・テストへの影響(grep)**

`git grep -n "Disallow\|robots" -- ':!docs/design' ':!package-lock.json'` でヒットしたのは次の 4 ファイルだけだった。

- `deploy/cloud-run/Dockerfile`
- `deploy/cloud-run/nginx.conf`
- `deploy/cloud-run/robots.txt`
- `vite.config.ts`(`navigateFallbackDenylist`)

robots.txt の本文を検査するテスト・スクリプト・CI はない。`docs/design/` 内で `Disallow`・`max-instances` を含むのは issue-123 設計書だけだった。

**M3. vitest の別設定でプレビューを実行する方式の実測(vitest 3.2.7)**

`node -e "console.log(require('vitest/package.json').version)"` の結果は `3.2.7` だった。

方法: `git archive HEAD` で作業ツリーの写しを作業ツリー外の一時ディレクトリに展開した。`node_modules` はシンボリックリンクで共有し、WASM の pkg はコピーした。そのうえで次を試した。作業ツリーには一切書き込んでいない。

| 試行 | 結果 |
| --- | --- |
| (a) `vitest.config.ts` で `test.projects` を使い、`default`(`*.preview.test.*` を除外)と `preview`(`define: { __IS_PREVIEW__: 'true' }`、`*.preview.test.*` のみ)の 2 プロジェクトに分ける | プレビューのテストは通った。しかし `src/ui/screen/EngineScreen.test.tsx`(happy-dom)の 12 件中 11 件が失敗した。プロジェクトを `default` の 1 つだけにしても同じく 11 件が失敗した。`test: {}` だけを merge した設定では 12 件すべてが通った。失敗はいずれも `AssertionError: expected null not to be null` で、画面内の要素(例: F32-U4a で操作する要素)が DOM に見つからないものだった。**原因は特定しておらず、実挙動未確認(§8 参照)。既存のテストが失敗する危険を避けるため、本 Issue では採用しない** |
| (b) `vitest.config.ts`(vite.config を `mergeConfig` し、`test.exclude` に `**/*.preview.test.{ts,tsx}` を加える)と `vitest.preview.config.ts`(vite.config を `mergeConfig` し、`define.__IS_PREVIEW__ = 'true'` と `test.include` をプレビュー専用にする)の 2 ファイルに分ける | `npx vitest run` は `Test Files 109 passed \| 1 skipped (110)`・`Tests 1550 passed \| 31 skipped (1581)` で、プレビュー専用のファイルは含まれなかった。`npx vitest run --config vitest.preview.config.ts` は `Test Files 1 passed (1)` だった。**採用する** |
| (c) (b) の除外がないとき | プレビュー専用のファイルが既定の実行に入り、`__IS_PREVIEW__` が `false` のため失敗した(`1 failed \| 109 passed \| 1 skipped (111)`)。除外が必要であることを確認した |
| (d) (b) で `AppHeader.tsx` の `{IS_PREVIEW && (` を `{false && (` にする | `npx vitest run --config vitest.preview.config.ts -t "CR-T5-2:"` が `AssertionError ... to contain '<span class="app-header__preview-badge">プレビュー</span>'` で失敗した。テストが変更を検出できることを確認した |
| (e) (b) の 2 ファイルを `tsconfig.node.json` の `files` に加え、`npx tsc -b` と `npx biome check vitest.config.ts vitest.preview.config.ts` を実行 | どちらもエラーなし |

**M4. 本番・プレビュービルドの初回 JS とバッジの文字列(M3 の写しで、(b) の設定ファイルを置いた状態)**

- 本番ビルド(`npm run build`。環境変数なし): 初回 JS は `assets/index-C18j3BON.js` 1 本(`modulepreload` なし)。`gzip -9 -c ... | wc -c` は **131,368 B** で、統括が main `8b0c83e` で実測した値とファイル名・サイズとも一致した。`grep -l "app-header__preview-badge" dist/assets/*.js` と `grep -l "プレビュー" dist/assets/*.js` はどちらも出力が空だった(終了コード 1)。
- プレビュービルド(`VITE_APP_ENV=preview VITE_SHARE_URL=https://preview.example.invalid/ npm run build`): `grep -l "app-header__preview-badge" dist/assets/*.js | wc -l` は `1` だった。

M3・M4 で使った一時ディレクトリは、実測後に削除した。

### 1.4 外部事実の確認記録

| ID | 前提とする外部事実 | 設計担当が実行したことと結果 | 判定 |
| --- | --- | --- | --- |
| E1 | nginx の `add_header` は、`always` がないと 404 には付かず、200・304 には付く | §1.3 M1 の Docker 実測(nginx 1.30.8) | 確認済み |
| E2 | `gcloud run deploy` の `--max` はサービス単位の上限(トラフィックを受けるリビジョン間で分配され、新リビジョンなしで変更できる)。`--max-instances` はリビジョン単位の上限(各リビジョンに固定され、変更すると新リビジョンになる) | `gcloud run deploy --help`(Google Cloud SDK 579.0.0)を実行した。`--max=MAX`・`--max-instances=MAX_INSTANCES` の説明が上記のとおりだった | 確認済み |
| E3 | Google は、noindex(meta または X-Robots-Tag)を効かせるには robots.txt でブロックしてはならないとしている。ブロックするとクローラーが noindex を読めず、リンクされた URL が検索結果に出ることがある | Web 取得で https://developers.google.com/search/docs/crawling-indexing/block-indexing を読んだ(HTTP 200)。冒頭直下の「Important」注記と「Debugging noindex issues」節に、この趣旨が書かれていた。「HTTP response header」節には、X-Robots-Tag が非 HTML のリソースにも使えるとある。最終更新日の表示はなかった | 確認済み |
| E4 | robots.txt はページを Google に出さないための仕組みではなく、ブロックした URL もリンクされれば索引されることがある | https://developers.google.com/search/docs/crawling-indexing/robots/intro を読んだ(HTTP 200)。「Understand the limitations of a robots.txt file」節に、この趣旨が書かれていた | 確認済み |
| E5 | vitest 3.2.7 で、`vitest.config.ts` があれば `vite.config.ts` より優先して読まれる。`--config` で別の設定を指定できる。`mergeConfig`・`configDefaults` は `vitest/config` から import できる | §1.3 M3(b) の実行結果(除外が効き、`--config` で別設定が動いた) | 確認済み |
| E6 | 実 Cloud Run(Google のフロントエンド経由)でも、404 に `Cache-Control` が付かない | 実行していない(Q2 で受け入れ条件の対象外) | 未確認 |

## 2. 変更対象ファイル一覧と変更禁止範囲

### 2.1 変更対象(これ以外は変更しない)

| ファイル | 種別 | 内容 | 節 |
| --- | --- | --- | --- |
| `deploy/cloud-run/nginx.conf` | 修正 | 3 箇所の長期・中期 `Cache-Control` から `always` を外し、コメントを 1 行追加する | §3.1 |
| `deploy/cloud-run/robots.txt` | 修正 | `Disallow: /` を `Allow: /` に変える | §3.5 |
| `vitest.config.ts` | 新規 | vite.config を merge し、既定の実行からプレビュー専用のテストを除外する | §3.2.1 |
| `vitest.preview.config.ts` | 新規 | vite.config を merge し、`__IS_PREVIEW__` を `true` にしてプレビュー専用のテストだけを実行する | §3.2.1 |
| `src/ui/screen/AppHeader.preview.test.tsx` | 新規 | CR-T5-2 | §3.2.2 |
| `package.json` | 修正 | `scripts.test` を 2 段の実行にする | §3.2.1 |
| `tsconfig.node.json` | 修正 | `files` に新しい 2 つの設定ファイルを加える | §3.2.1 |
| `scripts/theme-colors.test.ts` | 修正 | CR-T4 の例外の正規表現を絞る | §3.3 |
| `.github/workflows/preview-cloud-run.yml` | 修正 | `gcloud run deploy` の直前にコメントを追加する(フラグは変えない) | §3.4 |
| `docs/design/issue-123-cloud-run-preview.md` | 改訂 | 今回の結論にそろえる | §4 |

### 2.2 変更禁止範囲

- **`src/ui/screen/AppHeader.tsx`**: `IS_PREVIEW` 定数・`{IS_PREVIEW && ...}`・props を含め、1 文字も変えない。本番での DCE を保つため(Q3=γ)。
- **`src/ui/screen/AppHeader.test.tsx`**: 既存の CR-T5 を含め、変えない。
- **`vite.config.ts`**: 変えない(`define`・VitePWA・`navigateFallbackDenylist`・ビルドの出力を含む)。テスト用の設定は §3.2.1 の別ファイルに置く。
- **本番の GitHub Pages 配布**: `.github/workflows/deploy.yml`・`.github/workflows/ci.yml` と、本番ビルドの出力を変えない。本番の初回 JS は 131,368 B のまま変わらないこと。
- **コンテナ・ビルド関連**: `deploy/cloud-run/Dockerfile`・`.dockerignore`・`public/` を変えない。
- **`scripts/theme-colors.ts`**: 実装は変えない(Q4 はテストのみ)。
- **`nginx.conf` のうち §3.1.1 の 3 行以外**: `no-cache` 系の location、`X-Robots-Tag` の行、`gzip`・`types`、location の構成を変えない。
- **`preview-cloud-run.yml` の `gcloud run deploy` のフラグ**: 追加・削除・順序の変更をしない。
- **`package.json` の `scripts.test` 以外**: 依存関係を含め、変えない。

## 3. 設計

### 3.1 nginx の 404 キャッシュ是正(`deploy/cloud-run/nginx.conf`)

#### 3.1.1 変更内容

次の 3 行から ` always` だけを削除する。値は変えない。

| location | 変更前 | 変更後 |
| --- | --- | --- |
| `location ^~ /assets/` | `add_header Cache-Control "public, max-age=31536000, immutable" always;` | `add_header Cache-Control "public, max-age=31536000, immutable";` |
| その内側の `location ~* \.wasm$` | 同上 | 同上 |
| 拡張子の location(`js`・`css`・`wasm`・`svg`・`png`・`ico`・`txt`・`json`・`webmanifest`) | `add_header Cache-Control "public, max-age=3600" always;` | `add_header Cache-Control "public, max-age=3600";` |

- 各 location の `add_header X-Robots-Tag "noindex, nofollow" always;` は変えない。
- `location ^~ /assets/` の直前に、次のコメントを 1 行追加する(文言は多少変えてよい)。

```nginx
    # 長期・中期キャッシュは always を付けない(404 等のエラー応答にキャッシュを付けないため。200/304 には付く)
```

#### 3.1.2 期待する挙動(§1.3 M1 で実測済み)

- 200・304 には、従来どおり `Cache-Control` が付く。
- 404 には `Cache-Control` が付かず、`X-Robots-Tag: noindex, nofollow` は付く。

#### 3.1.3 `no-cache` 系 location は変更しない(判断と理由)

対象は `location = /robots.txt`・`location = /manifest.webmanifest`・`index.html|sw.js|registerSW.js|workbox-*.js`・`location /` の `Cache-Control "no-cache" always;` で、いずれも変えない。

- `no-cache` は再検証を強制するだけなので、404 に付いても誤って長くキャッシュされることはない。
- `sw.js`・`workbox-*.js` がデプロイの切り替え中に一時的に 404 になっても、`no-cache` があればブラウザは次回に必ず取り直す。
- `location /` は `index.html` へフォールバックするので、通常は 404 にならない。

### 3.2 CR-T5-2: プレビュー時のバッジのテスト(γ)

#### 3.2.1 vitest の構成(§1.3 M3(b) で実測済み)

`test.projects` は使わない。M3(a) で既存の `EngineScreen.test.tsx` の 11 件が失敗したため(原因未特定・実挙動未確認。§8 参照)。代わりに、設定ファイルを 2 つに分け、`npm test` で順に実行する。

`vitest.config.ts`(新規。リポジトリルート):

```ts
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// プレビュー専用テスト(*.preview.test.*)は vitest.preview.config.ts で実行するため、既定の実行から除外する
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      exclude: [...configDefaults.exclude, '**/*.preview.test.{ts,tsx}']
    }
  })
);
```

`vitest.preview.config.ts`(新規。リポジトリルート):

```ts
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// プレビュービルドと同じく __IS_PREVIEW__ を true に置き換え、プレビュー専用テストだけを実行する
export default mergeConfig(
  viteConfig,
  defineConfig({
    define: { __IS_PREVIEW__: 'true' },
    test: { include: ['**/*.preview.test.{ts,tsx}'] }
  })
);
```

- `define.__IS_PREVIEW__` 以外の define キー(`__APP_VERSION__`・`__SHARE_URL__`)と、plugins 等のその他の設定は、vite.config.ts からそのまま引き継ぐ。
- vitest.config.ts があると、vitest は vite.config.ts より優先してこれを読む。merge するので、既定の実行の設定は現行と同じで、違いはプレビュー専用ファイルの除外だけになる。`npm run test:engine-mc` もこの設定を読むが、動作は実挙動未確認(設定の引き継ぎ方は現行と同じ構造)。

`package.json` の `scripts.test`:

```json
"test": "vitest run && vitest run --config vitest.preview.config.ts"
```

`tsconfig.node.json` の `files`: `"./vite.engine-bench.config.ts",` の直後に `"./vitest.config.ts",` と `"./vitest.preview.config.ts",` を加える。

#### 3.2.2 テスト(`src/ui/screen/AppHeader.preview.test.tsx`、新規)

- `vi.mock('../theme/use-theme', ...)` は、`AppHeader.test.tsx` 冒頭のものと同じ内容にする(`preference: 'auto'`・`resolved: 'light'`・`setPreference: () => {}`)。
- `describe('プレビュー識別バッジ (CR-T5)', ...)` の中に、次の 1 件を置く。
  - 名前: `it('CR-T5-2: プレビュー設定(__IS_PREVIEW__ = true)で AppHeader をレンダリングしたとき、タイトル横にプレビューバッジ(「プレビュー」)が含まれる', ...)`
  - 本体: `const html = renderToStaticMarkup(<AppStateProvider><AppHeader /></AppStateProvider>);` のあとに、次のアサーションを 1 つだけ書く。直前に、部分一致を使う理由を日本語のコメントで書く(05 号)。

```tsx
    // ヘッダー全体の HTML にはメニュー等も含まれるため、バッジ要素(class と文言が同じ要素にあること)を部分一致で検証する
    expect(html).toContain(
      '<span class="app-header__preview-badge">プレビュー</span>'
    );
```

- `AppHeader` には prop を渡さない。実物の `IS_PREVIEW` 定数と `define` を通して結線を検証するため(独立レビューの P2-3)。
- 既存の CR-T5(`AppHeader.test.tsx`、既定の設定、非プレビューではバッジがない)は変えない。CR-T5 と CR-T5-2 で、定数の true と false の両方を押さえる。

### 3.3 CR-T4: 例外の発生元を識別する(`scripts/theme-colors.test.ts`)

CR-T4 の最後の検査だけを、次のように変える。it の名前は変えない。

```ts
expect(() => readStatusBarColors(tokensCss, 'no-such-role')).toThrow(
  /必須トークン --md-sys-color-no-such-role が見つかりません/
);
```

`readTokenValues` の requiredRoles 検査(45 行)の文言だけに一致し、`readStatusBarColors` 自身の throw(90 行)には一致しない。

### 3.4 gcloud フラグのコメント(`.github/workflows/preview-cloud-run.yml`)

`- name: Cloud Run へデプロイ` の `run: |` の中で、`gcloud run deploy "${SERVICE}" \` の直前の行に、次のシェルコメントを追加する。行末が `\` で続く行の途中にはコメントを入れられないので、必ずコマンドの前に置く。フラグ・値・順序は変えない。

```bash
          # --max と --max-instances は重複ではない(両方とも残す):
          #   --max           サービス単位の最大インスタンス数。トラフィックを受ける全リビジョンで分け合い、新リビジョンなしで変更できる
          #   --max-instances リビジョン単位の最大インスタンス数。各リビジョンに固定され、変更すると新リビジョンになる
```

### 3.5 robots.txt の方針変更(`deploy/cloud-run/robots.txt`)

変更後の全文は次のとおり。

```text
User-agent: *
Allow: /
```

- 理由: robots.txt でブロックすると、クローラーが `X-Robots-Tag: noindex` を読めない。その結果、公開リポジトリ等から知られた URL だけが索引されることがある(E3・E4)。
- 検索避けは、全応答に付く `X-Robots-Tag: noindex, nofollow` に一本化する。
- ファイルは残し、Dockerfile・nginx の `location = /robots.txt`・`navigateFallbackDenylist` は変えない。

### 3.6 バンドル目標値(09 号)

- **基準値:** **131,368 B**(main `8b0c83e`、`dist/assets/index-C18j3BON.js`、`gzip -9`、`modulepreload` なし)。統括の実測値と、設計担当の M4 の実測値が一致した。
- **増分の積算:** 0 B。本番のバンドルに入るソースを変えないため。変えるのはテスト設定・テスト・nginx・robots.txt・ワークフローのコメントだけで、`AppHeader.tsx` は変更しない。M4 で、新しい設定ファイルを置いた状態でもファイル名(ハッシュ)とサイズが変わらないことを確かめた。
- **目標値:** **131,368 B**(基準値 + 0 B)。超過しても不合格にはしない。実測値を PR 本文に記録する(CR171-AC11)。

## 4. #123 設計書の改訂(製造で行う変更)

対象は `docs/design/issue-123-cloud-run-preview.md` で、次の各箇所を改訂する。ヒアリング確定事項(§2.1)は歴史記録なので書き換えず、注記を追記する。prop 化を前提にした記述は書かない。

| # | 箇所 | 変更内容 |
| --- | --- | --- |
| D1 | ヘッダー(`- 注記:` の行の後) | `- 改訂: Issue #171 で nginx の 404 キャッシュ、robots.txt の方針、gcloud フラグのコメント、CR-T4/CR-T5 のテスト構成を改訂([issue-171-cloud-run-followups.md](issue-171-cloud-run-followups.md))` を追加する |
| D2 | §2.1 表の H3 の行 | 確定内容の末尾に「※Issue #171 で robots.txt はクロール許可(`Allow: /`)へ変更し、検索避けは `X-Robots-Tag` に一本化した」を追記する。元の文は消さない |
| D3 | §3.1 末尾の「※ 将来 `vitest.config.ts` が分離されても…」の注記 | 次の 1 文を追記する: 「Issue #171 で `vitest.config.ts`・`vitest.preview.config.ts` を追加した。どちらも vite.config.ts を `mergeConfig` して `define` を引き継ぎ、プレビュー用は `__IS_PREVIEW__` だけを `true` に上書きする」 |
| D4 | §3.5 の 2.(`AppHeader.tsx` の DCE の説明)の直後 | 「この分岐は本番ビルドで DCE により除去されることを前提とする。プレビュー時の表示は、`AppHeader.tsx` を変えずに `vitest.preview.config.ts` で検証する(CR-T5-2、Issue #171)」を追記する |
| D5 | §4.2 の `deploy/cloud-run/robots.txt` のコードブロック | `Disallow: /` を `Allow: /` に変える。直後に「robots.txt でブロックすると noindex ヘッダーが読まれないため、クロールは許可し、検索避けは `X-Robots-Tag` に一本化する(Issue #171)」を 1 行で書く |
| D6 | §4.3 の箇条書き | 「長期・中期の `Cache-Control`(`immutable`・`max-age=3600`)には `always` を付けない(404 に付けないため)。`X-Robots-Tag` と `no-cache` には `always` を付ける」を 1 つ追加する |
| D7 | §4.3 の nginx.conf のコードブロック | 本設計書 §3.1.1 のとおり 3 行の ` always` を削除し、コメント行を追加して、実ファイルと一致させる |
| D8 | §5.2 のワークフロー骨子の `gcloud run deploy` | 本設計書 §3.4 のコメント 3 行を、実ファイルと同じ位置に追加する |
| D9 | §6.2 の表の `AppHeader.tsx` の行 | 「根拠」列の末尾に「Issue #171 時点でも、本番ビルドの `dist/assets/*.js`(全 JS)にバッジの文字列が 0 件であることを、CR-AC3 で検査し続ける」を追記する |
| D10 | §7.1 の表 | `deploy/cloud-run/robots.txt` の行の内容を `User-agent: *` / `Allow: /` に変える。`src/ui/screen/AppHeader.test.tsx` の行の直後に、**表の行として** 3 行を追加する(表を分断しない。列は既存のファイル・種別・内容に合わせる)。`src/ui/screen/AppHeader.preview.test.tsx`(新規、Issue #171。プレビュー時のバッジのテスト CR-T5-2)、`vitest.config.ts`(新規、Issue #171。既定の実行からプレビュー専用テストを除外)、`vitest.preview.config.ts`(新規、Issue #171。`__IS_PREVIEW__` を `true` にして CR-T5-2 を実行) |
| D11 | §7.2 の表の CR-T4 の行 | 末尾に「(例外の文言が `必須トークン --md-sys-color-<ロール> が見つかりません` に一致することで、発生元を識別する。Issue #171)」を追記する |
| D12 | §7.2 の表の CR-T5 の行の後 | 行を追加する: ID `CR-T5-2`、対象 `src/ui/screen/AppHeader.preview.test.tsx`(`vitest.preview.config.ts` で実行)、内容「`__IS_PREVIEW__` を `true` に置き換えた設定で `AppHeader` をレンダリングしたとき、`<span class="app-header__preview-badge">プレビュー</span>` が含まれる」 |
| D13 | §8.1 の `npm test` の項目 | `CR-T1`〜`CR-T6` の列挙に `CR-T5-2` を加える。「`npm test` は既定の設定とプレビュー用の設定(`vitest.preview.config.ts`)を順に実行する」を補う |
| D14 | §8.2 CR-AC3 | 既存の `grep -l "app-header__preview-badge" dist/assets/*.js` と `grep -l "プレビュー" dist/assets/*.js` が空である項目は**維持する**(文言は変えない) |
| D15 | §8.3 CR-AC5 | 「`grep -l "app-header__preview-badge" dist/assets/*.js \| wc -l` が 1 以上であること(CR-AC3 の対)」を追加する |
| D16 | §8.4 CR-AC7 の 2. | 期待する本文を「`User-agent: *` と `Allow: /`(`Disallow` を含まない)」に変える |
| D17 | §8.4 CR-AC7 の 6. | 期待に「`Cache-Control` ヘッダーがないこと」を加え、`curl -sI http://localhost:18080/non-existent.js` も対象に加える |
| D18 | §8.5 CR-AC9 の `gcloud run deploy` の項目 | 末尾に「`--max` と `--max-instances` の意味の違いを書いたコメントが、`gcloud run deploy` の直前にあること」を追記する |
| D19 | §9.2 の初回サービス作成コマンド | `gcloud run deploy "${SERVICE_NAME}" \` の直前のコメントに、「`--max` はサービス単位、`--max-instances` はリビジョン単位の上限(重複ではない)」を 1 行追加する。フラグは変えない |
| D20 | §9.5 の 3. の 1 つ目の箇条 | 「`robots.txt` に `Disallow: /` があること」を「`robots.txt` が `Allow: /` であること」に変える。「任意確認: `/assets/non-existent.js` が 404 で、`Cache-Control` がないこと(Issue #171)」を追加する |
| D21 | 末尾の「`vitest.config.ts` 分離時の注意」 | 「Issue #171 で分離済み。§3.1 の「グローバル定数の注入と型宣言」の注記のとおり、`define` を引き継いでいる」を追記する |

D1〜D21 以外の記述は変えない。

## 5. テスト一覧

| テスト ID | ファイル | 実行する設定 | 区分 | 内容 |
| --- | --- | --- | --- | --- |
| CR-T4 | `scripts/theme-colors.test.ts` | 既定 | 既存を強化 | §3.3 |
| CR-T5 | `src/ui/screen/AppHeader.test.tsx` | 既定 | 既存(変更なし) | 非プレビューではバッジがない |
| CR-T5-2 | `src/ui/screen/AppHeader.preview.test.tsx` | `vitest.preview.config.ts` | 新規 | §3.2.2 |

nginx・robots.txt・ワークフローには、自動テストを追加しない(Q2)。

## 6. 受け入れ条件

前提:

- リポジトリルートで実行する。WASM の pkg がない環境では、先に `npm run build:wasm` を実行する。
- Docker を使う項目は、最後に必ずコンテナとイメージを削除する。
- `grep -c` は 0 件のとき `0` を出力し、**終了コードは 1** になる。`grep -l`・`grep -n` は、0 件のとき出力が空で終了コードが 1 になる。0 件を期待する項目では、出力で判定する(終了コード 1 は合格)。

### 6.1 変更範囲と静的検査

- **CR171-AC1(変更範囲)**: `git diff --name-only main...HEAD` の出力が、§2.1 の 10 ファイルと、この設計書(`docs/design/issue-171-cloud-run-followups.md`)に収まっていること。`git diff --name-only main...HEAD -- src/ui/screen/AppHeader.tsx src/ui/screen/AppHeader.test.tsx vite.config.ts deploy/cloud-run/Dockerfile .dockerignore scripts/theme-colors.ts public .github/workflows/deploy.yml .github/workflows/ci.yml` の出力が空であること。
- **CR171-AC2(nginx.conf の差分)**: 次の 4 点を満たすこと。
  1. `grep -c 'max-age=31536000, immutable";' deploy/cloud-run/nginx.conf` が `2`。
  2. `grep -c 'max-age=3600";' deploy/cloud-run/nginx.conf` が `1`。
  3. `grep -nE 'Cache-Control "public, max-age=[0-9]+(, immutable)?" always' deploy/cloud-run/nginx.conf` の出力が空。
  4. `grep -c 'X-Robots-Tag "noindex, nofollow" always;' deploy/cloud-run/nginx.conf` が `8`、`grep -c 'Cache-Control "no-cache" always;' deploy/cloud-run/nginx.conf` が `4`(どちらも変更前と同じ)。
- **CR171-AC3(robots.txt)**: `cat deploy/cloud-run/robots.txt` の出力が `User-agent: *` と `Allow: /` の 2 行だけで、`grep -c Disallow deploy/cloud-run/robots.txt` が `0` であること。
- **CR171-AC4(ワークフロー)**:
  1. `ruby -ryaml -e 'YAML.load_file(".github/workflows/preview-cloud-run.yml")'` が、何も出力せず終了コード 0 で終わること。
  2. `grep -n -B4 'gcloud run deploy "${SERVICE}"' .github/workflows/preview-cloud-run.yml` の出力で、直前に `--max`(サービス単位)と `--max-instances`(リビジョン単位)を説明するコメントがあること。
  3. `grep -c -- '--max 1 \\' .github/workflows/preview-cloud-run.yml` と `grep -c -- '--max-instances 1 \\' .github/workflows/preview-cloud-run.yml` がどちらも `1` であること。
  4. `git diff main...HEAD -- .github/workflows/preview-cloud-run.yml | grep -E '^[-+][^-+]' | grep -vE '^\+\s*#'` の出力が空であること(追加はコメント行だけで、削除行がない)。
- **CR171-AC5(静的検査とテスト)**: `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` がすべて終了コード 0 で終わること。`npm test` の出力に、vitest の集計(`Test Files`)が 2 回出ること。
- **CR171-AC6(テストの振り分け)**:
  1. `npx vitest run` の `Test Files` の集計が、main で同じコマンドを実行したときと同じ件数であること(`8b0c83e` 時点では `109 passed | 1 skipped (110)`)。プレビュー専用のファイルが含まれないこと。
  2. `npx vitest run --config vitest.preview.config.ts` の集計が `Test Files  1 passed (1)`・`Tests  1 passed (1)` であること。出力に `src/ui/screen/AppHeader.preview.test.tsx` が出ること。
  3. `git diff main...HEAD -- package.json` の差分が、`scripts.test` の 1 行の置き換えだけであること。

### 6.2 ローカル Docker での HTTP 検証(Q2)

- **CR171-AC7(プレビュービルドとコンテナの起動)**:
  1. `VITE_APP_ENV=preview VITE_SHARE_URL=https://preview.example.invalid/ npm run build` が成功すること。
  2. `grep -l "app-header__preview-badge" dist/assets/*.js | wc -l` が `1` 以上であること(本番での 0 件と対になる検査)。
  3. `docker build -f deploy/cloud-run/Dockerfile -t mj3-preview-171:inspect .` が終了コード 0 で終わること。
  4. `docker run -d --name mj3-preview-171 -p 18080:8080 mj3-preview-171:inspect` で起動し、`docker ps --filter name=mj3-preview-171` で `Up` であること。
  5. `docker logs mj3-preview-171 2>&1 | grep -E '\[(warn|error|emerg)\]'` の出力が空であること。
- **CR171-AC8(200/404 の対)**: 次のコードブロックを実行する。各ブロックの出力(ヘッダー名は大文字小文字を区別しない)が、下の表の期待を満たすこと。

```bash
JS=$(ls dist/assets/*.js | head -1 | xargs basename)
WASM=$(ls dist/assets/*.wasm | head -1 | xargs basename)
for p in "/assets/$JS" /assets/non-existent.js "/assets/$WASM" /assets/non-existent.wasm \
         /favicon.svg /non-existent.js /non-existent.wasm; do
  echo "== $p"; curl -sI "http://localhost:18080$p" | grep -iE '^HTTP|^cache-control|^x-robots-tag|^content-type'
done
LM=$(curl -sI "http://localhost:18080/assets/$JS" | grep -i '^last-modified' | cut -d' ' -f2- | tr -d '\r')
echo "== 304"; curl -sI -H "If-Modified-Since: $LM" "http://localhost:18080/assets/$JS" | grep -iE '^HTTP|^cache-control'
```

  | # | ブロック | 期待 |
  | --- | --- | --- |
  | 1 | `== /assets/<JS>` | `HTTP/1.1 200`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control: public, max-age=31536000, immutable` |
  | 2 | `== /assets/non-existent.js` | `HTTP/1.1 404`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control` の行がない |
  | 3 | `== /assets/<WASM>` | `HTTP/1.1 200`、`Content-Type: application/wasm`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control` に `immutable` |
  | 4 | `== /assets/non-existent.wasm` | `HTTP/1.1 404`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control` の行がない |
  | 5 | `== /favicon.svg` | `HTTP/1.1 200`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control: public, max-age=3600` |
  | 6 | `== /non-existent.js` | `HTTP/1.1 404`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control` の行がない |
  | 7 | `== /non-existent.wasm` | `HTTP/1.1 404`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control` の行がない |
  | 8 | `== 304` | `HTTP/1.1 304`、`Cache-Control` に `immutable` |

- **CR171-AC9(変更していない location の回帰)**:
  1. `curl -sI http://localhost:18080/` → `200`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control: no-cache`。
  2. `curl -sI http://localhost:18080/sw.js` と `curl -sI http://localhost:18080/manifest.webmanifest` → どちらも `200`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control: no-cache`。manifest は `Content-Type: application/manifest+json`。
  3. `curl -sI http://localhost:18080/robots.txt` → `200`、`X-Robots-Tag: noindex, nofollow`、`Cache-Control: no-cache`。`curl -s http://localhost:18080/robots.txt` の本文が `User-agent: *` と `Allow: /` で、`Disallow` を含まないこと。
  4. `curl -sI http://localhost:18080/non-existent-route` → `200`、`X-Robots-Tag: noindex, nofollow`。
  5. 後始末: `docker rm -f mj3-preview-171 && docker rmi mj3-preview-171:inspect`。

### 6.3 テストの検出力(05 号・04 号: 対照実験 → 本番の判定)

一時的な改変は、項目ごとに `git checkout -- <ファイル>` で戻す。最後に `git status --porcelain` に一時変更が残っていないことを確かめる。

- **CR171-AC10(ミューテーション判定)**:
  1. **CR-T5-2 の対照実験**: `src/ui/screen/AppHeader.tsx` の 1 行目の前に `// 対照実験` を挿入する。`npx vitest run --config vitest.preview.config.ts -t "CR-T5-2:"` が成功すること(SURVIVED)。戻す。
  2. **CR-T5-2 の本番の判定(分岐の削除)**: `src/ui/screen/AppHeader.tsx` から、バッジの 3 行のブロック(`{IS_PREVIEW && (` から対応する `)}` まで)を削除する。同じコマンドが失敗すること(KILLED)。戻す。
  3. **CR-T5-2 の本番の判定(定数の結線)**: `src/ui/screen/AppHeader.tsx` の `const IS_PREVIEW = typeof __IS_PREVIEW__ !== 'undefined' && __IS_PREVIEW__;` を `const IS_PREVIEW = false;` に置き換える。同じコマンドが失敗すること(KILLED)。戻す。
  4. **CR-T4 の対照実験**: `scripts/theme-colors.ts` の 1 行目の前に `// 対照実験` を挿入する。`npx vitest run scripts/theme-colors.test.ts -t "CR-T4:"` が成功すること(SURVIVED)。戻す。
  5. **CR-T4 の本番の判定**: `scripts/theme-colors.ts` の `readTokenValues` 内にある `if (requiredRoles) { ... }` のブロックを、一時的にコメントアウトする。同じコマンドが失敗すること(KILLED。`readStatusBarColors` 側の「取得できません」の例外には新しい正規表現が一致しないため)。戻す。
  6. `git status --porcelain` に `src/ui/screen/AppHeader.tsx`・`scripts/theme-colors.ts` が出ないこと。1 と 4 のコマンドが再び成功すること。

### 6.4 本番で出ないことの担保とバンドル

- **CR171-AC11(本番ビルド)**: 環境変数なしで `npm run build` を実行し、次を満たすこと。CR171-AC7 で上書きされた `dist/` も、これで本番の内容に戻る。
  1. `grep -l "app-header__preview-badge" dist/assets/*.js` の出力が空であること。
  2. `grep -l "プレビュー" dist/assets/*.js` の出力が空であること。
  3. `test ! -e dist/robots.txt` が真であること。
  4. 初回 JS(`dist/index.html` の `<script type="module" src>` と `modulepreload` が指す JS)を `gzip -9 -c <ファイル> | wc -c` で計測し、基準値 131,368 B・実測値・増分・積算した増分(0 B)との差を PR 本文に記録すること(09 号。目標値の超過は不合格にしない)。
- **CR171-AC12(#123 設計書の整合)**:
  1. `grep -n 'Disallow' docs/design/issue-123-cloud-run-preview.md` のヒットが、D2・D5・D16・D20 等の経緯や否定の文脈に限られること(0 件でも可)。期待値として `Disallow: /` を求める記述が残っていないこと。
  2. `grep -nE 'max-age=[0-9]+(, immutable)?" always' docs/design/issue-123-cloud-run-preview.md` の出力が空であること。
  3. `grep -n 'CR-T5-2' docs/design/issue-123-cloud-run-preview.md` が、次の 4 か所でヒットすること: §3.5(D4)・§7.1 の表(D10)・§7.2 の表(D12)・§8.1(D13)。
  4. `grep -n 'isPreview' docs/design/issue-123-cloud-run-preview.md` の出力に、`AppHeader` の prop を前提にした記述がないこと(`buildConfig.isPreview` 等、既存の記述のヒットは可)。
  5. §4 の D1〜D21 がすべて反映されていること(1 行ずつ目視で確かめる)。
  6. `issue-171-cloud-run-followups.md` への相対リンクが実在すること。
- **CR171-AC13(ホームディレクトリ名の検査)**: `git diff main...HEAD | grep -nE '^\+.*/(Users|home)/'` と `git diff main...HEAD | grep -nF "$(basename "$HOME")"` の出力が、どちらも空であること。
- 注記(受け入れ条件外): main へのマージで、プレビューは自動でデプロイされる。任意確認として、公開 URL で CR171-AC8 の 2・4・6 と robots.txt の本文を確かめてもよい(E6。実挙動未確認)。

## 7. 要ヒアリング事項

なし。

## 8. 残留リスク・後続への引き継ぎ

- **`test.projects` を採用しなかったこと**: M3(a) で、`test.projects` を使うと `EngineScreen.test.tsx` の 11 件が失敗した。原因は特定していない(実挙動未確認。M3 は `node_modules` をシンボリックリンクにした写しで実行したため、その環境の影響の可能性も否定できない)。将来 projects へ移すときは、`EngineScreen.test.tsx` が通るかを先に確かめること。
- **`npm test -- <引数>` の挙動**: 引数は後段(プレビュー用の設定)にしか渡らない。特定のテストだけを実行するときは、`npx vitest run ...` を直接使う。
- **プレビュー専用ファイルの命名**: `*.preview.test.ts(x)` 以外の名前にすると、どちらの設定にも入らないか、既定の実行で失敗する。新しくプレビュー用のテストを足すときは、この命名に従う。
- **実 Cloud Run での挙動**: 実挙動未確認(E6)。マージ後の任意確認とする。
- **既存のブラウザキャッシュ**: 是正前に `/assets/` の 404 を immutable 付きで受け取ったブラウザには、その 404 が残りうる。ただし資産はハッシュ付きのファイル名なので、新しいビルドには影響しない。
- **robots.txt を Allow にした影響**: クローラーが巡回するようになるが、全応答に `X-Robots-Tag: noindex, nofollow` が付くので、索引されない想定(E3)。
- **CR171-AC10 の一時改変**: 戻し忘れに注意する(`git status --porcelain` での確認を必須にした)。
- **並行する #146 との重なり**: #146 も vitest の設定(テストの全体設定や `test:engine-mc`)を変更する見込みである。本 Issue が新しく作る `vitest.config.ts` と `package.json` の `test` と重なりうる。先にマージされた方に合わせて、もう一方は rebase が必要になる。
- 後続の Issue への引き継ぎ: 上記の #146 との調整のほかはなし。
