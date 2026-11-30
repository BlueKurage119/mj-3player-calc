# Issue #162 計算完了時のチェックマーク演出と、reduced-motion 時の表示方針の見直し

> **状態: 設計承認済み**(承認者: オーナー、2026-11-30。原文「1と2は提案通りでお願いします。162番の設計承認をします。AGYで製造開始、PR等まで委任します。なお、並列検収の対象となります。」)。チェックの表示時間は、設計承認時の mockup でオーナーが案2(1.0秒、`extra-long4`)に決めた。承認時に、sr-only の CSS に 1px を使うこと(5.4)と、5秒を壁時計で測ること(Q1 補)も、提案どおりで確定した。

- ブランチ: `feature/issue-162-check-anim`(起点 `origin/main` = `c5cab8b`、PR base は `main`)
- 設計担当: `mj3calc-designer`(Claude Opus 5.5)
- 製造: AGY(Antigravity)の予定。#190 と並行して製造し、**検収・マージは #162 が先**(8章)

## 1. 参照資料と確定事項

### 1.1 確定事項(オーナー回答 2026-11-30。統括がヒアリング)

| # | 論点 | 確定内容 |
| --- | --- | --- |
| Q1 | 対象 | **実際に5秒以上かかった計算**の完了時だけチェックを出す。Issue 本文の A案(`isSlowRun` の静的判定)は採らない。キャッシュからの再表示(restore・再訪時の初期表示)では出さない。中止・失敗では出さない |
| Q1 補 | 「5秒」の測り方 | 利用者が待った時間(running の `startedAt` から完了を受信した時刻までの壁時計)で測る。Worker 内の計算時間 `res.elapsedMs` ではない(統括の解釈。設計承認時にオーナーが提案どおりで確定、2026-11-30) |
| Q2 | 見せ方(a案) | スピナーと同じ位置・大きさで、全周の円(primary)が描かれ、その中にチェックの線が引かれる。`stroke-dasharray`/`stroke-dashoffset` で描く。WebKit で動く CSS のみ。`d: path()` は使わない。表示のあとに結果を出す |
| Q2 | 文言・操作 | 「計算中…」を「完了」に替える。経過時間は最終値で止めて残す。チェック中はボタンを「計算する」に戻し、計算方法の選択も有効に戻す。チェック中のタップでは何もしない(結果を早出ししない) |
| Q3 | reduced-motion のスピナー | 伸縮をやめ、**回転だけ残す**。円弧(primary)の長さを**円周の約80%**に固定する。トラックは #159 の gap の式で残りを描く。svg の linear 回転はそのまま動かす。#159 で確定した通常時の動き・寸法・色は変えない |
| Q3 補 | 「濃い色は80%くらい」 | 円弧の長さを約80%にする意味と解釈した。オーナーが承認見本(mockup)どおりで確定(2026-11-30)。結果としてトラックは短くなる(4.1) |
| Q4 | reduced-motion のチェック | 描く動きなしで、完成したチェックを静止表示してから結果を出す |
| Q5 | 読み上げ | 画面に見えない `role="status"`(`aria-live="polite"`)を置き、Q1 の対象のときに「計算が終わりました」と読む。チェックのアイコンは `aria-hidden` |

### 1.2 確定事項(オーナー追加指示 2026-11-30、原文)

> 「162のUI監修は設計承認時のモックで代替します。チェックマークが表示されている時間を長めに取ってください。」

- これを受けて、Q2 の「約0.6秒(`long4`)」は採らず、**0.6秒より長い候補から mockup で選ぶ**(3.3)。オーナー回答(2026-11-30、原文「1. 案2（1秒）」)により **1.0秒(`--md-sys-motion-duration-extra-long4`)で確定**。
- 監修は設計承認時の mockup で代替する。製造後の実機監修は行わない(10章)。
- mockup は統括が作る。設計書は、mockup が再現すべき値を6章にまとめる。

### 1.3 参照した資料

- `gh issue view 162`
- `docs/design/issue-159-circular-progress.md`(3.2 gap の式、3.4 静止時の基準スタイル、6.4 監修結果)
- `src/ui/expressive/CircularProgress.tsx`・`circular-progress.css`・`CircularProgress.test.tsx`(159-E1・159-E2)・`index.ts`
- `src/ui/engine/EngineView.tsx`(計算中ブロックは `props.available && running` の分岐)・`engine.css`(`.engine-screen__running` 〜 `.engine-screen__elapsed`)・`engine-run.ts`・`use-engine-run.ts`・`engine-estimate.ts`・`chart-series.ts`(`formatElapsed`)
- `src/ui/screen/EngineScreen.tsx`
- `src/ui/theme/static-tokens.css`(motion トークンの値)
- 業務標準 01号(devサーバー)・02号・06号・09号

### 1.4 外部事実の確認記録

| 事実 | 確認方法 | 結果 |
| --- | --- | --- |
| M3 Progress indicators > Guidelines > Usage の待ち時間の表 | **統括が m3.material.io を 2026-11-30 に閲覧して確認(設計担当は未確認)** | Long (Over 5s) は Progress indicator、Short (200ms〜5s) は Loading indicator、Instant (200ms 未満) は No indicator。同ページ Accessibility 節に reduced motion の記述はなかった |
| MD3 の duration トークンの用途(短い=小さな要素・短い移動、長い/extra-long=大きな要素や強調した遷移) | 設計担当の知識。今回 m3.material.io は**閲覧していない** | **未確認**。3.3 の候補比較で参考に書くだけで、判断の根拠にはしない |
| motion トークンの値 | `grep -n "duration-\|easing-" src/ui/theme/static-tokens.css` | `short4` 200ms、`medium2` 300ms、`long4` 600ms、`extra-long2` 800ms、`extra-long4` 1000ms、`easing-emphasized-decelerate` `cubic-bezier(0.05, 0.7, 0.1, 1)`、`easing-standard`、`easing-linear` が定義済み |
| 遅い計算の実測値 | `src/ui/engine/engine-estimate.ts` のコメント(Issue 138・139 の製造記録の引用) | 14枚・詳しく・1向聴で 23 秒、2向聴で 69〜139 秒(Worker 内の時間の中央値)。9.2-7 の再現手順に使う |
| 既存の `role="status"` の用例 | `grep -rn 'role="status"\|aria-live' src` | `Snackbar.tsx`(`role="status"` + `aria-live="polite"`)、`SettingsScreen.tsx`、`Stepper.tsx`。視覚的に隠すクラス(`sr-only` 等)は**存在しない** |
| `sideEffects` | `grep -n sideEffects package.json` | 宣言あり(`["*.css"]`、#159 で確認済み) |
| 基準値(初回JS、`main` = `c5cab8b`) | `npm run build` 後、`dist/index.html` の `<script type="module" src>`(`assets/index-CsvLJ1Sf.js`、modulepreload なし)を `gzip -9 -c \| wc -c` で2回 | **131,370 B**(2回同値)。09号「現在の基準値」の 131,293 B(v2.0.0 時点)から、その後のマージ(#167 等)の累積で +77 B。内訳は調べていない |
| テスト環境 | 統括の確認(独立レビューの指摘 P1-2 を実物で判定)。設計担当は `Snackbar.test.tsx` 1〜14行を読んで確認 | DOM テストは happy-dom(jsdom は未導入)。ファイル先頭に `// @vitest-environment happy-dom`、`afterEach` で `cleanup()` と `vi.restoreAllMocks()` |
| Biome の `useSemanticElements` | `sed -n 30,40p src/ui/screen/SettingsScreen.tsx` | 既存の `<p role="status">` は `/* biome-ignore lint/a11y/useSemanticElements: 設計書 §5.2 で指定された WAI-ARIA status パターンのため */` で回避している |
| preview の URL の base | `grep -n "BASE" scripts/build-config.ts` | 既定(`APP_ENV` 未指定)は `PRODUCTION_BASE = '/mj-3player-calc/'`。上の基準値のビルドでも `dist/index.html` の script が `/mj-3player-calc/assets/...` だった |
| 参考: 計算画面の遅延チャンク(同ビルド) | `gzip -9 -c dist/assets/EngineScreen-BSNXqS56.js \| wc -c`、同 `EngineScreen-H4IPKF1B.css` | JS 11,768 B、CSS 2,302 B。`circular-progress` の CSS はこの CSS チャンクに入っている(`grep -l circular-progress dist/assets/*.css` で1件) |

## 2. 全体の設計

### 2.1 方針

- 「5秒以上待ったか」は、**実行制御(`engine-run.ts` のランナー)が完了の受信時に判定**する。ランナーは既に `now` を注入でき(テストで時計を差し替えられる)、キャッシュ(`cache.set`)とも分けて扱えるため。
- 判定が真なら、新しい状態 **`checking`** を出す。キャッシュには従来どおり `done` を入れる。そのため、再訪・restore では必ず `done` が出て、チェックは出ない(Q1)。
- チェックの表示時間は **CSS の1つのカスタムプロパティだけ**で持つ。新部品 `CompletionCheck` の「保持アニメーション」の `animationend` で完了を通知し、`checking` → `done` に進める。JS 側に ms の数値を持たない(06号、3.3 の「1か所」)。
- reduced-motion でも保持アニメーション(見た目を変えない)は動かす。描く動きだけを止めるので、静止表示の時間も同じ1か所の値で決まる(Q4)。

### 2.2 状態遷移(ランナー内部の状態)

| 現状態 | きっかけ | 次状態 | 備考 |
| --- | --- | --- | --- |
| idle / done / failed / checking | `run(req, key)` | running | 既存どおり前の要求を取り消す。checking 中の再実行もこれ |
| running | ok 受信、待ち時間 < 5000 | done | 既存どおり。`cache.set(done)` |
| running | ok 受信、待ち時間 ≥ 5000 | **checking** | `cache.set(done)` は同じく行う(キャッシュは done) |
| running | error(cancelled) | idle | 既存どおり。チェックなし |
| running | error / out-of-range / not-applicable / 例外 | failed | 既存どおり。チェックなし |
| running | `cancel()` | idle | 既存どおり |
| checking | `finishCheck()`(保持アニメーションの終了) | done | |
| checking | `restore(key)` で `key` が checking の key と違う | `cache.get(key)` があればそれ、無ければ checking を done にしたもの(emit は1回だけ) | 計算方法を切り替えたとき。チェックは消え、表示は新しい key に対する idle になる |
| checking | `restore(key)` で `key` が checking の key と同じ | checking のまま | 既存どおり「表示上 idle でなければ何もしない」 |
| checking | `dispose()`(画面を離れる) | done(emit なし。既存の running の扱いと同じ書き方) | 再訪時は cache の done を表示(チェックなし) |
| checking | `cancel()` | checking のまま | 中止ボタンは出ていない |

- 待ち時間は `now() - startedAt`(壁時計)。`res.elapsedMs` は使わない(Q1 補)。
- 境界は「5000 以上」でチェックあり(「5秒以上」)。

### 2.3 画面の見え方(checking のとき)

| 部分 | running | checking | done |
| --- | --- | --- | --- |
| 操作行のボタン | 「中止」(outlined) | 「計算する」(filled) | 「計算する」 |
| 計算方法の2択 | 無効 | **有効** | 有効 |
| 「時間がかかります」 | 出さない | 出さない | 出さない |
| 計算中ブロックの図形 | `CircularProgress`(`label="計算中"`) | **`CompletionCheck`** | ブロックなし |
| 計算中ブロックの文言 | 「計算中…」 | **「完了」** | — |
| 経過時間 | 1秒ごとに更新 | **`waitedMs` の最終値で固定** | — |
| 読み上げ領域(計算中ブロックの外。常に存在) | 空 | 「計算が終わりました」 | checking から来た done では文言を残す。キャッシュからの再表示の done、作り直した直後の done では空 |
| 結果 | なし | **なし**(早出ししない) | 表示 |

- チェックの図形にクリックやタップの処理は付けない(Q2「何もしない」)。
- チェック中の操作で起きること(Q2 の「破綻しない扱い」):
  - 「計算する」: 再実行。チェックは消え、running になる。
  - 計算方法の切替: key が変わるので、チェックは消え、新しい条件の idle(「計算する」と、該当すれば「時間がかかります」)になる。元の方法に戻すと、cache の done が結果として出る(チェックは出ない)。これは done 表示中に切り替えたときと同じ見え方である。
  - 戻る(画面を離れる): 再訪時は結果がそのまま出る(チェックなし)。

## 3. 新部品 `CompletionCheck`(`src/ui/expressive/CompletionCheck.tsx` + `completion-check.css`)

### 3.1 API

```ts
export interface CompletionCheckProps {
  /** 保持アニメーション(completion-check-hold)が終わったときに1回だけ呼ぶ */
  onDone: () => void;
  className?: string | undefined;
}
export function CompletionCheck(props: CompletionCheckProps): React.JSX.Element;
```

- `src/ui/expressive/index.ts` の末尾に `export { CompletionCheck, type CompletionCheckProps } from './CompletionCheck';` を追記する。
- ルート要素は `<span class="completion-check" aria-hidden="true">`(Q5)。role は付けない。
- `onDone` の呼び出し条件:
  - ルート要素の `onAnimationEnd` で、`event.target === event.currentTarget` かつ `event.animationName === 'completion-check-hold'` のとき。子要素(円・チェック線)の animationend はバブリングしてくるので、この条件で除く。
  - 予備: マウント時に `getComputedStyle(root).animationDuration` を読み、`s`/`ms` の数値に直せたときだけ、その **2倍**の時間で `setTimeout` を張る(animationend が何らかの理由で来ないときに、結果が出ないまま止まるのを防ぐ)。読めない・0 のとき(空文字、`0s`。CSS を評価しない happy-dom のテスト環境を含む)は張らない。アンマウントで解除する。
    - 値は先頭の1つ(`,` 区切りの最初)だけを使う。`"1s"` → 1000ms、`"0.8s"` → 800ms、`"800ms"` → 800ms と解釈する。
    - 秒→ミリ秒の換算には定数 `const MS_PER_SECOND = 1000;` を1行だけ置く。このファイルにある3桁以上の数値は、この1行だけにする(9.2-5)。
  - `useRef` のフラグで、`onDone` は最大1回だけ呼ぶ。animationend が先に来たら、予備タイマーは解除するか、来ても呼ばない。
  - 表示時間そのもの(800・1000 等)は TS に書かない。予備タイマーの時間は、CSS の算出値から求める(06号)。

### 3.2 寸法と要素(mockup で確認済み)

- ボックスは `CircularProgress` と同じ。`width`/`height: var(--circular-progress-size, 3rem)`、`display: inline-flex`、`flex-shrink: 0`。背景なし。
- `<svg class="completion-check__svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">`
  - 円: `<circle class="completion-check__ring" cx={24} cy={24} r={18} />`。`stroke: var(--md-sys-color-primary)`、`stroke-width: 4`、`fill: none`、`stroke-linecap: round`。描き始めを12時方向にするため `transform: rotate(-90deg)`、`transform-origin: 50% 50%`。
  - チェック線: `<polyline class="completion-check__mark" points="15 24.5 21.5 31 33 18" />`。`stroke: var(--md-sys-color-primary)`、`stroke-width: 4`、`fill: none`、`stroke-linecap: round`、`stroke-linejoin: round`。
- 長さ:
  - 円周は 113.1(#159 と同じ)。
  - チェック線の長さは 9.19 + 17.36 ≒ **26.6**。中心からの最遠点は約10.8で、線幅を足しても円の内縁(半径16)の内側に収まる。
- チェック線の色は primary(円と同色)。オーナーが承認見本(mockup)どおりで確定(2026-11-30)。

### 3.3 動き(内訳と時間配分)

**基準スタイル(@keyframes の外)は「描き終わった状態」にする。** reduced-motion で animation を止めたとき、そのまま完成図になる(Q4)。

| 要素 | アニメーション | 時間 | 開始 | イージング | 変化 |
| --- | --- | --- | --- | --- | --- |
| 円 | `completion-check-ring` | `--md-sys-motion-duration-medium2`(300ms) | 0 | `--md-sys-motion-easing-emphasized-decelerate` | `stroke-dasharray: 113.1 113.1`、`stroke-dashoffset` 113.1 → 0 |
| チェック線 | `completion-check-mark` | `--md-sys-motion-duration-short4`(200ms) | 300ms(`animation-delay: var(--md-sys-motion-duration-medium2)`) | `--md-sys-motion-easing-emphasized-decelerate` | `stroke-dasharray: 26.6 26.6`、`stroke-dashoffset` 26.6 → 0 |
| ルート | `completion-check-hold` | **`--completion-check-hold`(下表から選ぶ)** | 0 | `--md-sys-motion-easing-linear`(CSS キーワードの `linear` ではなくトークン) | 見た目を変えない(`opacity: 1` → `1`)。終わりの animationend で `onDone` |

- 円とチェック線には `animation-fill-mode: backwards` を付ける。開始待ちの間(チェック線の 0〜300ms)に、描き終わった基準スタイルが見えてしまうのを防ぐ。
- **描き始めまでは見せない。** dash の長さが 0 の状態でも、丸キャップ(`stroke-linecap: round`)の点が描かれるおそれがある(円は12時の位置、チェック線は左端 (15,24.5))。そこで、円・チェック線のキーフレームの `0%` を `opacity: 0`、`1%` 以降を `opacity: 1` にする。チェック線は `backwards` で待機中も `0%` が効くので、円を描いている間は見えない。reduced-motion では animation が無いので、基準スタイル(不透明)のまま完成図になる。この点の見え方は mockup で確かめる(10章)。
- 描く動きは合計 **500ms**(円 300 + チェック線 200)で固定する。残りが「完成したチェックが静止して見える時間」になる。
- **表示時間の1か所**: `.completion-check { --completion-check-hold: <値>; }`。製造はこの1行だけを mockup の決定値にする。他の箇所(TS・テスト以外の CSS)に表示時間を書かない。

#### 表示時間の候補【確定: 案2。オーナーが設計承認時の mockup で選んだ(2026-11-30)】

| 案 | 値 | 総時間 | 内訳(描く / 静止) | 結果が遅れる時間 | MD3 の duration 用途との関係(参考、未確認) |
| --- | --- | --- | --- | --- | --- |
| 参考(Q2 当初) | `--md-sys-motion-duration-long4` | 600ms | 500 / 100 | 0.6秒 | 「長めに」の指示により不採用 |
| 案1 | `--md-sys-motion-duration-extra-long2` | 800ms | 500 / 300 | 0.8秒 | extra-long の短い側。静止が短く、描き終わりをかろうじて確認できる程度 |
| **案2(確定)** | `--md-sys-motion-duration-extra-long4` | 1000ms | 500 / 500 | 1.0秒 | トークンの最大値。描く時間と同じだけ静止する。5秒以上待った計算に対し、1秒の遅れは約2割以下 |
| 案3 | `calc(var(--md-sys-motion-duration-extra-long4) * 1.5)` | 1500ms | 500 / 1000 | 1.5秒 | トークンの範囲を超える(#159 の `extra-long4 × 1.4` と同じ書き方)。静止がはっきり見えるが、結果を待たされる感じが出やすい |

- 確定値: `.completion-check { --completion-check-hold: var(--md-sys-motion-duration-extra-long4); }`。案1・案3 は比較の記録として残す。
- 推奨した理由: 静止時間が描く時間と同じになり、「完了したこと」を見てから結果に移れる。遅れは1.0秒で、5秒以上待った利用者にとって相対的に小さい。
- reduced-motion では描く動きがないので、総時間がまるごと静止表示になる(確定値では 1.0秒)。

### 3.4 reduced-motion

```css
@media (prefers-reduced-motion: reduce) {
  .completion-check__ring,
  .completion-check__mark {
    animation: none;
  }
}
```

- ルートの `completion-check-hold` は止めない(見た目は変わらず、表示時間だけを決める)。

### 3.5 単位

06号に従う。`px`・`ms`・`cubic-bezier`・HEX・`rgb(` を直書きしない。SVG ユーザー単位の数値、`deg`、`rem`、`calc()` の倍率は可。

## 4. `CircularProgress` の reduced-motion 変更(`circular-progress.css` のみ)

### 4.1 値

円弧 L = 113.1 × 0.8 ≒ **90.5**、回転 θ = 0 とする。#159 3.2 の式から、トラックは次のとおり。

- 長さ: 113.1 − 90.5 − 16 = **6.6**(見かけは丸キャップ込みで約 10.6。#159 静止時の 63.2 から大きく短くなる)
- 回転: 0 + (90.5 + 8) × 3.1831 = **313.54deg**

### 4.2 書き方(基準スタイルは変えない)

- **基準スタイル(約30%: 円弧 `33.9 113.1`、トラック `63.2 113.1`・`rotate(133.37deg)`)は変えない。** reduced-motion の `@media` の中だけで 80% を指定する。
  - 理由: 基準スタイルは #159 で確定した値で、159-E2 のテスト(正規表現で `33.9 113.1`・`63.2 113.1` を検査)と #159 の受け入れ条件 6.2-6 がこれを前提にしている。基準を変えると #159 の確定値とテストの両方を書き換えることになる。
- 現在の `@media (prefers-reduced-motion: reduce)` ブロックを次のとおりに置き換える。

```css
@media (prefers-reduced-motion: reduce) {
  /* 伸縮をやめ、svg の回転だけ残す。円弧 約80%(90.5)、トラックは gap の式で残り */
  .circular-progress__arc,
  .circular-progress__track {
    animation: none;
  }
  .circular-progress__arc {
    stroke-dasharray: 90.5 113.1;
  }
  .circular-progress__track {
    stroke-dasharray: 6.6 113.1;
    transform: rotate(313.54deg);
  }
}
```

- `.circular-progress__svg` を `animation: none` の対象から外す(svg の linear 回転 `extra-long4 × 2` がそのまま動く)。
- 159-E2 の `@media ... animation: none` の正規表現は、このブロックでも一致する。159-E2 は変更しない。
- #159 設計書 6.1-6(「reduced-motion で約30%の静止」)の内容は、本 Issue で置き換わる。#159 の設計書は改訂しない(本書が後勝ち)。

## 5. 実行制御・画面の変更

### 5.1 `src/ui/engine/engine-run.ts`

```ts
export type EngineRunState =
  | { status: 'idle' }
  | { status: 'running'; startedAt: number; elapsedMs: number }
  | { status: 'done'; candidates: CandidateStat[]; elapsedMs: number; key: string }
  | {
      /** 5秒以上待った計算の完了直後。チェックを見せている間(結果はまだ出さない) */
      status: 'checking';
      candidates: CandidateStat[];
      elapsedMs: number;
      key: string;
      /** 利用者が待った時間(now() - startedAt)。経過時間の最終値として表示する */
      waitedMs: number;
    }
  | { status: 'failed'; reason: EngineFailReason; key: string };

/** この時間以上待った計算の完了時だけ、チェックを見せる(Q1。M3 の Long = Over 5s) */
export const CHECK_MIN_WAIT_MS = 5000;
```

- `visibleRunState`: `checking` も `done`・`failed` と同じく、key が違えば `IDLE_STATE` にする。
- `EngineRunner` に追加:

```ts
  /** checking を done に進める(チェックの表示が終わったとき)。checking 以外では何もしない */
  finishCheck: () => void;
```

- `run` の ok 分岐: `const waitedMs = now() - startedAt;` を求め、`done` を作って `cache.set(done)` したあと、`waitedMs >= CHECK_MIN_WAIT_MS` なら `emit({ ...done, status: 'checking', waitedMs })`、そうでなければ `emit(done)`。
- `restore(key)`: running の判定の直後に、次の分岐を入れる。`state.status === 'checking'` かつ `state.key !== key` のときは、`emit(cache.get(key) ?? toDone(state))` を**1回だけ**行って return する。emit を2回続けないため(独立レビュー P2-4)。それ以外は既存の処理のまま(checking で key が同じなら、表示上 idle ではないので何もしない)。
- `dispose`: `state.status === 'checking'` のときも done に置き換える(emit しない。既存の running の行と同じ書き方)。
- `cancel`: 変更しない(running 以外では何もしない)。
- checking → done の変換は、`waitedMs` を除いて `status: 'done'` にしたオブジェクトとする(内部の小関数でよい)。

### 5.2 `src/ui/engine/use-engine-run.ts`

- `UseEngineRun` に `finishCheck: EngineRunner['finishCheck'];` を追加し、`runner.finishCheck` を返す。

### 5.3 `src/ui/engine/EngineView.tsx`(計算中ブロック・読み上げ領域とその判定だけ)

- `EngineViewProps` に追加(`onCancel` の直後。既存行の並べ替えはしない):

```ts
  /** checking の表示(チェック)が終わったときに呼ぶ */
  onCheckDone: () => void;
```

- `const checking = run.status === 'checking';` を `running` の定義の直後に追加する。
- 計算方法の `disabled: running` と、「中止」/「計算する」の分岐は**変更しない**(checking は running ではないので、自然に「計算する」・有効になる)。「時間がかかります」の条件 `run.status === 'idle'` も変更しない。
- 計算中ブロックの分岐を `props.available && (running || checking)` に変え、中身を次のとおりにする。

```tsx
<div className="engine-screen__running">
  {checking ? (
    <CompletionCheck onDone={props.onCheckDone} />
  ) : (
    <CircularProgress label="計算中" />
  )}
  <p className="engine-screen__running-label">{checking ? '完了' : '計算中…'}</p>
  <span className="engine-screen__elapsed tabular-nums">
    {formatElapsed(checking ? run.waitedMs : run.elapsedMs)}
  </span>
</div>
```

  - `run.elapsedMs`/`run.waitedMs` は TypeScript の絞り込みが効く書き方にする(製造の裁量)。

- **読み上げ領域(独立レビュー P2-3 への対応。Q5 を守るため)**: 計算中ブロックの分岐の**直後**(failed の分岐の前)に、`available` によらず常に描画する。

```tsx
{/* biome-ignore lint/a11y/useSemanticElements: 設計書 issue-162 §5.3 で指定された WAI-ARIA status パターンのため */}
<p role="status" aria-live="polite" className="engine-screen__status">
  {announce ? '計算が終わりました' : ''}
</p>
```

  - `<output>` にはしない(既存の `SettingsScreen.tsx`・`Snackbar.tsx` と同じ方式で Biome を回避する)。
  - 計算中ブロックの外に置くのは、checking → done で計算中ブロックが消えても、読み上げ領域を DOM に残して発話が途切れないようにするため。
- **文言の規則(`announce` の真偽)**:

  | 描画時の `run.status` | `announce` |
  | --- | --- |
  | checking | true にする |
  | done | **直前の値を保つ**(checking から来た done は true のまま。キャッシュからの再表示・作り直した直後の done は false のまま) |
  | running・idle・failed | false にする |

  - 初期値は false(EngineView を作り直したとき、つまり再訪時は空)。
  - 実装は `EngineView` 内の `useState(false)` を、描画中に `run.status` を見て更新する形(React の「props の変化に応じて state を調整する」書き方。値が変わるときだけ `setAnnounce` する)を推奨する。ref でもよい。ただし、**`run` が checking の最初の描画で、もう文言が出ていること**(`useEffect` で後から入れる方式は不可。162-V1 が `renderToStaticMarkup` の1回の描画で検査するため)。
  - `EngineRunState` は増やさない。
- `import { CircularProgress, CompletionCheck, ConnectedButtonGroup } from '../expressive';`(既存の import 行に1語追加)。`useState` は既に import 済み。
- 結果の表示条件 `run.status === 'done'` は変更しない(checking では結果を出さない)。

### 5.4 `src/ui/engine/engine.css`(`.engine-screen__elapsed` の直後に追記)

```css
/* 読み上げ専用(画面には出さない) */
.engine-screen__status {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
```

- 1px は見た目の値ではなく、読み上げ専用要素の定型である(engine.css には既存の px の用例がある)。absolute なので、`.engine-screen__content` の並びに隙間を作らない。

### 5.5 `src/ui/screen/EngineScreen.tsx`

- `<EngineView ... onCancel={engine.cancel}` の直後に `onCheckDone={engine.finishCheck}` を1行追加する。それ以外は変えない。

## 6. mockup が再現すべき値(統括が mockup に写す)

| 項目 | 値 |
| --- | --- |
| 図形のボックス | 3rem 四方(48)。背景なし。計算中ブロック(`.engine-screen__running`: 縦並び・中央揃え・`gap: 0.75rem`・上下 `padding: 3rem`)の先頭 |
| svg | viewBox 0 0 48 48 |
| 円 | 中心 (24,24)、r=18、線幅4、丸キャップ、色 primary、12時方向から時計回りに描く。円周 113.1 |
| チェック線 | 折れ線 (15,24.5)→(21.5,31)→(33,18)、線幅4、丸キャップ・丸結合、色 primary。長さ 26.6 |
| 動き | 0〜300ms: 円を描く(`--md-sys-motion-easing-emphasized-decelerate`)。300〜500ms: チェック線を描く(同)。500ms〜総時間: 静止 |
| 描き始めの前 | 円もチェック線も見せない(各キーフレームの 0% は `opacity: 0`、1% 以降は 1)。チェック線は 0〜300ms の間は見えない。丸キャップの点が先に見えていないかを確かめる |
| 総時間 | **1000ms(案2で確定)**。比較の記録: 案1 800ms / 案3 1500ms。終わったら結果を表示し、計算中ブロックは消える |
| 文言 | 図形の下に「完了」(title-medium、on-surface)、その下に経過時間の最終値(例「23秒」。body-medium、on-surface-variant、tabular-nums) |
| 操作行 | チェック中は「計算する」(filled)と計算方法の2択(有効)。「時間がかかります」は出さない |
| 比較用: 計算中 | 同じ位置に円形プログレス(#159 のまま)、「計算中…」、経過時間が1秒ごとに増える、操作行は「中止」(outlined)・2択は無効 |
| 対象の待ち時間 | 5秒以上待った完了だけチェックを出す(壁時計で測る。5秒未満はチェックなしで結果) |
| reduced-motion: チェック | 描く動きなし。完成した円とチェック線を、総時間ぶん静止表示 |
| reduced-motion: スピナー | 伸縮なし。円弧 primary 長さ 90.5(約80%)・回転 0、トラック secondary-container 長さ 6.6・回転 313.54deg、どちらも線幅4・丸キャップ。svg 全体が `extra-long4 × 2`(2秒)で1周の linear 回転を続ける |
| 読み上げ | 画面に出ない。「計算が終わりました」(mockup では再現不要) |

## 7. 変更ファイルと変更禁止

### 7.1 変更ファイル

| ファイル | 変更 |
| --- | --- |
| `src/ui/expressive/CompletionCheck.tsx` | 新規(3章) |
| `src/ui/expressive/completion-check.css` | 新規(3章) |
| `src/ui/expressive/CompletionCheck.test.tsx` | 新規(9.1 の 162-C1〜C4) |
| `src/ui/expressive/index.ts` | 末尾に export を追記 |
| `src/ui/expressive/circular-progress.css` | reduced-motion の `@media` ブロックだけを置き換え(4.2) |
| `src/ui/expressive/CircularProgress.test.tsx` | 末尾にテスト 162-P1 を追加。159-E1・159-E2 は変更しない |
| `src/ui/engine/engine-run.ts` | 5.1 |
| `src/ui/engine/engine-run.test.ts` | 末尾に 162-R1〜R4 を追加。既存テストは変更しない |
| `src/ui/engine/use-engine-run.ts` | 5.2 |
| `src/ui/engine/EngineView.tsx` | 5.3(props 1項目、`checking` の1行、`announce` の状態と更新、import 1語、計算中ブロック、その直後の読み上げ領域のみ) |
| `src/ui/engine/engine.css` | 5.4(`.engine-screen__elapsed` の直後に追記のみ) |
| `src/ui/engine/engine-view.test.tsx` | `view()` の既定値に `onCheckDone: noop` を1行追加(`onCancel: noop` の直後)。テスト 162-V1・V2 を**ファイル末尾**に新しい `describe` で追加 |
| `src/ui/engine/engine-view-announce.test.tsx` | 新規(162-V3。happy-dom) |
| `src/ui/screen/EngineScreen.tsx` | 5.5 の1行 |
| `src/ui/screen/EngineScreen.test.tsx` | テスト 162-S1 を**ファイル末尾**に新しい `describe` で追加 |
| `src/ui/screen/AppHeader.test.tsx` | 302〜329行付近で直接描画している `<EngineView ... />` に、`onCheckDone={noop}` を1行追加(`onCancel={noop}` の直後)。それ以外は変えない(`onCheckDone` を必須にしたため、型検査を通すのに要る) |

### 7.2 変更禁止

- `src/core/**`、`src/engine/**`、`wasm/**`、`src/ui/theme/**`(トークン定義)、`package.json`、`package-lock.json`、`vite.config.ts`、`biome.json`
- `src/ui/expressive/CircularProgress.tsx`、`src/ui/engine/engine-estimate.ts`、`src/ui/engine/EngineResult.tsx`、`src/ui/engine/chart-series.ts`
- `circular-progress.css` の基準スタイル(`@media` の外)とキーフレーム
- 既存テストの既存アサーション(上表の追記を除く)
- `docs/` 配下(ヘルプ文言の変更なし。設計書 #159 も改訂しない)

## 8. #190 との並行製造

- #190(計算画面の受け入れ「M種N枚」表示と、向聴数・ルールの表示)は別の統括が並行して設計・製造する。**#162 を先に検収・マージし、#190 はそのあと `main` に rebase して競合を解消してから検収する。**
- #162 は変更を計算中ブロック・読み上げ領域・新部品に閉じ込め、重なるファイルでは**既存行の並べ替え・整形変更・リネームをしない**。追記は指定の位置だけにする。

| 重なりうるファイル | #162 が触る箇所 | #190 側(rebase する側)への注意 |
| --- | --- | --- |
| `src/ui/engine/EngineView.tsx` | `EngineViewProps` に `onCheckDone` 1項目(`onCancel` の直後)、`checking` の定義1行と `announce` の状態(`running` の定義の近く)、`../expressive` の import に `CompletionCheck`、計算中ブロック(`props.available && running` の分岐)全体と、その直後の読み上げ領域の `<p role="status">` | 候補表の見出し等の変更とは離れている。`EngineViewProps` に項目を足す場合、`onCheckDone` の行と隣接すると競合しうる。計算中ブロックと読み上げ領域には手を入れないこと |
| `src/ui/engine/engine.css` | `.engine-screen__elapsed` の直後に `.engine-screen__status` を追記 | 同じ位置に追記した場合だけ競合する。#190 の追記は候補表・結果側の規則の近くに置くこと |
| `src/ui/engine/engine-view.test.tsx` | `view()` 既定値に `onCheckDone: noop` 1行、末尾に `describe` 追加 | `view()` に既定値を足すなら `onCheckDone` 行の隣は避ける。末尾への `describe` 追加は両方が末尾に足すので競合するが、両方を残せばよい。#190 で `EngineViewProps` を必須追加するなら、#162 の新テストの `view()` 呼び出しも通ることを確かめる |
| `src/ui/screen/EngineScreen.tsx` | `onCheckDone={engine.finishCheck}` 1行(`onCancel` の直後) | #190 が `EngineView` に props を足す場合、同じ箇所の近くになりうる。両方の行を残す |
| `src/ui/screen/EngineScreen.test.tsx` | 末尾に `describe` 追加 | 末尾の競合は両方残せばよい |
| `src/ui/screen/AppHeader.test.tsx` | `<EngineView>` の直接描画に `onCheckDone={noop}` 1行 | #190 が `EngineViewProps` に必須項目を足すなら、ここも同じく直す必要がある。隣接行なら両方残す |

- #162 で `EngineRunState` に `checking` が増える。#190 が `run.status` で分岐を書く場合、`checking` では結果(候補表、13枚の要約や有効牌カード等、`EngineResult` 以下のすべて)を出さない前提にすること。

## 9. 受け入れ条件

### 9.1 単体テスト(製造が追加し、`npm test` で通る)

DOM を使うテストファイル(`CompletionCheck.test.tsx` は新規なので必ず)の先頭に `// @vitest-environment happy-dom` を置き、`afterEach` で `cleanup()` と `vi.restoreAllMocks()` を行う(`Snackbar.test.tsx` に倣う。jsdom は導入されていない)。部分一致のアサーションには、05号のとおり直前に理由のコメントを書く。

- **162-C1**(`CompletionCheck.test.tsx`): `renderToStaticMarkup(<CompletionCheck onDone={noop} />)` に、`class="completion-check"`、`aria-hidden="true"`、`viewBox="0 0 48 48"`、`class="completion-check__ring"`、`r="18"`、`class="completion-check__mark"`、`points="15 24.5 21.5 31 33 18"` が含まれ、`role=` を含まない。
- **162-C2**(同): `@testing-library/react` の `render` で描画し、ルート要素に `fireEvent.animationEnd(root, { animationName: 'completion-check-hold' })` で `onDone` が1回呼ばれる。同じイベントをもう一度送っても1回のまま。子要素(`.completion-check__ring`)に `animationName: 'completion-check-ring'` の animationEnd を送っても呼ばれない。happy-dom で `fireEvent.animationEnd` に `animationName` が載らない場合は、`new Event('animationend', { bubbles: true })` に `animationName` を `Object.defineProperty` で付けて `fireEvent(root, ev)` で送る(製造の裁量)。
- **162-C3**(同、CSS ソース検査): `completion-check.css` に次がある。`--md-sys-color-primary`、`--completion-check-hold:` の定義がちょうど1か所、`@keyframes completion-check-ring`・`completion-check-mark`・`completion-check-hold`、`stroke-dashoffset`、ring と mark のキーフレームの `0%` に `opacity: 0`、`animation-fill-mode: backwards`(または `animation` 一括指定の `backwards`)、`@media (prefers-reduced-motion: reduce)` 内の `animation: none`。次が無い: HEX、`rgb(`、`[0-9]px`、`[0-9]ms`、`cubic-bezier`、`d: path(`。
- **162-C4**(同、予備タイマー): `vi.useFakeTimers()` と `vi.spyOn(window, 'getComputedStyle')` で `animationDuration` を差し替えて描画し、次を確かめる。
  - `"1s"`: 1999ms 進めても呼ばれず、2000ms で `onDone` が1回呼ばれる。
  - `"800ms"`: 1599ms で呼ばれず、1600ms で1回。
  - `"1s"` で描画し、2000ms より前にアンマウントすると、その後 2000ms 進めても呼ばれない(`vi.getTimerCount()` が 0 になることでもよい)。
  - `"1s"` で、先に animationend(`completion-check-hold`)を送ると1回呼ばれ、2000ms 進めても1回のまま。
  - `"0s"` と `""` では、描画直後の `vi.getTimerCount()` が 0(タイマーを張らない)。
  - 後始末で `vi.useRealTimers()` を呼ぶ。
- **162-P1**(`CircularProgress.test.tsx`): CSS ソースから `@media (prefers-reduced-motion: reduce)` のブロック全体を取り出す(内側に `{}` が3組あるので、`[^}]*` ではなく、開き括弧から対応する閉じ括弧までを数えて取り出すか、ファイル末尾のブロックであることを使って `@media` 以降を取る)。そのブロックの中で、次を確かめる。
  - `animation: none` を持つ規則のセレクタが `.circular-progress__arc` と `.circular-progress__track` の両方を含み、`.circular-progress__svg` を含まない。ブロック全体にも `.circular-progress__svg` が無い。
  - `.circular-progress__arc` だけをセレクタに持つ規則に `stroke-dasharray: 90.5 113.1` がある。
  - `.circular-progress__track` だけをセレクタに持つ規則に `stroke-dasharray: 6.6 113.1` と `rotate(313.54deg)` がある。
  - 数値の検算(期待値は実装からコピーせずテスト内で計算する): 90.5 / 113.1 が 0.79〜0.81、6.6 が 113.1 − 90.5 − 16 と ±0.1 で一致、313.54 が (90.5 + 8) × 3.1831 と ±0.5 で一致。
- **162-R1**(`engine-run.test.ts`): `now` を注入し、`startedAt` から 4999 経過で ok を返すと `done`(checking にならない)。5000 経過で返すと `checking` で `waitedMs === 5000`。どちらも `cache.get(key)` は `status: 'done'`。
- **162-R2**(同): checking で `finishCheck()` を呼ぶと `done` になり、candidates・key・elapsedMs が保たれ、`waitedMs` を持たない。done・idle・running で `finishCheck()` を呼んでも状態は変わらない。checking で `cancel()` を呼んでも checking のまま。
- **162-R3**(同): checking 中の `restore(同じkey)` では checking のまま。`restore(別のkey)` では、購読者がちょうど1回呼ばれて done になり(`visibleRunState(..., 別のkey)` は idle)、続けて `restore(元のkey)` でも done のまま(checking に戻らない)。checking 中の `run()` で running になる。checking 中の `dispose()` では購読者が呼ばれず、その後の `getState()` は done で `waitedMs` を持たない。
- **162-R4**(同): ok 以外(error・cancelled・out-of-range・例外)は、5000 以上待っても checking にならない。`visibleRunState` は key 違いの checking を idle にし、同じ key ならそのまま返す。
- **162-V1**(`engine-view.test.tsx`): `run` を checking(`waitedMs: 23000`、`elapsedMs: 21000`、`candidates` は空でないモック。既存の `cand(...)` で1件以上作る)にすると、`completion-check` があり `circular-progress` が無い。「完了」と「23秒」が出て、「計算中…」と「21秒」は出ない。「計算する」があり「中止」が無い。計算方法の選択肢が `disabled` でない。`engine-result` が無い(既存の 77 行と同じ検査)。`role="status"` の要素の文言が「計算が終わりました」。「時間がかかります」は `slow=true` でも出ない。
- **162-V2**(同): running では `role="status"` の要素があり、文言は空。表示順は図形 →「計算中…」→ 経過時間(既存 U-5 の順序が保たれる)。`available=false`・idle のときも `role="status"` の要素がある(文言は空)。`role="status"` の要素は `.engine-screen__running` の外にある。
- **162-V3**(**新規ファイル** `src/ui/engine/engine-view-announce.test.tsx`。先頭に `// @vitest-environment happy-dom`。`engine-view.test.tsx` は node 環境の `renderToStaticMarkup` で書かれており、環境指定を足すと全テストに波及し #190 とも競合するため、別ファイルにする。props は同じ形の既定値を自前で用意し、`render` と `rerender` を使う):
  - checking で描画 → 同じ key の done に `rerender` すると、`engine-result` が出て、`role="status"` の文言は「計算が終わりました」のまま残る。続けて running に `rerender` すると空になる。
  - 最初から done(キャッシュからの再表示に当たる)で描画すると、文言は空。
  - checking → idle、checking → failed の `rerender` でも空になる。
- **162-S1**(`EngineScreen.test.tsx`): 既存の `mountScreen` の流儀で、フェイク client の応答を手動で解決できるようにする。`mountScreen` の**後**で `vi.spyOn(Date, 'now')` を張り、待ち時間が 5000 以上になる値を返させてから応答を解決する。`vi.useFakeTimers()` は使わない(`waitFor` と噛み合わずに止まるため)。`spy.mockRestore()` は `try/finally` で必ず呼ぶ(このファイルの `afterEach` に `vi.restoreAllMocks()` が無いため)。テストの期限は既存の `it` と同じ `30_000`。確かめること: チェックと「完了」が出て `engine-result` が無い。チェックのルートに `animationName: 'completion-check-hold'` の animationEnd を送ると(載らない場合は 162-C2 の代替)、`engine-result` が出てチェックが消え、`role="status"` の文言は残る。待ち時間 5000 未満では、チェックを経ずに `engine-result` が出て、文言は空。

### 9.2 検収で実行する項目

#### 9.2.0 並列検収の分担(オーナー指示 2026-11-30。統括が追記)

本 Issue は並列検収の対象とする。検収担当(Opus)と測定担当(Sonnet)を、統括が同時に呼ぶ。

- **並列にする理由**: 作業ツリーを書き換えるもの(red の改変、ビルド)と、変更を読むだけの判定を分けると、待ち時間が重ならず検収が早く終わる。また、機械的な実行と記録(Sonnet)と、目視と合否の判定(Opus)の文脈を分けられる。
- **分担**:

  | 区分 | 担当 | 項目 | 条件 |
  | --- | --- | --- | --- |
  | (a) 読み取り専用 | 検収担当 | 9.2-2・9.2-3 の `src` の grep・9.2-4・9.2-5・9.2-6、9.1 の各テストの中身の確認(`git show`・`git diff`・`grep`・ファイルを読むことだけ) | 測定と同時に行ってよい。作業ツリーのファイルを書き換えない。`npm`・`vitest`・ビルドを実行しない |
  | (b) 測定 | 測定担当 | 9.2-1、9.2-3 の `dist` の grep、9.2-12(バンドル)、9.2-13 の red の実行(先に対照実験。改変は1件ずつ戻す) | 終わったら作業ツリーを戻し、`git status --porcelain` と `git diff --stat` が空であることをログに書いて報告する |
  | (c) 測定のあと | 検収担当 | 9.2-7〜9.2-10(本番ビルドの preview での目視と記録)、9.2-13 の判定(測定担当のログを読んで合否を決める) | (b) の完了報告を受けてから行う。preview は検収担当が自分で起動し、自分のポートだけを止める |

- **運用ルール**:
  1. (a) と、(b) の完了報告のあとに行う (c) を分ける(上の表)。
  2. (b) は、ビルドと全テストを回すので軽くはない。統括は、測定担当を呼ぶ前に首席の了承を1回取る。本 Issue に、意図的に負荷をかける試験はない。
  3. 自分が起動したプロセス(preview など)は、自分の PID かポートだけを止める。`pkill` は使わない。
  4. ログの置き場所(LOGDIR)は、本 Issue だけのディレクトリにする(例: `$TMPDIR/issue-162-inspect/`)。測定担当は、実際に使った LOGDIR の絶対パスを報告に書く。ログには、実行した時刻、改変と戻しの記録、最後の `git diff --stat` を書く。
  5. ログの区切りの目印は、テストの出力と重ならない語にする(例: `@@start 9.2-13-1`・`@@end 9.2-13-1`)。
  6. ログの文字列の加工は、perl か awk で書く(BSD sed の差を避ける)。
  7. 並列にする理由は、上の「並列にする理由」のとおり。

1. `npm run lint` / `npm run typecheck` / `npm run format:check` / `npm test` がすべて成功する。9.1 の各テスト名がテスト出力に現れる。
2. 直書きなし: `grep -nE "#[0-9a-fA-F]{3,8}\b|rgb\(|[0-9]px|[0-9]ms|cubic-bezier" src/ui/expressive/completion-check.css src/ui/expressive/circular-progress.css` が0件(終了コード 1 で出力なし)。
3. `d: path()` なし: `grep -rn "d: path(" src --exclude='*.test.ts' --exclude='*.test.tsx'` が0件(テストファイルは検査用の文字列を含むので除外する。zsh では `*` をクォートしないとコマンド自体が実行されないので、必ずクォートする)。`npm run build` 後の `grep -l "d:path(" dist/assets/*.css` も0件。どちらも「no matches found」等のエラーではなく、grep が実行されて出力が無いことを確かめる。
4. 表示時間が1か所: `grep -rn "completion-check-hold" src --exclude='*.test.ts' --exclude='*.test.tsx'` のヒットが `src/ui/expressive/completion-check.css`(定義・keyframes・animation 指定)と `CompletionCheck.tsx`(`animationName` の比較)に限られる。`grep -c -- "--completion-check-hold:" src/ui/expressive/completion-check.css` が 1。値が `var(--md-sys-motion-duration-extra-long4)`(案2、10章)である。
5. JS に表示時間の数値が無い(意図: 表示時間を TS に直書きせず、CSS の1か所だけで持つこと):
   - `grep -nE "[0-9]{3,}" src/ui/expressive/CompletionCheck.tsx` のヒットが、`const MS_PER_SECOND = 1000;` の1行だけ(秒→ミリ秒の換算定数は例外として認める)。
   - `grep -nE "\b(600|800|1000|1500|1600|2000|3000)\b" src/ui/expressive/CompletionCheck.tsx` のヒットも、その1行だけ。
   - `grep -n "5000" src/ui/engine/engine-run.ts` は `CHECK_MIN_WAIT_MS` の定義1行だけ。
6. 変更範囲: `git diff --stat origin/main...HEAD` が 7.1 の表のファイルだけで、7.2 のファイルを含まない。`git diff origin/main...HEAD -- src/ui/expressive/circular-progress.css` の変更行が `@media (prefers-reduced-motion: reduce)` ブロック内に限られる。`EngineView.tsx` と `AppHeader.test.tsx` の差分に、5.3・7.1 で挙げた以外の行(並べ替え・整形)が無い。
7. 本番ビルドでの目視(遅い計算の完了): `npm run build` のあと `npx vite preview --port <空きポート>` を自分で起動し、`http://localhost:<空きポート>/mj-3player-calc/` を開く(base は `scripts/build-config.ts` の `PRODUCTION_BASE`。01号に従い dev サーバーは使わない。止めるときはそのポートだけを止める)。
   - 再現: 入力画面で **14枚・1向聴**の手(例: `m1 m9 p1 p2 p3 p5 p6 s2 s3 s4 s7 s8 z1 z1`。ランダム入力で1向聴の14枚を作ってもよい)を入れ、計算画面で「手替わりを詳しく」を選んで「計算する」。Worker 内の実測が約23秒(engine-estimate.ts)で、5秒を必ず超える。速すぎて超えない場合は DevTools の Performance で CPU を 6x slowdown にする。
   - 合格: 完了の瞬間に、スピナーと同じ位置・大きさで円が描かれ、続いてチェック線が引かれる。描き始める前に丸い点が見えない。文言が「完了」に、経過時間が最終値で止まる。ボタンが「計算する」・計算方法が有効になる。チェックが静止して見えたあと(総時間は 10章で決まった値)、結果が表示され、チェックのブロックが消える。チェックをタップしても結果は早く出ない。ライト/ダークの両方で円・チェック線が見える。
8. 本番ビルドでの目視(速い計算・対象外): 同じサーバーで 13枚・概算・1向聴など1秒程度で終わる計算を実行し、チェックが出ずに結果が出る。画面を離れて戻る(戻る → 再び計算画面)と、結果がそのまま出てチェックは出ない。計算中に「中止」を押すとチェックは出ない。
9. 本番ビルドでの目視(reduced-motion): DevTools の Rendering で `prefers-reduced-motion: reduce` をエミュレートする。
   - スピナー: 計算中、円弧の長さが変わらず(円周の約8割)、トラックが短く(円弧の両端の隙間の間に短く)見え、全体が回転し続ける。止まって見えたら不合格。
   - チェック: 7. の手順で完了させると、描く動きなしで完成した円とチェックが出て、総時間ぶん静止してから結果が出る。
10. 読み上げ領域・属性・色の記録(チェックの表示は約1秒で消えるので、目視ではなく記録で確かめる): 7. の「計算する」を押す**前**に、DevTools の Console で次を実行しておき、完了後に出力された2行を PR 本文に貼る。

    ```js
    (() => {
      const primary = (() => {
        const d = document.createElement('span');
        d.style.color = 'var(--md-sys-color-primary)';
        document.body.append(d);
        const v = getComputedStyle(d).color;
        d.remove();
        return v;
      })();
      let seen = false, gone = false, t0 = 0;
      const status = () => document.querySelector('.engine-screen__status');
      new MutationObserver((_, obs) => {
        const c = document.querySelector('.completion-check');
        if (c && !seen) {
          seen = true;
          t0 = performance.now();
          const ring = c.querySelector('.completion-check__ring');
          console.log('[162] check shown', {
            checkAriaHidden: c.getAttribute('aria-hidden'),
            checkRole: c.getAttribute('role'),
            statusRole: status()?.getAttribute('role'),
            statusLive: status()?.getAttribute('aria-live'),
            statusText: status()?.textContent,
            statusInRunning: !!status()?.closest('.engine-screen__running'),
            ringStroke: ring && getComputedStyle(ring).stroke,
            primary,
            hold: getComputedStyle(c).animationDuration,
            hasResult: !!document.querySelector('.engine-result')
          });
        }
        if (seen && !gone && !document.querySelector('.completion-check')) {
          gone = true;
          console.log('[162] check removed', {
            shownMs: Math.round(performance.now() - t0),
            statusText: status()?.textContent,
            hasResult: !!document.querySelector('.engine-result')
          });
          obs.disconnect();
        }
      }).observe(document.body, { childList: true, subtree: true });
    })();
    ```

    - 合格(1行目): `checkAriaHidden` が `"true"`、`checkRole` が `null`、`statusRole` が `"status"`、`statusLive` が `"polite"`、`statusText` が `"計算が終わりました"`、`statusInRunning` が `false`、`ringStroke` が `primary` と同じ値(`sideEffects` で CSS が落ちていないことの確認を兼ねる)、`hold` が 10章で決まった総時間、`hasResult` が `false`。
    - 合格(2行目): `shownMs` が総時間に近い(±300 程度。予備タイマーの2倍に達していない)、`statusText` が `"計算が終わりました"`(結果が出ても残る)、`hasResult` が `true`。
    - そのあと 8. の速い計算を実行し、Elements で `.engine-screen__status` の文言が空になることを確かめる。画面上に「計算が終わりました」の文字が見えないことも確かめる。
    - 実際のスクリーンリーダーでの読み上げは、検収では求めない(13章)。
11. (9.2-10 に統合した。`ringStroke` と `primary` の一致で、本番ビルドで CSS が落ちていないことを確かめる。)
12. バンドル: 09号の方法で初回JSを実測し、目標値 **131,570 B**(基準 131,370 + 200)との差を記録する。参考に `EngineScreen-*.js`・`EngineScreen-*.css` の gzip も記録する。
    - 目標値を超えたら、「収まらなかった」と即断せず、意図しない取り込み(例: `CompletionCheck` や `completion-check.css` が初回チャンクに入っていないか。`grep -l "completion-check" dist/assets/index-*.js dist/assets/index-*.css` で確かめる)を先に調べ、見つかれば除く(09号6項)。
    - 製造担当の最終報告と、検収担当の PR 本文の両方に、基準値・実測値・増分・積算した増分との差・超過した場合の超過量と原因を書く(09号7項)。超過しても不合格にはしない。
13. red の先行確認(05号): 製造担当は、次の主要な新しい動きについて、実装を意図的に壊して該当テストが落ちることを確かめ、手順と結果を最終報告に書く。検収担当は、05号の対照実験(意味を変えない改変で落ちないこと)を先に行ってから、同じ範囲で判定する。判定の範囲はこの表に限る。

    | 壊し方 | 落ちるべきテスト |
    | --- | --- |
    | `CHECK_MIN_WAIT_MS` の比較を `>=` から `>` にする | 162-R1 |
    | EngineView の結果の表示条件を `run.status === 'done' \|\| run.status === 'checking'` にする | 162-V1 |
    | `finishCheck` を空の関数にする | 162-R2、162-S1 |
    | reduced-motion の `animation: none` の対象に `.circular-progress__svg` を戻す | 162-P1 |
    | 読み上げの文言を変える、または done で空にする | 162-V1、162-V3 |
    | 予備タイマーの倍率を 2 から 1 にする | 162-C4 |

## 10. 監修

- **設計承認時の mockup で代替する(オーナー決定 2026-11-30)。製造後の実機監修は行わない。**
- mockup は統括が作った単体の HTML(リポジトリ外。6章の値と tokens.css の色を写し、表示時間・ライト/ダーク・reduced-motion・待ち時間を切り替えられる)。リポジトリには含めない。
- mockup で決める事項: チェックの表示時間(3.3 の案1〜案3)。あわせて、6章の値(チェック線の形・色、描き始める前に丸い点が見えないこと、reduced-motion のスピナーの80%)に違和感がないかを見てもらう。
- 設計承認時に、オーナーへ次の2つの解釈を確認する(どちらも統括の解釈で、1.1 に【統括の解釈】と書いた)。
  - Q1 補: 「5秒」は、利用者が待った時間(「計算する」を押してから完了を受け取るまでの壁時計)で測る。Worker 内の計算時間ではない。
  - Q3 補: 「濃い色は80%くらい」は、reduced-motion のときに円弧の長さを約80%に固定する意味で、トラックは短くなる。
- オーナー回答(2026-11-30、原文「1. 案2（1秒） 2. 3. 承認見本通りでよい」): 表示時間は案2(1.0秒)、80% の読み(Q3 補)とチェック線の色は mockup どおりで確定。統括が 3.3 の表と 6章の「総時間」に反映した。製造は `--completion-check-hold` の1行を `var(--md-sys-motion-duration-extra-long4)` にする。

## 11. バンドルの見込み

- 基準値: **131,370 B**(`main` = `c5cab8b`、1.4)。
- 増分の積算: 変更はすべて計算画面の遅延チャンク(`EngineScreen-*`)側に入る見込み。`CompletionCheck` は `EngineView` からしか使わず、`circular-progress` の CSS も現在そのチャンクに入っている(1.4)。`engine-run.ts` も計算画面からしか import されない。初回JSへの増分は、`expressive/index.ts` のバレルの export 追加による微増(0〜数十 B)と見込み、余裕をみて +200 B とする。
- **事前の実測はしていない(実挙動未確認)。** 09号2項は新しい部品の導入前の実測を求めるが、`CompletionCheck` はまだ存在せず、試作するとコードを書くことになり、設計担当の権限(02号「成果物の制約」)を超える。そのため、同じ置き方の `CircularProgress` が初回チャンクに入っていない実測(1.4)から類推した。製造後の実測(9.2-12)で確かめる。
- 目標値: **131,570 B**。参考に遅延チャンクは JS +約500 B、CSS +約300 B を見込む(記録のみ。これも類推)。

## 12. 後続Issueへの引き継ぎ

- `CHECK_MIN_WAIT_MS`(5秒)は M3 の Long の境界に合わせた。「時間がかかります」の静的判定(`SLOW_THRESHOLD_SEC = 5`)とは別物で、連動させていない。片方を変えるときは、もう片方を見直すかを判断すること。
- 計算中ブロック(`.engine-screen__running`)は、running と checking の両方で使う。読み上げ領域(`.engine-screen__status`)は計算中ブロックの外に常に置く。#190 などで計算画面に手を入れるときは、`checking` で結果を出さない前提と、読み上げ領域の位置を保つこと(8章)。
- `CompletionCheck` は他の画面でも使える部品だが、現時点の利用は計算画面だけである。
- 視覚的に隠すクラスは今回 `.engine-screen__status` として計算画面に閉じて作った。他でも要るようになったら、共通クラスへの切り出しを検討する。

## 13. 実挙動未確認の箇所

- チェックの描画の見た目(円の描き始め・速度、チェック線の形と太さのバランス)は、mockup と製造後の preview でしか確かめられない。設計担当は描画していない。
- 長さ 0 の dash で丸キャップの点が描かれるか(ブラウザごとの差)と、キーフレーム 0% の `opacity: 0` でそれが隠れるか。
- iOS Safari(WebKit)での `stroke-dashoffset` のアニメーションと `animationend` の発火。#159 で `stroke-dasharray` の補間は実機確認済みだが、`stroke-dashoffset` と、見た目を変えない `opacity: 1 → 1` のキーフレームで animationend が来ることは未確認。来なかった場合は 3.1 の予備タイマー(総時間の2倍)で結果が出る。
- 画面が裏に回っている間に計算が終わった場合、アニメーション・タイマーが止まり、戻ったときにチェックが出てから結果が出る挙動になる見込み(未確認)。
- スクリーンリーダー(VoiceOver・TalkBack)が「計算が終わりました」を読み上げるか。読み上げ領域は計算中ブロックの外に常に置き、done になっても文言を残すので、結果の表示で発話が途切れることはない見込みだが、実機では確かめていない。結果の大量の DOM 追加が、読み上げの順序に影響するかも未確認。
- 描画中に state を調整する書き方(5.3 の `announce`)が、`renderToStaticMarkup`(162-V1)と `rerender`(162-V3)の両方で期待どおりに働くか。
- 9.2-7 の入力例が実機でも5秒を超えるか(超えなければ CPU slowdown で代替)。
- happy-dom で `fireEvent.animationEnd` に `animationName` が載るか、`getComputedStyle` の spy が効くか。載らない場合の代替を 162-C2 に書いた。
- 初回JS・遅延チャンクの増分(11章。事前の実測なし)。
