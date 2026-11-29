# Issue #146 設計書: テストの一過性の不具合(`onTaskUpdate` タイムアウト・D1-11a の速度閾値・172-T5)の解消

- 状態: 設計完了(設計承認: オーナー、2026-11-30。製造は AGY スキル式)
- 改訂: 第4版(第2版で独立レビュー(AGY Neon)の指摘 P0-1・P0-2・P1-1・P1-3〜P1-5・P2-1〜P2-4・P3-1 を反映。第3版で Q-A・Q-B のオーナー回答(2026-11-30)と P1-2 を反映。第4版で再レビューの指摘 N1〜N8 を反映)
- 設計担当モデル: Claude Opus 5.5
- 対象ブランチ: `fix/issue-146-flaky-tests`(起点 `origin/main` d0de370。#171・#183 はマージ済み)
- Issue記号: `I146`(Epic 外の Issue の既存例 `I161` に合わせる)。既存テストを分割・改修するものは、元のテストの ID(`F31-…`・`D1-11a`・`172-T5`)を残す

## 1. 参照資料と確定事項

### 1.1 参照資料

| 資料 | 読み取った内容 |
| --- | --- |
| Issue #146 本文(`gh issue view 146`) | 事象1(全件通過でも Unhandled Error が出る)・事象2(D1-11a が負荷時に上限超過)。含まない: エンジン本体の変更 |
| 統括の予備調査(単独 20 回・3 並列 6 回・`afterEach` で `setImmediate` を挟む実験 6 回・`test:engine-mc` 1 回の生ログ) | 事象1の全文、各テストの所要時間(§1.4 M1) |
| `src/engine/engine.test.ts` | F31-A4(357 行)・F31-A5d(519 行)・F31-A4d(566〜631 行、`a4dCases` を `for` で `it` 化)。`npx vitest list src/engine/engine.test.ts` でテストは 31 件 |
| `src/engine/monte-carlo.test.ts` | `describe.skipIf(!process.env.ENGINE_MC)` の中に 4 件。`setup`(91 行)・`simulate`(247 行)・`expectMatch`(339 行)。検証は `expectMatch` の 3 件と ev の大小 2 件・`toBeCloseTo` 2 件。4 件目(制限なしモデルの比較)は報告用で `expect` がない |
| `src/ui/calc/result-state.test.ts` 161〜206 行 | D1-11a。3 手それぞれ 10 回測定し、最大値を `toBeLessThanOrEqual(100)`。テストの期限は指定なし(既定 5000 ms) |
| `docs/requirements.md` 78 行 | 【確定】点数計算は入力後すぐ(100ms 以内)に表示する |
| `src/ui/app-scroll.test.tsx` | 172-T5。`waitFor` は期限を指定していない(既定 1000 ms)。テストの期限も既定(5000 ms) |
| `src/ui/App.tsx` 32〜75 行 | `AppContent` は、5 画面(settings・scoring-table・license・help・engine)をそれぞれ `key` のない `<Suspense fallback={null}>` で包んで返す。`MainScreen` は `Suspense` に入れない。5 画面は `lazy(() => import(...))` |
| `src/ui/engine/use-engine-run.ts` 41 行 | `useEffect(() => () => runner.dispose(), [runner])`。`EngineScreen` のアンマウントで計算を取り消し、Worker を破棄する(`src/engine/client.ts` の `dispose` が `worker.terminate()`) |
| `src/ui/screen/HelpScreen.tsx` 64〜70 行(#183 で 46〜52 行から移動) | `HelpView` の `useEffect` で `focus === 'engine'` のとき `#help-engine` に `scrollIntoView`。#183 で `useLayoutEffect`(`ResizeObserver`)が加わった |
| `src/ui/screen/HelpScreen.scroll.test.tsx`(#183 で追加、happy-dom) | この Issue では変えない。happy-dom の環境のテストファイルは、これを含め 8 本(`grep -ln "vitest-environment happy-dom" -r src \| wc -l` → 8) |
| `vite.config.ts` | `export default {...} satisfies UserConfig`(vite の型)。`test` キーはない |
| `vitest.config.ts`・`vitest.preview.config.ts`(#171 で追加、`origin/main` にある) | どちらも `mergeConfig(viteConfig, defineConfig({...}))`。前者は `test.exclude` にプレビュー専用テスト(`**/*.preview.test.{ts,tsx}`)を加え、後者は `define.__IS_PREVIEW__ = 'true'`・`test.include` をプレビュー専用にする。vitest は `vitest.config.ts` を `vite.config.ts` より優先して読む |
| `package.json`(`origin/main`) | `"test": "vitest run && vitest run --config vitest.preview.config.ts"`、`"test:engine-mc": "ENGINE_MC=1 vitest run src/engine/monte-carlo.test.ts"` |
| `docs/design/issue-171-cloud-run-followups.md` | §1.3 M3(a): `test.projects` を使うと `EngineScreen.test.tsx` の 12 件中 11 件が失敗(原因未特定)。§8: `npm test -- <引数>` の引数は後段(プレビュー用)にしか渡らない |
| 業務標準 02・05・06・09、指導文書 G-04・G-10・G-11 | 権限境界、red 先行確認・対照実験、テスト名の規約(`-t` には `:` まで含める)、UI の必須制約(`App.tsx` の変更は色・トークン・部品に触れない)、初回 JS の目標値(`App.tsx` は初回チャンクに入る)、本番ビルドの確認での Service Worker・キャッシュの注意 |
| `src/ui/result/EngineButton.tsx` 20 行 | 計算画面への入口のボタンの文言は「計算」 |
| `docs/design/issue-183-help-scroll-margin.md` §3-5 | 本番ビルドのブラウザ確認の手順(ビューポート 375×667、`--port <空きポート> --strictPort`、Service Worker の回避、見出し位置の判定式) |
| `bench/engine/hands.ts` の C-05 | `19m22p345p678s468s4z`(14 枚、門前、抜き 0、開始向聴 2)。「概算」で約 7 秒(`docs/design/issue-139-ui.md` 16 行) |

### 1.2 ヒアリング済み確定事項(前提。再検討しない。オーナー承認 2026-11-29)

1. **Q1(事象1)= A案**: 全体の設定で、各テストの後にマクロタスクを1回挟む(setupFiles 等)。長い同期テスト(F31-A5d 等)を1ケース1本に分け、3倍の負荷でも1本 30 秒以内に収める。テストの検証内容は変えない。
2. **Q2**: `test:engine-mc` を範囲に含める。重い計算を Node のワーカー(worker_threads 等)で実行して本体のイベントループを止めず、終了コード 0 にする。
3. **Q3(事象2)**: 「10回の最大が 100 ms 以下」という基準は変えない。上限を超えたときだけ、測定を最大2回やり直す(最初を含め最大3回)。
4. **Q4(完了条件の検証)**: 単独で `npm test` を 20 回連続で実行して 0 回。加えて、3 並列で数回実行しても 0 回。
5. **Q5**: 172-T5 を事象3として範囲に含める。原因を確かめたうえで、遅延読込を待つ `waitFor` の期限を明示するなどで対処する。
6. **含まない**: エンジン本体(`src/engine` の本体・`wasm/`)の変更。
7. **Q-A(オーナー回答 2026-11-30「いずれも提案通りでお願いします。」)**: 各テストの後に、20 ms の `setTimeout` を1回挟む。タイマーは `node:timers` から取る。
8. **Q-B(同上)= 案1**: `src/ui/App.tsx` の `AppContent` で、5 画面の `Suspense` に `key={screen}` を付ける。172-T5 のテストにも待ち時間を明示する。**この Issue の範囲を製品コード(`App.tsx`)に広げる根拠はこの確定事項である。** 回帰確認(172-T5・`HelpScreen.scroll.test.tsx`・`EngineScreen` のテスト一式・本番ビルドでのブラウザ確認)と、読込中の見た目が空白のままであること・Worker の破棄が遅れないことの確認を受け入れ条件に含める。

### 1.3 発生記録(統括からの報告)

| 時期 | 場面 | 事象 | 負荷 | 再実行 |
| --- | --- | --- | --- | --- |
| #138(PR #145)の製造・検収 | `npm test` | Unhandled Error(製造5回中1回・統括3回中1回)。D1-11a が 119 ms | 不明 | 他の回は通過 |
| #146 の予備調査 | `npm test` の単独 20 回 / 3 並列 6 回 | 単独 0/20。3 並列で 6/6 が `Timeout calling "onTaskUpdate"`、D1-11a が 5/6 で超過(117〜294 ms) | 3 並列 | — |
| #146 の予備調査 | `npm run test:engine-mc` | 4 件通過・`Errors 1`・rc=1(9 分 16 秒) | 単独 | — |
| #183 の検収 | `npm test` | 172-T5 が1回失敗 | ロードアベレージ約 100 | 単独では通過 |
| #171 の検収 | `npm test` | テストはすべて通過、`Timeout calling "onTaskUpdate"` で rc=1 | ロードアベレージ 32 | 2回目は rc=0 |

### 1.4 実測(設計担当が実行したもの。断りのないものは負荷なしの単独実行)

環境: macOS、12 コア(`sysctl -n hw.ncpu` → 12)、Node v24.20.0、vitest 3.2.7。負荷は `yes > /dev/null` を 36 本(コア数の3倍)並べて作った(ロードアベレージ 48〜154)。測定中は他のセッションの作業による負荷(ロードアベレージ 27 前後)もあった。M1〜M6 は main 8b0c83e、M7・M8 は `origin/main` d0de370 への rebase 後に測った。

**M1. 長い同期テストの所要時間(統括の生ログの JSON 集計)**

| テスト | 単独 20 回(最大) | 3 並列 6 回(最大) |
| --- | --- | --- |
| F31-A5d | 20.2 s | 56.5 s |
| F31-A4d: S3-06 M=1 | 12.6 s | 35.0 s |
| F31-A4 | 10.8 s | 29.9 s |
| F31-A5 | 3.7 s | 9.4 s |
| F31-A5e | 4.6 s | 4.9 s |
| その他すべて | 2 s 未満 | 3.3 s 未満 |

**M2. 長い同期テストの内訳**(`engine.test.ts` に区間ごとの時刻の記録を一時的に入れ、`npx vitest run src/engine/engine.test.ts -t "F31-A4|F31-A5d"` で測定。測定後に `git checkout` で戻した)

| テスト | 区間 | 所要 |
| --- | --- | --- |
| F31-A4(計 2.6 s) | ev の比較(`computeEngine` 3 回) / 差の不変条件 M=0・1・2 / `policy_discard` の検査 | 0.5 s / 0.0・0.0・0.4 s / 1.7 s |
| F31-A5d(計 14.7 s) | `28p12377s` の参照実装との一致 / 到達集合の検査 | 5.5 s / 3.3 s |
| | `34467s12z` の参照実装との一致 / 到達集合の検査 | 4.0 s / 1.8 s |
| F31-A4d S3-06 M=1(計 13.7 s) | T=6 / T=12 / T=18 の探索と検査 | 4.5 s / 4.6 s / 4.5 s |
| F31-A4d 2副露 M=1(計 3.1 s) | T=6 / 12 / 18 | 各 1.0 s |
| F31-A4d M=0(2件) | T=6 / 12 / 18 | 各 0.1 s 未満 |

F31-A4 は単独のファイル実行では 2.6 s だが、全体の実行では 10.8 s だった(M1)。差の原因は調べていない。

**M3. 事象1の発火条件**(一時ファイル `src/tmp146/block.test.ts` に「40 秒の同期ループ」のテストを2件並べ、一時的な設定ファイルで setupFiles だけを変えて実行。いずれも削除済み)

| 各テストの後の処理 | 負荷なし | 負荷あり(ロードアベレージ約 50) |
| --- | --- | --- |
| なし | `Timeout calling "onTaskUpdate"`・rc=1 | (未測定) |
| `setImmediate` を1回 | **`Timeout calling "onTaskUpdate"`・rc=1** | **同左・rc=1** |
| `setImmediate` を2回 | rc=0 | rc=0 |
| `setTimeout(…, 20)` を1回 | rc=0 | rc=0 |

1件だけ 75 秒の同期ループを持つテスト(別の一時ファイル)は、`Errors 1 error`・rc=1 だった。

仕組みについて分かっていること: vitest のランナーは、テストの開始・終了のたびに `updateTask` を呼び、`onTaskUpdate` の送信を 100 ms で間引く(`node_modules/@vitest/runner/dist/chunk-hooks.js` 1497 行 `throttle(sendTasksUpdate, 100)`、1498〜1505 行 `updateTask`)。RPC の期限 60 秒は送信の呼び出し時に始まる(§2 E2)。応答は、ワーカーのイベントループが回ったときにしか受け取れない。`setImmediate` 1回では足りず、`setTimeout(…, 20)` 1回で足りた理由(どの送信の応答が、どの時点で届くか)は確定していない。上の表の発火条件は実測である。

**M4. 全体の所要時間への影響**(`npx vitest run` 相当の全件を、setupFiles だけを変えた一時設定で各1回)

| setupFiles | 実時間 | 結果 |
| --- | --- | --- |
| なし | 59.15 s | 全件通過 |
| `setTimeout(…, 20)` | 58.81 s | 全件通過 |
| `setImmediate` を2回 | 60.80 s | D1-11a が 104.4 ms で失敗(設計担当が負荷をかけていない実行でも D1-11a が超過しうる例) |

`setTimeout(…, 20)` による遅れは、ばらつきに埋もれて測れなかった。ただし、`afterEach` はテストの `duration` の計測の内側で実行されるため(レビューの指摘。`chunk-hooks.js` の `runTest`)、各テストの `duration` には待ち時間(20 ms)が乗る。

**M5. `test:engine-mc` を子プロセスで計算する方式**(一時ファイル `tmp-probe-146/` に、`engine` を import して 75 秒の同期ループを回すスクリプトを置き、vitest のテストから `child_process.spawn` で `vite-node` を起動して `await` した。削除済み)

- `node_modules/.bin/vite-node tmp-probe-146/probe.ts`(`engine` を import)は、`TypeError: Failed to parse URL from /mj-3player-calc/wasm/engine/pkg/engine_bg.wasm` で失敗した。vite-plugin-wasm 3.6.0 は vitest 以外の SSR でないとき `fetch` で wasm を読む。vite-node 3.2.4 は `.wasm` を既定で `web` 変換にする(`getTransformMode`)。
- `node_modules/.bin/vite-node --options.transformMode.ssr='\.wasm$' tmp-probe-146/probe.ts` は成功した(出力 `{"limits":35,"presets":1,"f":"function"}`)。
- 子プロセスで 75 秒の同期ループを回しても、vitest のテストは `✓ child busy 75s 75492ms`・`Test Files 1 passed (1)`・rc=0 で、Unhandled Error は出なかった。同じループをテストの中で直接回すと `Errors 1 error`・rc=1 だった。
- 子プロセス内の `process.argv[2]` に、spawn で渡した最初の引数が入ることを確認した(75000 を渡して 75 秒ループした)。
- 統括の `test:engine-mc`(main 8b0c83e)のログから、`MC ` で始まる行は 36 行、`LC_ALL=C sort` 後の SHA-256 は `3a5fba76970e14f7a89be5cd6cf68f3896f942b2e5e5d8632e404ff8839d38d5`。`| C-0` で始まる行(制限なしモデルとの比較表)の同じ値は `71d136080da703f7f481d33cf8534a4e92debf076e46b30739568dcb111fc98b`。所要は 4 件で 553.9 s(うち制限なしモデルの比較が 340.4 s、C-02 の制限なしの探索1回が 154.3 s)。`monte-carlo.test.ts`・`src/engine`・`wasm/` は #171・#183 で変わっていない(`git diff --name-only 8b0c83e origin/main` に含まれない)。

**M6. 172-T5 の原因**(テストの写しに各 `waitFor` の所要時間の記録を入れ、`App.tsx`・`HelpScreen.tsx`・`EngineScreen.tsx` に一時的に `console.log` を入れて測定。すべて戻した。main 8b0c83e で測定)

- 負荷なし: 4 つの `waitFor` は 30〜42 / 266〜276 / 3〜12 / 3〜5 ms で通った。ただし、写しを作って最初の1回は、手順5(2回目の open-help)の `waitFor` が通らず、テストの期限 5000 ms で失敗した。
- 負荷あり(ロードアベレージ 48〜154): 手順5で **5 回中 5 回**失敗した。そのときの記録は `["scrollTo","scrollTo","scrollIntoView","scrollTo","scrollTo"]` で、2回目の Help の `scrollIntoView` がない。`#help-engine` は DOM にあった。
- **`waitFor` の期限を 30000 ms にしても失敗した**。統括の見立て(既定の 1000 ms では遅延読込が間に合わない)は、原因ではなかった。
- 失敗時は、`EngineScreen` の遅延読込が手順2〜5のあいだ終わっていなかった(`EngineScreen` が一度も描画されない)。2回目の `HelpScreen` は描画され、`App` の `scrollTo` も呼ばれたが、`HelpView` の `useEffect` が実行されなかった。
- **原因**(独立レビュー P1-2 の `react-dom` の読みと、統括の最小の再現テストによる): `AppContent` は 5 画面とも `key` のない `<Suspense>` を同じ位置に返すため、画面を切り替えても同じ `Suspense` が再利用される。表示中の画面(手順3の Help)から**未読込の画面**(手順4の Engine)へ切り替えると、`Suspense` は新しい画面の読込を待つあいだ、前の画面(Help)を**アンマウントせずに非表示のまま残す**。その状態で前の画面(Help)へ戻すと、残っていた `HelpView` が再表示されるだけで**再マウントされず**、`focus` も変わらないので `useEffect(…, [focus])` が再実行されない。
- 統括の再現テストの結果: `key` のない `Suspense` では、表示中の lazy 画面 B から未読込の lazy 画面 A へ切り替えると B は DOM に残り、B へ戻しても B の `useEffect` は再実行されない。`Suspense` に `key` を付けると、B はアンマウントされ、戻すと再マウントされて `useEffect` が再実行される。
- 対処の確認(第1版の案。第3版では採らない): 手順2と手順4の `waitFor` に「`.engine-screen` が DOM にある」を加え(各 `waitFor` の期限 30000 ms)、負荷あり(ロードアベレージ最大 154)で 5 回中 5 回通った。そのときの手順2の所要は 563〜1563 ms で、既定の 1000 ms を超えることがあった。第3版では原因(`Suspense` の再利用)を `key` で断ち、この条件は加えない(M8-3)。
- アプリの実際の操作への影響: `open-help` を出すのは `EngineScreen.tsx` 67 行だけで、`EngineScreen` が描画される前には押せない。ただし、同じ構造により、未読込の画面へ切り替えたとき前の画面のアンマウント(`useEffect` の後始末。計算画面なら Worker の破棄)が、新しい画面の読込が終わるまで遅れる(M8 で実測)。

**M7. rebase 後の設定と環境の確認**(`origin/main` d0de370。`vite.config.ts` を一時的に書き換え、一時ファイル `src/tmp146/` を置いて実行。終了後に `vite.config.ts` をバックアップから戻し、`src/tmp146/` を削除した)

一時的な setupFiles(`src/tmp146/setup.ts`)は、読み込み時の `globalThis.setTimeout` が `node:timers` の `setTimeout` と同じ関数かどうかと、環境(`typeof window`)を出力し、各テストの後に `AFTER_EACH` を出力するものにした。`vite.config.ts` には先頭の `/// <reference types="vitest/config" />` と `test: { setupFiles: ['./src/tmp146/setup.ts'] }` を加えた。

1. `npx tsc -b` → rc=0。
2. `npx vitest run src/tmp146/dom.test.ts src/tmp146/node.test.ts src/tmp146/node.preview.test.ts`(既定で `vitest.config.ts` を読む)→ `Test Files 2 passed (2)`・`Tests 3 passed (3)`。`node.preview.test.ts` は除外された。`AFTER_EACH` が 3 回出た。
   - happy-dom の環境のファイル(`// @vitest-environment happy-dom`)での出力: `SETUP env=dom sameAsNode=true src=function setTimeout(callback, after, ...args) { validateFu…`。**setupFiles の読み込み時点では、happy-dom の環境でも `globalThis.setTimeout` は Node の関数だった**(window の関数には差し替わっていなかった)。
   - node の環境のファイルでも `sameAsNode=true`。
   - happy-dom の環境のテストの中で `vi.useFakeTimers()` の後に `node:timers` の `setTimeout(r, 20)` を `await` すると、期限 3000 ms 以内に解決した(`NODE_TIMERS_FIRED_UNDER_FAKE … true`)。**fake timers は `node:timers` から import した関数を置き換えなかった。**
3. `npx vitest run --config vitest.preview.config.ts src/tmp146/node.preview.test.ts` → `Test Files 1 passed (1)`・`Tests 1 passed (1)`、`AFTER_EACH` が 1 回、`SETUP env=node sameAsNode=true …`。プレビュー用の設定も setupFiles を1回だけ引き継いだ。
4. `-t` の扱い: テスト名 `I146-X(a b): dom` に対し、`npx vitest run src/tmp146/dom.test.ts -t "I146-X(a b):"` → `Tests 2 skipped (2)`(一致しない)。`-t "I146-X\(a b\):"` → `Tests 1 passed | 1 skipped (2)`。**`-t` は正規表現として扱われる。**

**M8. `Suspense` に `key={screen}` を付けたときの挙動**(`origin/main` d0de370。`src/ui/App.tsx` の `AppContent` 内の 5 か所の `<Suspense fallback={null}>` を一時的に `<Suspense key={screen} fallback={null}>` に書き換え、終了後にバックアップから戻した。一時テストは削除済み)

1. 読込中の見た目と Worker の破棄の時点: 一時テスト(happy-dom)で、`vi.mock('../screen/HelpScreen', async importOriginal => { await gate; return importOriginal(); })` により Help の読込を保留にし、`vi.mock('../engine/engine-run', …)` で `createEngineRunner` の戻り値の `dispose` を記録付きに包んだ。engine へ遷移して `.engine-screen` の描画を待ち、`open-help` を出して 200 ms 待ったあとの状態を記録し、その後に保留を解いた。

   | | 保留中(Help の読込が終わる前)の記録 | 保留中の DOM | 保留を解いた後の記録 |
   | --- | --- | --- | --- |
   | `key` なし(現行) | `["help-import-start"]`(**dispose が呼ばれていない**) | `.engine-screen` が残り、`style.display` が `none`。コンテナの `innerHTML` は 2060 文字 | `["help-import-start","help-import-done","dispose","scrollIntoView"]` |
   | `key={screen}` | `["dispose","help-import-start"]`(切り替えた時点で dispose) | `.engine-screen` はなく、コンテナの `innerHTML` は空文字列 | `["dispose","help-import-start","help-import-done","scrollIntoView"]` |

   どちらも、読込中は何も見えない(`key` なしは前の画面が `display: none`、`key` ありは空)。
2. 回帰: `key={screen}` の状態で `npx vitest run src/ui/screen/HelpScreen.scroll.test.tsx src/ui/screen/EngineScreen.test.tsx src/ui/app-scroll.test.tsx` → `Test Files 3 passed (3)`・`Tests 19 passed (19)`(6 件・12 件・1 件)。
3. 負荷下の 172-T5(テストファイルは `origin/main` のまま変えていない。負荷は `yes` をコア数の3倍 = 36 本):
   - `key={screen}` あり: `npx vitest run src/ui/app-scroll.test.tsx` を 12 回実行し、**12 回とも通った**(ロードアベレージ 12〜49。うち連続した 7 回は 35〜49)。
   - 続けて同じ負荷のまま `App.tsx` を元に戻す(`key` なし)と、**3 回とも失敗した**(ロードアベレージ 50〜51)。
   - したがって、`key` だけで 172-T5 は負荷下でも通り、`.engine-screen` を待つ条件は要らない。

**M9. 初回 JS と、`test` キーを加えた `vite.config.ts` の扱い**(`origin/main` d0de370。測定用のスクリプトで `npm run build` の後、`dist/index.html` の `<script type="module" src>` と `<link rel="modulepreload" href>` が指す JS を `gzip -9 -c <file> | wc -c` で測って合計した。`modulepreload` はなかった。`App.tsx`・`vite.config.ts` はバックアップから戻し、最後に元の状態で再ビルドした)

| 状態 | 初回 JS(gzip -9) |
| --- | --- |
| `origin/main` d0de370(2回) | 131,366 B・131,366 B(`assets/index-6eS4n1CQ.js` のみ) |
| `App.tsx` の 5 か所に `key={screen}` | 131,367 B(+1 B) |
| 上に加え、`vite.config.ts` に型参照と `test: { setupFiles: [一時ファイル] }` | 131,367 B(+1 B。`vite.config.ts` の変更は初回 JS に影響しない)。ビルドのログに `warn`・`error` の文字はなく、setupFiles の一時ファイル(読み込まれると `SETUP_LOADED` を出力する)はビルド中に読み込まれなかった |

`test` キーを加えた `vite.config.ts` のまま、`node node_modules/vite-node/vite-node.mjs --options.transformMode.ssr='\.wasm$' <engine を import する一時スクリプト>` → `PROBE_OK 35`・rc=0。`SETUP_LOADED` は出なかった(vite-node は setupFiles を読み込まない)。

09 号の「現在の基準値」の表の 131,293 B(v2.0.0)と、上の基準値 131,366 B の差 +73 B は、v2.0.0 以降のマージ(#161・#171・#173/#172・#183 等)の累積で、内訳は調べていない。

### 1.5 設計判断と根拠

| 判断 | 根拠 |
| --- | --- |
| 各テストの後に `setTimeout(resolve, 20)` を1回挟む(確定事項7) | M3: `setImmediate` 1回では、40 秒のテストが2件続くと負荷の有無にかかわらず発火する。`setTimeout(…, 20)` 1回と `setImmediate` 2回は負荷ありでも通った。M4: 全体の所要時間への影響は測れないほど小さい |
| タイマーは `node:timers` から import した関数を使う(手段が `setTimeout`・`setImmediate` のどちらになっても同じ) | M7-2: `node:timers` の関数は fake timers に置き換えられない。環境(happy-dom)が `globalThis` のタイマーを差し替えても影響を受けない。M7-2 では setupFiles の時点の `globalThis.setTimeout` も Node の関数だったが、happy-dom の版の更新で変わりうるので、`globalThis` に頼らない。`vi.useFakeTimers()` を使うテストが2ファイルある(`src/ui/engine/engine-run.test.ts`・`src/pwa/use-pwa-update.test.ts`) |
| setupFiles を `vite.config.ts` の `test` キーに置く | `vitest.config.ts`・`vitest.preview.config.ts` はどちらも `mergeConfig(viteConfig, …)` する。M7-2・M7-3 で、両方の設定が setupFiles を1回だけ引き継ぐことを確かめた。`vitest.config.ts` に書くと、プレビュー用の設定には別に書く必要があり、2か所になる |
| 長いテストの分け方は M2 の区間に合わせる | 1件の最大は F31-A5d の参照実装との一致(単独 5.5 s)。3 並列の伸び(M1 で約 2.8 倍)を掛けても 30 秒を下回る見込み。見込みは AC7 で実測する |
| 分割後のテスト名に正規表現の記号(`(`・`)` 等)を使わない | M7-4。05 号は `-t` に `:` まで含めて1件を指定する運用を定めており、名前に記号があるとエスケープが要る |
| `test:engine-mc` の計算は `vite-node` の子プロセスで行う | M5。worker_threads で TypeScript と wasm を読むには vite の変換を自前で組む必要がある。`vite-node` の CLI は既に `gen:theme`・`icons:gen` で使っており、確定事項2の「worker_threads 等」に含まれる別プロセスとして扱う |
| モンテカルロの検証(`expect`)はテストファイルに残し、子プロセスは数値だけを返す | 確定事項1・2の「検証内容は変えない」。乱数の種と計算は変えないので、出力の `MC ` 行が main と一致することで、計算が変わっていないことを確かめられる(M5 のハッシュ) |
| D1-11a は手ごとに再測定し、テストに期限 30 秒を明示する | 確定事項3。測り直しで所要時間が延び、既定の 5000 ms に当たりうる(レビュー P0-2) |
| 5 画面の `Suspense` に `key={screen}` を付ける(確定事項8) | M6 の原因(`Suspense` の再利用)を断つ。M8-1: 未読込の画面へ切り替えた時点で前の画面がアンマウントされ、dispose が遅れない。読込中は空のまま。M8-3: `key` だけで 172-T5 が負荷下でも通る。読込済みの画面どうしの切り替えは、子の型が違うので現行でもアンマウントされており、変わらない |
| 172-T5 のテストは待ち時間の明示だけにし、`.engine-screen` を待つ条件は加えない | M8-3。期限の明示は、負荷時に遅延読込が 1 秒を超えること(M6 の対処の確認で手順2が最大 1563 ms)への備え |
| 読込中の見た目と dispose の時点を、常設のテスト(I146-K1)で確かめる | M8-1 の方法は決定的(読込の保留を自分で解く)で、`key` を外すと落ちる。ブラウザでは読込を確実に遅らせる手段が限られるので、ブラウザ確認(AC15)は往復と計算中の遷移の回帰に絞る |

## 2. 外部事実の確認記録

| # | 事実 | 実行したコマンドと結果 | 状態 |
| --- | --- | --- | --- |
| E1 | 各パッケージの版 | `node -e "for (const p of ['vitest','vite-node','vite','happy-dom','@testing-library/react']) console.log(p, require(p+'/package.json').version)"` → `vitest 3.2.7`・`vite-node 3.2.4`・`vite 6.4.4`・`happy-dom 21.0.4`・`@testing-library/react 16.3.3`。`grep '"version"' node_modules/vite-plugin-wasm/package.json` → `3.6.0`。`node -v` → `v24.20.0` | 確認済み |
| E2 | vitest の RPC の期限が 60 秒 | `grep -n "DEFAULT_TIMEOUT" node_modules/vitest/dist/chunks/index.B521nVV-.js` → `3:const DEFAULT_TIMEOUT = 6e4;`・`21:    timeout = DEFAULT_TIMEOUT`。設定項目で変えられるかは調べていない(統括の調査では設定項目なし) | 値は確認済み。設定不可は未確認 |
| E3 | `vite.config.ts` の `test.setupFiles` が、`origin/main` の `vitest.config.ts`・`vitest.preview.config.ts` に1回だけ引き継がれる。型参照を加えれば `tsc -b` が通る | M7-1〜M7-3(`npx tsc -b` → rc=0。既定の設定で `AFTER_EACH` 3 回 / テスト 3 件、プレビュー用の設定で 1 回 / 1 件) | 確認済み |
| E4 | `vite-node` の CLI で `engine`(wasm)を読むには `--options.transformMode.ssr='\.wasm$'` が要る | `node_modules/.bin/vite-node tmp-probe-146/probe.ts` → `TypeError: Failed to parse URL from /mj-3player-calc/wasm/engine/pkg/engine_bg.wasm`。`node_modules/.bin/vite-node --options.transformMode.ssr='\.wasm$' tmp-probe-146/probe.ts` → `{"limits":35,"presets":1,"f":"function"}`(M5) | 確認済み |
| E5 | `vite-node` の実行ファイルの位置 | `node -e "console.log(JSON.stringify(require('./node_modules/vite-node/package.json').bin))"` → `{"vite-node":"./vite-node.mjs"}`。`node -e "const r=require('module').createRequire(process.cwd()+'/');console.log(r.resolve('vite-node/package.json'))"` → `<worktree>/node_modules/vite-node/package.json`。`npm ls vite-node` → `` `-- vitest@3.2.7 `` の下に `vite-node@3.2.4`(直接の devDependencies ではない) | 確認済み |
| E6 | `@testing-library/react` の `waitFor(cb, { timeout })` | M6 の写しで `await waitFor(fn, { timeout: 3000 })` を4か所に使い、`npx vitest run <写し>` が 3 回とも `Tests 1 passed (1)`。`{ timeout: 30000 }` で負荷ありの5回が `Tests 1 passed (1)`(§1.4 M6 の対処の確認) | 確認済み |
| E7 | `vite build` が `test` キーを無視する | M9(`test` キーを加えた状態で `npm run build` が成功し、初回 JS は `key` だけの状態と同じ 131,367 B。setupFiles の一時ファイルは読み込まれなかった) | 確認済み |
| E8 | `vi.useFakeTimers()` が `node:timers` から import した `setTimeout` を置き換えない | M7-2(happy-dom の環境、`vi.useFakeTimers()` の後に `node:timers` の `setTimeout(r, 20)` が 3000 ms 以内に解決) | 確認済み(`setTimeout` のみ。`setImmediate` は未確認) |
| E9 | `vitest -t` は正規表現として扱われる | M7-4(`-t "I146-X(a b):"` → `Tests 2 skipped (2)`、`-t "I146-X\(a b\):"` → `Tests 1 passed \| 1 skipped (2)`) | 確認済み |
| E10 | happy-dom の環境で、setupFiles の読み込み時点の `globalThis.setTimeout` | M7-2(`SETUP env=dom sameAsNode=true`。Node の関数のまま)。レビューは静的な読みで window の関数に差し替わると指摘したが、実物では差し替わっていなかった | 確認済み(happy-dom 21.0.4・vitest 3.2.7) |
| E11 | `onTaskUpdate` の送信の間引き | `grep -n "function updateTask\|sendTasksUpdateThrottled\|onTaskUpdate" node_modules/@vitest/runner/dist/chunk-hooks.js` → `1497:const sendTasksUpdateThrottled = throttle(sendTasksUpdate, 100);`・`1498:function updateTask(event, task, runner) {`・`1505:	sendTasksUpdateThrottled(runner);` | 確認済み |
| E12 | `engine.test.ts` の現行のテスト数 | `npx vitest list src/engine/engine.test.ts 2>/dev/null \| grep -c "engine.test.ts"` → `31` | 確認済み |
| E13 | `vi.mock` の非同期のファクトリで、`lazy` の動的 import を保留にできる | M8-1(保留中の記録が `help-import-start` だけで、`help-import-done` は保留を解いた後に出た) | 確認済み(vitest 3.2.7) |
| E14 | `vite-node` は `vite.config.ts` の `test` キーを使わず、setupFiles を読み込まない | M9(`test` キーを加えた状態で子プロセスと同じ引数の `vite-node` が rc=0 で、`SETUP_LOADED` が出なかった)。AC8 でも確かめる | 確認済み |

## 3. 変更対象と仕様

### 3.1 変更ファイル

| ファイル | 種別 | 内容 | 節 |
| --- | --- | --- | --- |
| `vite.config.ts` | 修正 | 先頭に型参照を1行、`test.setupFiles` を追加 | §3.2 |
| `src/test/yield-after-each.ts` | 新規 | 各テストの後にマクロタスクを挟む `afterEach` | §3.2 |
| `src/engine/engine.test.ts` | 修正 | F31-A4・F31-A5d・F31-A4d を分割 | §3.3 |
| `src/engine/monte-carlo.harness.ts` | 新規 | `monte-carlo.test.ts` から計算部分を移す。vitest を import しない | §3.4 |
| `src/engine/monte-carlo.child.ts` | 新規 | 子プロセスの入口 | §3.4 |
| `src/engine/monte-carlo.test.ts` | 修正 | 子プロセスを起動して結果を検証する | §3.4 |
| `src/ui/calc/result-state.test.ts` | 修正 | D1-11a の再測定と期限 | §3.5 |
| `src/ui/App.tsx` | 修正(製品コード) | 5 画面の `Suspense` に `key={screen}` | §3.6 |
| `src/ui/app-scroll.test.tsx` | 修正 | 172-T5 の待ち時間の明示 | §3.6 |
| `src/ui/app-suspense-key.test.tsx` | 新規 | I146-K1(読込中の見た目と dispose の時点) | §3.8 |

変えないもの: `package.json`(`test`・`test:engine-mc` とも)・`package-lock.json`・`tsconfig*.json`・`biome.json`・`vitest.config.ts`・`vitest.preview.config.ts`・`src/engine` の上記以外・`wasm/`・`src/ui` の上記以外(`HelpScreen.tsx`・`HelpScreen.scroll.test.tsx`・`EngineScreen.tsx`・`use-engine-run.ts` を含む)。

### 3.2 全体の設定(事象1)

`src/test/yield-after-each.ts`(新規。確定事項7):

```ts
import { setTimeout as nodeSetTimeout } from 'node:timers';
import { afterEach } from 'vitest';

// 各テストの後にマクロタスクを挟み、ワーカーと本体の RPC の応答を処理させる(Issue #146)。
// setImmediate 1回では、同期計算が長いテストが続くと vitest の RPC の期限(60 秒)を超えた。
// fake timers や happy-dom の差し替えを受けないよう、globalThis ではなく node:timers の関数を使う
const YIELD_MS = 20;

afterEach(
  () =>
    new Promise<void>(resolve => {
      nodeSetTimeout(resolve, YIELD_MS);
    })
);
```

- 各テストの `duration` には、挟んだ待ち時間(20 ms)が乗る(M4)。AC7-2 の 30 秒の判定には影響しない大きさである。

`vite.config.ts`:

- 1 行目の前に `/// <reference types="vitest/config" />` を入れる(`satisfies UserConfig` のまま `test` キーを書けるようにする。E3)。
- `worker: {...}` の後に次を加える。

```ts
  // vitest の全体設定。vitest.config.ts・vitest.preview.config.ts が mergeConfig でこれを引き継ぐ(Issue #146)
  test: {
    setupFiles: ['./src/test/yield-after-each.ts']
  }
```

- `vitest.config.ts`・`vitest.preview.config.ts` に `setupFiles` を書き足さない(`mergeConfig` は配列を連結するので、書くと2回実行される)。

### 3.3 長い同期テストの分割(`src/engine/engine.test.ts`)

検証(`expect` と、`expect` を含む補助関数 `assertPerTurnValid`・`assertDiffInvariant`・`expectMatchesReference` の呼び出し)は1つも足さず、1つも消さない。入力・オプション・`T`・ループで回す値(M=0・1・2、`Ts: [6, 12, 18]`、F31-A5d の `cases`)・期待値は変えない。新しいテスト名には、正規表現の記号(`(`・`)`・`[`・`]`・`.`・`*`・`+`・`?`・`|`・`^`・`$`・`\`・`{`・`}`)を ID の部分(`:` まで)に使わない(M7-4)。

**F31-A4** を3件にする。入力(`hand`・`input`・`T`)は `describe` 内の定数か、各 `it` から呼ぶ関数にまとめる。

| 新しいテスト名の先頭 | 中身(現行の区間) |
| --- | --- |
| `F31-A4-1:` | `computeEngine` 3 回、`assertPerTurnValid` 3 回、ev の比較 2 件 |
| `F31-A4-2:` | 差の不変条件 M=0・1・2 の `for` |
| `F31-A4-3:` | `policy_discard` で向聴を増やす打牌が現れないことの検査(M=2) |

**F31-A5d** を4件にする。`cases` の各要素について次の2件を作る(`for` で `it` を生成する。F31-A4d の書き方に合わせる)。

| 新しいテスト名の先頭 | 中身 |
| --- | --- |
| `F31-A5d-ref-${handStr}:` | `expectMatchesReference(input, T, opBt(m))` |
| `F31-A5d-reach-${handStr}:` | `withBack`・`noBack` の探索と、その後の検査(`try` 〜 `finally` の全体) |

`handStr` は `28p12377s`・`34467s12z`(記号を含まない)。

**F31-A4d** を、`(手, M)` ごとに次の4件にする(計 16 件)。手の短い名前 `key` を `a4dCases` の各要素に加える(S3-06 は `S3-06`、2副露 34467s12z は `2F-34467s12z`)。T ごとの到達集合は、`(key, M, T)` をキーにしたモジュール内の `Map` に覚える。

| 新しいテスト名の先頭 | 中身 |
| --- | --- |
| `F31-A4d-${key}-M${m}-T${T}:`(T = 6・12・18 の3件) | 現行の `for (const T of Ts)` の1回分(`rawSearch`・`assertDiffInvariant`・キーの集合・`expect(keys.size).toBe(...)`)を1つの関数にまとめて呼び、結果のキーの集合を覚える。参考測定の `console.log` は `A-4d参考 ${label} M=${m} T=${T}` と、その T の数だけを出す |
| `F31-A4d-${key}-M${m}-T6in12:` | 覚えた T=6・T=12 のキーの集合で、現行の包含の検査を行う。覚えていなければ(`-t` で単独実行したとき)、同じ関数で計算してから検査する |

`:` の後の説明には、現行の説明(`${label} M=${m} の到達する…`)を、分けた部分に合わせて書く。

- 各テストの期限(第3引数)は現行の値を引き継ぐ(F31-A4 は 60000、F31-A5d は 600000、F31-A4d は 300000)。
- 既存のコメント(566 行付近の「各 (手, M) を別の it にする…」)は、T ごとに分けた理由(Issue #146、3倍の負荷で1件 30 秒以内)を加えて直す。
- 分割後の `engine.test.ts` のテスト数は 48 件(現行 31 件。F31-A4 が +2、F31-A5d が +3、F31-A4d が +12)。

**30 秒を超えたときの扱い**(製造と検収で同じ手順に従う):

1. 製造担当は、AC7 と同じ方法(3 並列)で `engine.test.ts` の各テストの `duration` を測る。30 秒を超えたテストがあれば、上の区間の内側をさらに分ける(例: F31-A5d-ref の手が1回の関数呼び出しで超えるなら、分けられない)。さらに分けたテストの名前は `<上の表の ID>-a:`・`<上の表の ID>-b:` …とする(記号を使わない)。
2. 製造担当は、最終報告に「さらに分けたテストの名前の一覧・分けた後のテスト数・分けた理由の実測値(どのテストが何秒だったか)」を書く。
3. 検収担当は、AC4 の名前と件数を、上の表に製造報告の追加分を反映したものと突き合わせる(元の ID が消え、`-a`・`-b`…に置き換わっていること。`expect` と補助関数の数は AC3 のとおり変わらないこと)。
4. 1回の関数呼び出し(分けられない単位)で 30 秒を超えるときは、製造担当は製造を止めて統括担当に報告する(検証を変えずに AC7-2 を満たす方法がないため、設計に戻す)。

### 3.4 `test:engine-mc` の子プロセス化(`src/engine/monte-carlo.*`)

構成:

```
monte-carlo.test.ts  ──spawn──▶  vite-node monte-carlo.child.ts <caseId> <outFile>
  (検証。vitest)                     └─ monte-carlo.harness.ts の runMcCase(caseId) を実行し、結果を JSON で outFile に書く
```

**`monte-carlo.harness.ts`(新規)**: 現行 `monte-carlo.test.ts` の 1〜338 行(`createRng`・定数・型・`setup`・`simulate`)と `spec13`・`spec14`・`mkO` をそのまま移す。`vitest` を import しない。次を export する。

```ts
export const MC_CASE_IDS = [
  'a5c-configs', // 現行 1 件目(構成A・B′・B′+戻し)
  'a5c-one-shanten', // 現行 2 件目(oneShantenSlack)
  'a5c-q18-match', // 現行 3 件目(14枚入力の DP と MC)
  'a5c-q18-unrestricted' // 現行 4 件目(制限なしモデルとの比較。報告用)
] as const;
export type McCaseId = (typeof MC_CASE_IDS)[number];
export const isMcCaseId = (s: string): s is McCaseId =>
  (MC_CASE_IDS as readonly string[]).includes(s);

export interface DpMc {
  label: string; // expectMatch に渡していたラベル
  dp: { tenpai: number; win: number; ev: number };
  mc: { tenpai: number; win: number; ev: number; evSe: number }; // simulate の戻り値
}

export type McCaseResult =
  | { id: 'a5c-configs'; hands: { id: string; matches: DpMc[]; evs: number[] }[] }
  | {
      id: 'a5c-one-shanten';
      slack: { match: DpMc; ev: number; baseEv: number }[]; // S1-01・S1-02
      noEffect: { id: string; aEv: number; bEv: number }[]; // S2-01・S3-01
    }
  | { id: 'a5c-q18-match'; entries: ({ kind: 'log'; line: string } | ({ kind: 'match' } & DpMc))[] }
  | { id: 'a5c-q18-unrestricted'; logs: string[] };

export function runMcCase(id: McCaseId): McCaseResult;
```

- 各ケースの計算は、現行の各 `it` の本体から `expect`・`expectMatch` を除いたものと同じ順序・同じ種(`seed`)で行う。`expectMatch` に渡していた `dp`(`Solved` の `tenpai`・`win`・`ev`)と `simulate` の戻り値を `DpMc` に詰める。
- 現行で `console.log` していた行(`Q18 … 探索表=…`・`Q18 unrestricted …`・比較表・件数のまとめ)は、文字列を作って結果に入れる(子プロセスでは出力しない)。`a5c-q18-match` は、ログと照合の出る順序を保つため `entries` に順に入れる。
- `su.free()` 等の解放は現行どおり子プロセスの中で行う。

**`monte-carlo.child.ts`(新規)**:

```ts
// test:engine-mc の重い同期計算を、vitest のワーカーとは別のプロセスで行う入口(Issue #146)
// 使い方: vite-node --options.transformMode.ssr='\.wasm$' src/engine/monte-carlo.child.ts <caseId> <outFile>
const [caseId, outFile] = process.argv.slice(2);
```

- `caseId` が `undefined` または `isMcCaseId` を満たさないとき: `throw new Error(`不正な caseId: ${String(caseId)}(${MC_CASE_IDS.join('・')} のいずれか)`)`。
- `outFile` が `undefined` または空文字列のとき: `throw new Error('outFile が指定されていない')`。
- 正常時: `fs.writeFileSync(outFile, JSON.stringify(runMcCase(caseId)))`。標準出力には何も書かない。
- 例外は捕まえない。未処理の例外で、Node はメッセージを標準エラーに出し、終了コード 1 で終わる(AC8-4 で確かめる)。

**`monte-carlo.test.ts`(修正)**:

- 先頭の import は `vitest`・`node:child_process`・`node:fs`・`node:os`・`node:path`・`node:module` と、`./monte-carlo.harness` からの **`import type` だけ**にする(通常の `npm test` でこのファイルを読んでも `engine` を読み込まない)。`N_TRIALS` は harness から値として import できないので、テストファイルにも同じ値 `200_000` の定数を置く。harness の値と同じであることは、AC8 のハッシュの一致(試行回数が違えば `MC ` 行の値が変わる)で確かめる。
- `expectMatch` はテストファイルに残す(引数の型は `DpMc` の `dp`・`mc`)。
- 子プロセスの起動を1つの関数にまとめる。

```ts
const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const VITE_NODE = path.join(
  path.dirname(createRequire(import.meta.url).resolve('vite-node/package.json')),
  'vite-node.mjs'
);
const CHILD = path.join(REPO_ROOT, 'src/engine/monte-carlo.child.ts');

// 子プロセスで runMcCase を実行し、結果を受け取る。本体のイベントループは止めない
async function runInChild(id: McCaseId): Promise<McCaseResult>;
```

`runInChild` の仕様:

| 場合 | 扱い |
| --- | --- |
| 準備 | `fs.mkdtempSync(path.join(os.tmpdir(), 'mc146-'))` に `out.json` のパスを作る。`spawn(process.execPath, [VITE_NODE, '--options.transformMode.ssr=\\.wasm$', CHILD, id, outFile], { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] })`。stdout・stderr は文字列にためる |
| 起動に失敗(`'error'` イベント。例: 実行ファイルがない) | `reject(new Error(`子プロセスを起動できない: ${err.message}`))` |
| シグナルで終了(`'close'` の `code === null`) | `reject(new Error(`子プロセスがシグナル ${signal} で終了した\n${stderr の末尾 4000 文字}`))` |
| 終了コードが 0 以外 | `reject(new Error(`子プロセスが終了コード ${code} で終了した\n${stderr の末尾 4000 文字}`))` |
| 終了コード 0 で、`out.json` がない・JSON として読めない | `reject(new Error(`子プロセスの結果を読めない: ${理由}`))` |
| 終了コード 0 で、結果の `id` が引数の `id` と違う | `reject(new Error(`子プロセスの結果の id が違う: ${結果の id}`))` |
| 正常 | `JSON.parse` した結果で `resolve` |
| 後始末 | 上のどの場合も、`finally` で一時ディレクトリを `fs.rmSync(dir, { recursive: true, force: true })` で消す |

- 各 `it` は `async` にし、`const r = await runInChild('a5c-configs')` の後に、現行と同じ `expect` を同じ順序で行う。`r.id` による型の絞り込みは `if (r.id !== 'a5c-configs') throw new Error(...)` で行う(検証は増やさない)。
- `a5c-q18-match` は `entries` を順に見て、`log` は `console.log(line)`、`match` は `expectMatch(label, dp, mc, N_TRIALS)`。`a5c-q18-unrestricted` は `logs` を順に `console.log` する。
- `describe.skipIf(!process.env.ENGINE_MC)`・テスト名・各テストの期限(1_800_000・3_000_000)は変えない。
- 子プロセスは1件ずつ順に起動する(並列にしない。計算の負荷を現行と同じにする)。

### 3.5 D1-11a の再測定(`src/ui/calc/result-state.test.ts`)

- ウォームアップ(182〜188 行)は変えない。
- 手ごとに、「10 回測定して最大値を求める」を最大 3 回まで行う。最大値が 100 ms 以下になった時点でやめる。各回の 10 回すべてで `expect(res?.type).toBe(c.expectedType)` を行う(現行と同じ)。
- 判定は最後に測った回の最大値で `expect(maxMs, `${c.name}: 各回の最大 ${…} ms`).toBeLessThanOrEqual(100)` とする。失敗の表示に全回の最大値を出す。
- 定数 `MAX_ATTEMPTS = 3` を置き、直前に「負荷による一時的な超過だけを除くため、上限を超えたときだけ最大2回測り直す(Issue #146)。基準は docs/requirements.md §4 の 100 ms」とコメントを書く。
- テストの期限(`it` の第3引数)を `30_000` にする(測り直しで所要時間が延びるため。3 手 × 3 回 × 10 回がすべて 100 ms 前後でも約 9 秒)。
- テスト名は `D1-11a: 代表牌姿3種(和了形・聴牌形・一向聴以上、各14枚)の computeResult が各10回で最大100ms以下(超過時は最大2回測り直す)` とする(`-t "D1-11a:"` で指定できる)。

### 3.6 `Suspense` の `key` と 172-T5(`src/ui/App.tsx`・`src/ui/app-scroll.test.tsx`)

`src/ui/App.tsx`(製品コード。確定事項8):

- `AppContent` の 5 か所(settings・scoring-table・license・help・engine)の `<Suspense fallback={null}>` を `<Suspense key={screen} fallback={null}>` にする。`fallback` は変えない(読込中は何も出さない)。
- 5 か所のうち最初の `if` の直前に、次の趣旨のコメントを置く: 「画面ごとに `Suspense` を作り直す(Issue #146)。`key` がないと同じ `Suspense` が画面をまたいで再利用され、未読込の画面へ切り替えたとき前の画面がアンマウントされずに非表示のまま残る。戻しても再マウントされず `useEffect` が再実行されない。計算画面の Worker の破棄も遅れる」
- `App`(ギャラリー用の 2 か所の `Suspense`)・`MainScreen`・`useLayoutEffect`(`scrollTo`)は変えない。

`src/ui/app-scroll.test.tsx`(172-T5):

- 定数 `LAZY_TIMEOUT_MS = 10_000` を置く。直前のコメントに「負荷時は遅延読込に 1 秒以上かかることがある(Issue #146 で最大 1563 ms を実測)ため、`waitFor` の期限を明示する」と書く。
- 4 つの `waitFor` すべてに `{ timeout: LAZY_TIMEOUT_MS }` を渡す。
- テストの期限(`it` の第3引数)を `30_000` にする。
- `waitFor` の条件・`events` の期待値・手順の順序・`act` の書き方は変えない(`.engine-screen` を待つ条件は加えない。M8-3)。

### 3.7 #171 との関係(マージ済み)

#171 は `origin/main` d0de370 にマージ済みで、このブランチは d0de370 に rebase 済みである。

- この Issue は `vite.config.ts` に setupFiles を置くだけで、#171 が作った `vitest.config.ts`・`vitest.preview.config.ts`・`package.json` の `test`・`tsconfig.node.json` を変えない。両方の設定は `mergeConfig` で setupFiles を1回だけ引き継ぐ(M7-2・M7-3)。
- `npm test` は2段(既定の設定、続いてプレビュー用の設定)である。AC6 は `npm test` そのものを実行して、両方の段を確かめる。
- `npm test -- <引数>` の引数は後段にしか渡らない。このため、JSON の出力などの引数が要る実行(AC7)は `npx vitest run` を直接使う。これは `npm test` の前段と同じ設定(`vitest.config.ts`)・同じ対象である。後段(プレビュー専用テスト1件)は軽く、事象1〜3の対象を含まないので、AC7 の対象にしない。
- `test.projects` は使わない(#171 の §1.3 M3(a) で `EngineScreen.test.tsx` の 11 件が失敗した記録がある)。
- `npm run test:engine-mc` は `vitest.config.ts` を読み、setupFiles も実行される。子プロセス(`vite-node`)は `vite.config.ts` を読むが、`test` キーは使わず、setupFiles を読み込まない(M9・E14。AC8 の正常の実行でも確かめる)。

### 3.8 I146-K1(`src/ui/app-suspense-key.test.tsx`、新規、happy-dom)

M8-1 の方法を常設のテストにする。

- 先頭に `// @vitest-environment happy-dom`。`attachInternals` の最小のシムは `app-scroll.test.tsx` と同じものを置く。
- `vi.hoisted` で、保留を解く関数 `release` と保留の `Promise`、記録用の配列 `log` を作る。
- `vi.mock('./screen/HelpScreen', async importOriginal => { log.push('help-import-start'); await gate; log.push('help-import-done'); return importOriginal(); })`(保留の前と後に記録する)。
- `vi.mock('./engine/engine-run', async importOriginal => …)` で、実物の `createEngineRunner` の戻り値の `dispose` を「`log.push('dispose')` の後に実物の `dispose` を呼ぶ」ものに包む(他は実物のまま)。
- テスト `I146-K1: 未読込の画面へ切り替えた時点で前の画面がアンマウントされて dispose が呼ばれ、読込中は空のまま、読込後に Help の scrollIntoView が呼ばれる`(期限 `30_000`)の手順:
  1. `AppStateProvider` の中に `AppContent` と、`dispatch` を受け取る小さな部品を置いてレンダリングする(`app-scroll.test.tsx` の `DispatchProbe` と同じ形)。`window.scrollTo` は何もしない関数に、`Element.prototype.scrollIntoView` は `log.push('scrollIntoView')` にする(後始末で元に戻す)。
  2. `navigate` で engine へ。`waitFor` で `.engine-screen` が DOM にあることを待つ(期限 10_000)。
  3. `open-help`(focus engine・returnTo engine)を出す。`waitFor` で `log.filter(x => x === 'dispose')` が `['dispose']` に等しいことを待つ(期限 10_000)。
  4. その時点で、`view.container.innerHTML` が `''` であること(`toBe('')`)。`log` に `'help-import-done'` が含まれないこと(`expect(log.includes('help-import-done')).toBe(false)`)。
  5. `release()` を呼ぶ。`waitFor` で `#help-engine` が DOM にあり、`log.filter(x => x === 'scrollIntoView')` が `['scrollIntoView']` に等しいことを待つ(期限 10_000)。その後、`log.filter(x => x === 'help-import-start')` と `log.filter(x => x === 'help-import-done')` がそれぞれ1要素の配列(`['help-import-start']`・`['help-import-done']`)に等しいこと(保留が効き、解いた後に読込が終わったことの確認)。
- `afterEach` で、テストの成否にかかわらず次を行う(vitest は失敗したテストの後も `afterEach` を実行する): `release()`(保留が残らないよう解く。2回呼んでも害がない作りにする)・`cleanup()`・`window.scrollTo` と `Element.prototype.scrollIntoView` を元に戻す・`log` を空にする。
- `log` の全体の順序(`dispose` と `help-import-start` の前後)は、React の予定の組み方に左右されうるので、完全一致で比べない。比べるのは上の各項目の絞り込みの結果とする。

### 3.9 初回 JS の目標値(09 号)

- 基準値: **131,366 B**(`origin/main` d0de370。M9。計測方法は 09 号のとおり)。
- 増分の積算: `App.tsx` の 5 か所の ` key={screen}`(実測 +1 B。gzip で圧縮されるため、5 か所でもほぼ増えない)・`App.tsx` のコメント(本番ビルドでは除かれる)。`vite.config.ts` の `test` キーと型参照、テストファイル、`src/test/yield-after-each.ts`、`src/engine/monte-carlo.*` は初回 JS に含まれない(M9。テストのファイルはビルドの対象外)。合計 **+1 B**。
- 目標値: **131,367 B**(基準値 + 1 B)。超過しても不合格にしない(09 号)。
- 遅延チャンクへの影響: なし(`EngineScreen`・`HelpScreen` 等は変えない)。

## 4. 受け入れ条件

共通:

- コマンドは worktree のルートで実行する。比較の基準は `origin/main`(d0de370。`git fetch origin` の後)とする。
- 一時ファイルは手順の最後に削除し、`git status --porcelain` が実行前と同じであることを確かめる。記録の置き場所は `$TMPDIR` 等のリポジトリ外とする。
- 「負荷をかける」: `N=$(( $(sysctl -n hw.ncpu) * 3 )); for i in $(seq 1 $N); do (yes > /dev/null &); done` で始め、`pkill -x yes` で止める(`pgrep -x yes | wc -l` が 0 になること)。Linux では `sysctl -n hw.ncpu` の代わりに `nproc` を使う。「負荷を強める」は、同じ手順で `* 3` を `* 5` にする。

- **I146-AC1(変更範囲)**: `git diff --name-only origin/main...HEAD` が §3.1 の 10 ファイルとこの設計書に収まること。`git diff --name-only origin/main...HEAD -- src/ui` が `src/ui/App.tsx`・`src/ui/app-scroll.test.tsx`・`src/ui/app-suspense-key.test.tsx`・`src/ui/calc/result-state.test.ts` だけであること。`git diff origin/main...HEAD -- src/ui/App.tsx` の変更が、5 か所の `<Suspense fallback={null}>` → `<Suspense key={screen} fallback={null}>` とコメントだけであること。`git diff --name-only origin/main...HEAD -- wasm package.json package-lock.json tsconfig.json tsconfig.app.json tsconfig.node.json biome.json vitest.config.ts vitest.preview.config.ts src/ui/screen` が空であること。`git diff --name-only origin/main...HEAD -- src/engine` が `src/engine/engine.test.ts`・`src/engine/monte-carlo.child.ts`・`src/engine/monte-carlo.harness.ts`・`src/engine/monte-carlo.test.ts` だけであること。
- **I146-AC2(静的検査とビルド)**: `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm run build` がすべて終了コード 0。
- **I146-AC3(検証を足していない・消していない)**: 各ファイルで `grep -c "<語>" <path>` と `git show origin/main:<path> | grep -c "<語>"` を比べ、次のとおりであること。
  1. `src/engine/engine.test.ts`: `expect(`(origin/main は 147)・`assertPerTurnValid(`(19)・`assertDiffInvariant(`(4)・`expectMatchesReference(`(5)・`rawSearch(`(10)・`computeEngine(`(26)・`policy_discard(`(1)が、それぞれ同じ。ループで回す値の記述 `[0, 1, 2]`(1)・`Ts: [6, 12, 18]`(3)・`{ handStr: '`(2)が、それぞれ同じ(`grep -c "\[0, 1, 2\]"`・`grep -c "Ts: \[6, 12, 18\]"`・`grep -c "{ handStr: '"`)。数は定義の行を含む。分割で呼び出しの箇所が増減していないことを確かめる。
  2. `npx vitest list src/engine/engine.test.ts 2>/dev/null | grep -c "engine.test.ts"` が 48(origin/main は 31)。§3.3「30 秒を超えたときの扱い」でさらに分けた場合は、製造報告の件数と一致すること。
  3. `src/engine/monte-carlo.test.ts`: `expect(` が同じ(7)。`src/engine/monte-carlo.harness.ts`・`src/engine/monte-carlo.child.ts`: `expect(` が 0。
  4. `src/ui/calc/result-state.test.ts`: `expect(` が同じ(15)。`src/ui/app-scroll.test.tsx`: 同じ(7)。`grep -c "engine-screen" src/ui/app-scroll.test.tsx` が 0(待つ条件を加えていない)。
  5. 差分を目視し、§3.3 の分割で入力・オプション・`T`・期待値が変わっていないこと。
- **I146-AC4(分割後のテスト名)**: `npx vitest run src/engine/engine.test.ts --reporter=verbose` が全件通過し、出力に次が各1件あり、`F31-A4:`・`F31-A5d:`・`F31-A4d:` で始まる名前がないこと(§3.3 でさらに分けた場合は、製造報告に基づいて置き換えた一覧で突き合わせる)。
  - `F31-A4-1:`・`F31-A4-2:`・`F31-A4-3:`
  - `F31-A5d-ref-28p12377s:`・`F31-A5d-reach-28p12377s:`・`F31-A5d-ref-34467s12z:`・`F31-A5d-reach-34467s12z:`
  - `F31-A4d-S3-06-M0-T6:`・`-T12:`・`-T18:`・`-T6in12:`、同じく `F31-A4d-S3-06-M1-…`・`F31-A4d-2F-34467s12z-M0-…`・`F31-A4d-2F-34467s12z-M1-…` の各4件(計 16 件)
  - あわせて、`npx vitest run src/engine/engine.test.ts -t "F31-A4d-S3-06-M1-T6in12:"` が `Tests  1 passed | 47 skipped (48)` で通ること(覚えた結果がないときの計算)。
- **I146-AC5(setupFiles の効果。決定的な確認)**: 一時ファイル `src/tmp146/block.test.ts` に、40 秒の同期ループ(`Date.now()` で終わりを判定する `while`)を持つテストを2件(各期限 120_000)置く。
  1. `npx vitest run src/tmp146/block.test.ts` が終了コード 0 で、出力に `Timeout calling` と `Errors` を含まないこと。
  2. 対照(red): 一時設定 `tmp146-nosetup.config.ts`(`import base from './vite.config.ts'; export default { ...base, test: {} };`)で `npx vitest run src/tmp146/block.test.ts --config tmp146-nosetup.config.ts` が終了コード 1 で、出力に `Timeout calling "onTaskUpdate"` を含むこと。
  3. 一時ファイルを削除する。
- **I146-AC6(単独 20 回)**: `for i in $(seq 1 20); do npm test > "$TMPDIR/i146-seq-$i.log" 2>&1; echo "$i rc=$?"; done` を実行し、20 回とも `rc=0` で、`grep -l -E "Unhandled Error|Timeout calling|FAIL" "$TMPDIR"/i146-seq-*.log` の出力が空であること。各ログに `Test Files` の集計が2回(前段・後段)出ること。実行の始めと終わりに `uptime` を記録する。
- **I146-AC7(3 並列を 3 回)**: `r` を 1〜3 として、次を 3 回行う(計 9 本)。

  ```sh
  for j in 1 2 3; do
    ( npx vitest run --reporter=default --reporter=json --outputFile="$TMPDIR/i146-par-$r-$j.json" \
        > "$TMPDIR/i146-par-$r-$j.log" 2>&1; echo "rc=$?" >> "$TMPDIR/i146-par-$r-$j.log" ) &
  done; wait; uptime
  ```

  合格条件:
  1. 9 本ともログの末尾が `rc=0` で、ログに `Unhandled Error`・`Timeout calling`・`FAIL` を含まないこと。
  2. 9 本の JSON で、`src/engine/engine.test.ts` の各テストの `duration` の最大が 30000 ms 以下であること(例: `node -e` で `testResults[].assertionResults[].duration` を集計する)。最大値と、そのテスト名を記録する。超えた場合は §3.3「30 秒を超えたときの扱い」に従う(検収では不合格とする)。
  3. D1-11a と 172-T5 が 9 本とも通っていること(1 の `FAIL` がないことで足りる)。各回のロードアベレージを記録する。
- **I146-AC8(`test:engine-mc`)**:
  1. 正常: `npm run test:engine-mc > "$TMPDIR/i146-mc.log" 2>&1` が終了コード 0 で、`Tests  4 passed (4)` を含み、`Errors`・`Timeout calling` を含まないこと。`sed 's/\x1b\[[0-9;]*m//g' "$TMPDIR/i146-mc.log" | grep -E "^MC " | LC_ALL=C sort | shasum -a 256` が `3a5fba76970e14f7a89be5cd6cf68f3896f942b2e5e5d8632e404ff8839d38d5` で行数が 36、`grep -E "^\| C-0"` で同じ処理をした値が `71d136080da703f7f481d33cf8534a4e92debf076e46b30739568dcb111fc98b` であること(main 8b0c83e と同じ計算・同じ結果)。所要時間を記録する(参考。main は約 9 分)。ハッシュが一致しないときは、`origin/main` で同じコマンドを実行して得た値と比べ、違う行を報告する。
  2. 対照: `src/engine/monte-carlo.harness.ts` の先頭に `// 対照実験` を挿入し、`ENGINE_MC=1 npx vitest run src/engine/monte-carlo.test.ts -t "oneShantenSlack=true"` が通ること(`Tests  1 passed | 3 skipped (4)`)。戻す。
  3. red(子の結果を壊す): `runMcCase` の `a5c-one-shanten` で、`noEffect` の各要素の `aEv` に `+ 1` を加える改変を入れ、2 と同じコマンドが失敗すること(`toBeCloseTo` の失敗)。戻す。続けて、`slack` の `match.mc.tenpai` に `+ 0.01` を加える改変で、同じコマンドが失敗すること(`expectMatch` の失敗)。戻す。
  4. 異常系(子を直接起動): 次の3つが、いずれも終了コード 1 で、標準エラーに括弧内の文言を含むこと。
     - `node node_modules/vite-node/vite-node.mjs --options.transformMode.ssr='\.wasm$' src/engine/monte-carlo.child.ts bogus "$TMPDIR/i146-x.json"`(`不正な caseId`)
     - `node node_modules/vite-node/vite-node.mjs --options.transformMode.ssr='\.wasm$' src/engine/monte-carlo.child.ts`(`不正な caseId`)
     - `node node_modules/vite-node/vite-node.mjs --options.transformMode.ssr='\.wasm$' src/engine/monte-carlo.child.ts a5c-one-shanten`(`outFile が指定されていない`)
  5. 異常系(`runInChild` の reject): 次の一時的な改変ごとに、2 と同じコマンドが失敗し、失敗の表示に括弧内の文言を含むこと。各改変は戻す。
     - `monte-carlo.test.ts` の `spawn` の第1引数を存在しないパス(例: `'/nonexistent-node-146'`)にする(`子プロセスを起動できない`)
     - `monte-carlo.child.ts` の先頭に `process.kill(process.pid, 'SIGKILL');` を入れる(`シグナル SIGKILL`)
     - `monte-carlo.child.ts` の先頭に `process.exit(3);` を入れる(`終了コード 3`)
     - `monte-carlo.child.ts` の結果の書き込みを `fs.writeFileSync(outFile, '{')` にする(`子プロセスの結果を読めない`)
  6. 後始末の確認は AC12。
- **I146-AC9(#171 の設定への引き継ぎ)**: `grep -n setupFiles vitest.config.ts vitest.preview.config.ts` の出力が空であること。AC5 の一時ファイル `src/tmp146/block.test.ts` と、同じ中身の `src/tmp146/block.preview.test.ts` を置き、次の2つが終了コード 0 で、出力に `Timeout calling`・`Errors` を含まないこと。一時ファイルを削除する。
  1. `npx vitest run --config vitest.config.ts src/tmp146/block.test.ts`(`Tests  2 passed (2)`)
  2. `npx vitest run --config vitest.preview.config.ts src/tmp146/block.preview.test.ts`(`Tests  2 passed (2)`。既存の `AppHeader.preview.test.tsx` を含まない)
- **I146-AC10(D1-11a の red と対照実験)**: 改変の位置は、`computeResult` を測る区間の `const t0 = performance.now();` の直後とする。コマンドはいずれも `npx vitest run src/ui/calc/result-state.test.ts -t "D1-11a:"`。
  1. 対照: `// 対照実験` を挿入し、通ること。戻す。
  2. red: `if (i === 0) { const e = performance.now() + 150; while (performance.now() < e) {} }` を挿入し(各回の1回目だけ 150 ms 待つ。1 手目の 3 回で約 0.5 秒)、失敗し、失敗の表示に3回分の最大値(いずれも 150 以上)が出ること。`Test timed out` で終わらないこと。戻す。
  3. 測り直し: 1回目の測定の1回目だけ 150 ms 待つ改変(例: `it` の中に `let injected = false;` を置き、`if (!injected) { injected = true; const e = performance.now() + 150; while (performance.now() < e) {} }`)を挿入し、通ること(1回目の超過の後、2回目で 100 ms 以下になる)。戻す。
- **I146-AC11(172-T5 の負荷下の確認と red)**: 1 と 2 は、負荷をかけたまま続けて行う(1 の後に負荷を止めない)。
  1. 負荷をかけ、`npx vitest run src/ui/app-scroll.test.tsx` を 5 回実行し、5 回とも通ること。各回のロードアベレージを記録する。
  2. red: `src/ui/App.tsx` の 5 か所の `key={screen} ` を一時的に消し、同じコマンドを 3 回実行し、少なくとも1回失敗すること(設計担当の実測では 3 回とも失敗。M8-3)。3 回とも通った場合は、`App.tsx` を戻して負荷を止め、負荷を強めてかけ直し、1 と 2 をやり直す(2 は 5 回)。それでも 2 で失敗しなければ、AC11 は不合格とし、各回のロードアベレージとともに統括担当に報告する。
  3. `App.tsx` を戻し、負荷を止める。
  - 修正前の `app-scroll.test.tsx`(既定の 1000 ms の `waitFor`)を負荷下で通すことは求めない(負荷時は遅延読込が 1 秒を超えうるため、期限を明示した。§3.6)。`key` だけで原因が断たれることは、決定的な I146-K1(AC13)で確かめる。
- **I146-AC12(後始末)**: `pgrep -x yes | wc -l` が 0。`ls src/tmp146 tmp146-*.config.ts 2>/dev/null` の出力が空。`git diff --stat` が空(一時的に書き換えた `App.tsx`・`monte-carlo.*`・`result-state.test.ts`・`app-suspense-key.test.tsx` が戻っている)。`ls "${TMPDIR:-/tmp}" | grep '^mc146-' | wc -l` が 0(子プロセスの一時ディレクトリが残っていない。`grep -c` は 0 件で終了コード 1 を返すので使わない)。`git status --porcelain` が、製造のコミット後の状態(空)であること。
- **I146-AC13(I146-K1 の対照実験と red)**:
  1. `npx vitest run src/ui/app-suspense-key.test.tsx -t "I146-K1:"` が通ること。
  2. 対照: `src/ui/App.tsx` の先頭に `// 対照実験` を挿入し、1 と同じコマンドが通ること。戻す。
  3. red: 5 か所すべての `key={screen} ` を一時的に消し(現行の `App.tsx` と同じ状態)、1 と同じコマンドが失敗すること(手順3の dispose を待つ `waitFor` が期限切れになる。M8-1 では `key` なしで保留中に dispose が呼ばれなかった)。戻す。1か所だけ消す red は使わない(engine だけ消しても help の `key` と食い違うので `Suspense` は作り直され、落ちない)。
- **I146-AC14(回帰のテスト)**: `npx vitest run src/ui/screen/HelpScreen.scroll.test.tsx src/ui/screen/EngineScreen.test.tsx src/ui/app-scroll.test.tsx src/ui/app-suspense-key.test.tsx` が終了コード 0 で、`HelpScreen.scroll.test.tsx` の 6 件・`EngineScreen.test.tsx` の 12 件・`app-scroll.test.tsx` の 1 件・`app-suspense-key.test.tsx` の 1 件がすべて通ること(`Tests  20 passed (20)`)。
- **I146-AC15(本番ビルドのブラウザ確認)**: 修正後の作業ブランチで行う。
  - 準備:
    - `npm run build` の後、`npx vite preview --port <空きポート> --strictPort` を自分で起動し、PID を控える。URL は `http://localhost:<ポート>/mj-3player-calc/`(通常ビルドの base)。
    - Service Worker・キャッシュの影響を避けるため、開く前に Service Worker の登録解除とキャッシュ削除を行うか、シークレットウィンドウ・新しいプロファイルで開く(G-11「Service Worker・キャッシュの注意」)。
    - ビューポートを 375×667 にする(Browser pane なら `resize_window` で幅 375・高さ 667)。
    - ページを開いた直後に、JavaScript の実行で次を入れる(Worker の破棄の回数を数える計測用。アプリは変えない): `window.__i146Terminated = 0; const o = Worker.prototype.terminate; Worker.prototype.terminate = function () { window.__i146Terminated += 1; return o.call(this); };`
    - 見出し位置の判定式(#183 §3-5 と同じ): `const h=document.querySelector('.help-screen .app-header').offsetHeight; const t=document.querySelector('#help-engine .disclosure__summary').getBoundingClientRect().top; [h, t, window.scrollY]`。合格は `window.scrollY > 0` かつ `t >= h`。
  - 手順と合格条件:
    1. 往復: 手牌に C-05 の `19m22p345p678s468s4z` を入力する。結果パネルのボタン「計算」で計算画面(見出し「確率・期待値」)へ移り、計算が終わるまで待つ。計算画面のヘッダー右の「ヘルプ」を押す → 判定式が合格 → ヘルプの「戻る」で計算画面が表示される → もう一度「ヘルプ」 → 判定式が合格 → 「戻る」で計算画面が表示される。
    2. 計算中の遷移: JavaScript の実行で `window.__i146Terminated = 0` に戻す。計算画面で計算方法を「手替わりを詳しく」に切り替えて、新しい計算を始めさせる(手順1の「概算」の結果はキャッシュから出るので、同じ条件では計算が始まらない。「手替わりを詳しく」は条件が違うので計算が始まり、14 枚では「概算」より時間がかかる)。進捗の表示が出ているあいだに「ヘルプ」を押す。ヘルプが開いて判定式が合格し、その時点で `window.__i146Terminated` が 1 以上であること(計算画面のアンマウントで Worker が破棄された)。「戻る」で計算画面が表示されること。
    3. ほかの3画面: 初期画面のヘッダー右のメニューから「設定」→ 設定画面の「ライセンス」→ ライセンス画面の「戻る」で設定画面 → 「戻る」で初期画面、の順に移り、各画面が表示されること。メニューの「点数計算表」→「戻る」で初期画面。メニューの「ヘルプ」→ ヘルプ画面の「ライセンス」→「戻る」でヘルプ画面、の順に移り、各画面が表示されること。
    4. 手順1〜3を通して、前の画面と次の画面が重なって見える・崩れた画面が見えることがないこと(目視。読込は速いので、空白の瞬間が見えなくてもよい。読込中が空であることは I146-K1 で確かめる)。コンソールにエラーが出ないこと(`read_console_messages` 等で確かめる)。
  - 後始末: 控えた PID を指定して `vite preview` を止める(`pkill -f vite` 等の一括終了はしない。01 号)。
  - 記録: 判定式の値(手順1の2回と手順2)・`__i146Terminated` の値・スクリーンショットの要点・コンソールの結果。
- **I146-AC16(初回 JS の記録。09 号)**: `npm run build` の後、§3.9 の計測方法で初回 JS の合計を測り、基準値 131,366 B との差を求める。製造担当の最終報告と PR 本文に、基準値・実測値・増分・積算した増分(+1 B)との差・超過した場合の超過量と原因を書く。目標値(131,367 B)を超えても不合格にしない。超えたときは、意図しない取り込みがないかを先に調べる(09 号 6)。

## 5. 後続Issueへの引き継ぎ

- **長い同期テストの上限**: 今後 `src/engine` に同期の重いテストを足すときは、1件を単独で約 10 秒以内(3 並列で 30 秒以内)にする。これを超える計算は、`test:engine-mc` と同じく子プロセスで行う。
- **setupFiles の置き場所**: 全体の vitest 設定は `vite.config.ts` の `test` に置く。`vitest.config.ts`・`vitest.preview.config.ts` は `mergeConfig` で引き継ぐので、同じものを書き足さない。
- **テスト名と `-t`**: `-t` は正規表現として扱われる(E9)。テスト名の ID の部分(`:` まで)に正規表現の記号を使わない。
- **遅延読込の画面と `Suspense`**: `AppContent` に画面を足すときは、ほかの画面と同じく `<Suspense key={screen} fallback={null}>` で包む。`key` がないと、未読込の画面へ切り替えたとき前の画面がアンマウントされず、戻しても `useEffect` が再実行されない(M6)。I146-K1 がこの回帰を検出する(engine と help の組み合わせだけ)。
- **遅延読込を待つテスト**: 負荷時は遅延読込に 1 秒以上かかることがある。遅延読込を待つ `waitFor` には期限を明示する。
- **#171 の設計書の記述**: #171 の設計書 40 行の「`vite.config.ts`(…`test` キーはなく…)」は、この Issue のマージ後は事実でなくなる。#171 の設計書は #171 の成果物なので、この Issue では直さない。

## 6. 残留リスク・実挙動未確認

- **3 並列で1件 30 秒以内に収まるか**: §1.4 M2 の単独の値に M1 の伸び(約 2.8 倍)を掛けた見込みで、実測していない。AC7 で測る。F31-A4 は単独のファイル実行(2.6 s)と全体の実行(10.8 s)で差が大きく、原因を調べていない。収まらない場合の扱いは §3.3「30 秒を超えたときの扱い」。
- **挟む処理の十分さ**: `setTimeout(…, 20)` と `setImmediate` 2回は、負荷ありで 40 秒のテストが2件続く場合を各1回確かめただけである。仕組みの細部(M3)は確定していないので、より重い負荷で足りなくなる可能性がある。1件 30 秒以内の分割と合わせて二重に防ぐ。
- **D1-11a の測り直しによる偽の合格**: 3 回のうち1回でも最大値が 100 ms 以下なら合格になる。1 回の測定が上限を超える確率を p とすると、退行していても合格する確率は 1 − p³ である(例: 境界付近の退行で p = 0.5 なら 87.5% が合格)。恒常的に 100 ms を超える退行は検出できるが、境界付近の退行や間欠的な遅れは見逃しやすくなる。逆に、3 回とも超える程度の負荷では、引き続き失敗する(基準を変えないため)。設計担当が負荷をかけていない実行(他のセッションの作業でロードアベレージ 27 前後)でも 104 ms で超えた例がある(M4)。
- **タイマーの取得元**: `node:timers` の `setTimeout` が fake timers に置き換えられないことは確かめた(E8)。
- **172-T5 の原因**: React の内部は設計担当は読んでいない。原因の説明は独立レビューの `react-dom` の読みと統括の再現テストに拠り、`key` を付けると直ること・外すと落ちることは設計担当が実測した(M8)。
- **ほかの3画面(settings・scoring-table・license)の遷移**: `AppContent` を通した自動テストはない。AC15-3 の手動の往復、AC6 の全件のテスト、`key` の変更が5か所で同じ形であること(AC1 の差分の確認)で担保する。
- **`key` による製品の挙動の変化**: 読込済みの画面どうしの切り替えは現行でもアンマウントされるので変わらない。変わるのは未読込の画面へ切り替えたときだけで、前の画面がすぐアンマウントされる(Worker の破棄・`useEffect` の後始末が早まる)。ブラウザで未読込の状態を確実に作る手段は用意していないので、その場合の見た目は I146-K1(happy-dom)でだけ確かめる。実ブラウザでの見た目は実挙動未確認(AC15-4 は目視の回帰確認にとどまる)。
- **I146-K1 の `vi.mock`**: `vi.mock` の非同期のファクトリで動的 import を保留にする方法に頼る(E13)。vitest の更新で挙動が変わると、I146-K1 が保留できず失敗しうる。
- **`vite-node` が直接の依存でない**: `vitest` の依存として入っている `vite-node` に頼る(既存の `gen:theme`・`icons:gen` と同じ)。vitest の更新で `vite-node` がなくなると `test:engine-mc` が動かなくなる。そのときは `runInChild` が `Cannot find module 'vite-node/package.json'` で失敗する。
- **分割したテストの red**: §3.3 の分割は既存の検証を移すだけで、テストの対象(エンジン本体)は変更禁止のため、壊して落ちることの確認(05 号)は AC3 の数の一致(`expect`・補助関数・ループの値・テスト数)と差分の目視で代える。

## 7. 要ヒアリング事項

なし(第2版の Q-A・Q-B は、2026-11-30 のオーナー回答で確定した。§1.2 の 7・8)。
