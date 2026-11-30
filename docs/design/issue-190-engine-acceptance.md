# Issue #190 設計書: 計算画面の候補ごとの受け入れ(M種 N枚)と、向聴数・ルールの表示

- 状態: **第5版(設計承認済み。承認者: オーナー、2026-11-30)**
- 改訂記録: 第5版の追記2(2026-11-30)設計承認を記録。#162(PR #192)が製造前に `main` へマージされた(`d8ba36a`)ため、製造ブランチを `d8ba36a` から切った。§4 の rebase の工程はなくなり、「rebase 時・rebase 後」と書いた作業はすべて製造の中で行う(§4 冒頭の注記)。設計の中身は変えていない
- 改訂記録: 第5版の追記(2026-11-30)確認レビュー(AGY Neon)の軽微な指摘 P2-1・P3-1〜P3-3 を統括が反映(T1-5 の例示の手、表記の名残、checking のフィールド、A12 の対象ファイル)。設計の中身は変えていない
- 改訂記録: 第5版(2026-11-30)第4版の再レビュー(AGY Neon)の指摘 P0-1〜P3-4 を反映(T1-5 をコアの和了の結果から待ちを組む形に、#162 の `engine-view-announce.test.tsx` を変更対象・§4・A1 に追加、A1 の書き直し、§3.8 を `docs/mahjong-rules.md` §2b の現行と同文に、H4-2 の聴牌時の北の理由を §3.3 に、ピルの順の型・表をそろえて複合ルールの順序テストを追加、T1-7 の2分割、A8・A10・A12・B6・M3-1 の補足など)。P3-5 は統括の判断で対応不要。#162 の PR #192(`584dbe3`)の実際の変更点と、rebase 後のフィクスチャに `onCheckDone` と `rule` がそろうことを §4 に追記
- 改訂記録: 第4版(2026-11-30)オーナー回答を反映(H4 を確定: H4-1=A・H4-2=A'。§3.3 の確定値を埋め、H4-1=B だけの記述〔`hasYakuWin`・`tempaiRequiresYaku`・T1-5b・`evalCache` の分岐〕を削除。「多倍役満なし」の組み合わせを確定。§3.8 を確定の文案に書き直し〔P3-4 の表現を採用〕。A1 等で `docs/mahjong-rules.md` の §3.8 の節の追加だけを許す。§8 は解消)
- 改訂記録: 第3版(2026-11-30)オーナー回答を反映(H1=A で確定し §3.4.3 を削除、ツモ損は所定値と違うときだけ出す、「多倍役満なし」は役満まわり5項目のどれかが所定値と違うとき出す〔組み合わせの表記は §3.7.3 の設計案〕、喰い断は副露がなくても出す、ヘルプは変えない、ピルの並びの確定)。H4 は未確定のまま
- 改訂記録: 第2版(2026-11-30)独立レビュー(AGY Neon)の指摘 P0-1〜P3-5 を反映(コメントの「Issue 190」表記、`AppHeader.test.tsx` の追加、`nukiEnabled` の廃止、受け入れの計算を探索のループ内へ移して `evalCache` を使う形、M1・M3 の手と条件、B3 の対照実験、A9・A11 の検査式など)。P3-4(§3.8 の文案)は統括の指示により未変更
- 第1版(2026-11-30)初版
- 設計担当モデル: Claude Opus 5.5(`mj3calc-designer`)
- 基準: `main` `c5cab8b`(#167・#187 マージ済み)。製造の起点は `main` `d8ba36a`(#162 マージ済み。§4 冒頭の注記)
- 製造ブランチ(統括が設計承認後に切る): `feature/issue-190-engine-acceptance`
- 製造の着手条件: 設計承認。H4 は確定済み(§1.2・§3.3)。`docs/mahjong-rules.md` への §3.8 の追記は統括が設計書と同じブランチで行い、製造担当は触らない

## 1. 参照資料と確定事項

### 1.1 参照資料

| 資料 | 使ったところ |
| --- | --- |
| GitHub Issue #190 本文「確定済みのオーナー判断」(Q1-1〜Q2-3) | §1.2 の前提 |
| ヒアリング資料(統括保管)H1〜H8 | §1.2・§3 の全体 |
| 予備調査(首席保管)§6 | 1列目の寸法(§3.5)、ルール項目の分類(§3.7) |
| `docs/rules/02`・`06`・`07`・`09` 号 | 権限境界、色トークン・監修、ルールの確定事実の扱い、初回 JS の計測 |
| `docs/requirements.md` 45・48 行 | 「向聴数、有効牌の種類と枚数」「受け入れの種類と枚数(三麻の残り枚数)」の既存要件 |
| `docs/mahjong-rules.md` §2(北)・§2a(牌山) | 抜きドラの扱い。「受け入れ」「有効牌」の定義は設計時の main(`c5cab8b`)には**ない**(統括が §2b として追記済み。§3.8) |
| `docs/design/issue-138-engine.md`・`issue-139-ui.md`・`issue-167-per-remaining-ev.md`・`issue-187-engine-screen-wait.md` | エンジンの山(u0)の定義、候補表の構成、並列検収の書式 |
| `src/engine/compute.ts`・`types.ts`・`evaluate.ts`、`wasm/engine/src/lib.rs` | u0・赤の基準(`redBaselineOf`)・候補の列挙・`calc_shanten_sanma` |
| `src/ui/engine/EngineResult.tsx`・`EnginePremise.tsx`・`EngineView.tsx`・`engine.css`・`chart-series.ts` | 候補表・前提のカード・固定(sticky)の仕組み |
| `src/ui/result/slots.tsx`(`ShantenBody`・`TempaiBody`・`summarizeAcceptance`)、`result.css` | 13枚のカードの部品 |
| `src/ui/screen/SummaryCard.tsx`(`SummaryStatusRow`)、`main-screen.css` | 前提のカードの1行目 |
| `src/core/rule.ts`(`DEFAULT_RULE`)・`rule-items.ts`(選択肢名) | ルール表示の対応表(§3.7) |
| #162 のヒアリング票(首席保管 `issue-162-hearing.md`) | #162 と重なるファイルの見込み(§4) |

### 1.2 ヒアリング済みの確定事項(前提。再検討しない)

Issue 本文(2026-11-30):

- Q1-1: 山の数え方は計算画面に合わせる(捨てた牌は山に数えない)
- Q1-2: 受け入れはすべての候補に表示する(向聴戻しを含む)
- Q1-3: 「M種N枚」はチップの中に入れない。チップの横に、チップと同じくらいの大きさで書く
- Q1-4: 表記は F1 と同じ
- Q1-5: 受け入れでのソートは設けない
- Q1-6: 13枚入力は主画面の「向聴数・有効牌」のカードを3数値の下に引用する
- Q2-1: 向聴数は候補表の見出しの、ソートボタンの左の空きに置く。13枚入力は Q1-6 のカードで足りる
- Q2-2: ルールは前提のカードに表示する
- Q2-3: 常に出すのは北の扱い・ツモ損・赤ドラ。それ以外は段位戦ルールとの差分
- Rust のエンジンは変えない(Worker の TS 側で求める)

ヒアリング(2026-11-30 オーナー回答):

| 番号 | 確定内容 |
| --- | --- |
| H1 | A: Worker の値を `ShantenBody`・`TempaiBody` に渡す。H1=A で確定(案B〔コアの値〕は不採用。2026-11-30 オーナー回答) |
| H2 | A: 13枚のカードの牌の列で、赤五を主画面と同じく赤と非赤に分ける。種類数は赤を区別しない |
| H3 | A: 13枚の聴牌は `TempaiBody` を引用し、待ちの牌と枚数を出す。点数は出さない |
| H4 | 受け入れの定義は提案どおり確定(2026-11-30 オーナー回答)。H4-1=A(聴牌の候補は、役の有無を問わず和了形になる牌をすべて数える)。H4-2=A'(抜きドラ設定では向聴を下げる北を数えない。北を引くと抜くエンジンに合わせるため、という理由を定義に書く。他実装の出典では確定できないので、オーナーの仕様判断として確定)。`docs/mahjong-rules.md` への追記(§3.8)は統括が行う。H4-2 の読み方(向聴を下げる北だけを除き、聴牌の候補の北待ちは H4-1 に従って数える)は、オーナーが了承(2026-11-30、原文「H4は一旦それでよいものとします。今後、計算エンジンの扱いをどうするかは検討すべきです。」) |
| H5 | A: 向聴戻しの行だけ2段(上「向聴戻し」チップ、下「M種N枚」)。それ以外は牌の右に1段。表記は「8種 24枚」(半角スペース)。文字はチップと同じくらいの大きさで、チップの中には入れない |
| H6 | 14枚入力では、候補表の見出しの1列目の空きに、打牌後の最小向聴を「1向聴」「聴牌」と置く。読み上げの対象にする |
| H7-1 | C: 前提のカードの1行目に詰め、入らなければ折り返す。**固定状態ではツモ損と北の扱いだけを出す** |
| H7-2 | 共通役牌のときは「北 n」の代わりに「共通役牌」 |
| H7-3 | 表記の例「赤なし」「赤4」「北家分折半」「ロン打点折半」。赤2枚(所定値)は「赤2」。ツモ損あり(所定値)の表記は例にない |
| H7-4 | 差分の例「喰い断なし」「切り上げ満貫」「数え役満なし」「連風2符」「ローカル役あり」「多倍役満なし」。一発・オープン立直・本場・供託は出さない。常に出すのは北・ツモ損・赤。すべて所定値と同じときプリセット名は出さない |
| H8 | 13枚入力のカードは計算後だけ表示する(3数値の下に全幅)。牌のタップと「計算」ボタンは出さない |

追加のオーナー回答(2026-11-30。第2版 §8 の3〜7 への回答):

| 番号 | 確定内容 |
| --- | --- |
| 旧Q3(ツモ損) | ツモ損が所定値(`'loss'`。ツモ損あり)のときはピルを出さない。北家分折半・ロン打点折半のときだけ出す(固定中も出す)。Q2-3・H7-4 の「常に出す」のうち、ツモ損はこの回答で「所定値と違うとき」に改める |
| 旧Q4(多倍役満) | 「多倍役満なし」は、役満まわりの5項目(役満の複合・国士無双十三面待ち・四暗刻単騎・大四喜・純正九蓮宝燈)のうち一つでも `DEFAULT_RULE` と違えば出す。表記はオーナーの例「多倍役満なし」に合わせる(組み合わせごとの表記は §3.7.3 の表。第4版で確定) |
| 第3版 §8 Q1(多倍役満の組み合わせ) | 役満の複合とダブル役満の4種の計5項目のうち一つでも「なし」(所定値と違う)があれば「多倍役満なし」と出す。Y1〜Y4 のすべてで「多倍役満なし」(§3.7.3) |
| 旧Q5(喰い断) | 「喰い断なし」は副露がなくても出す |
| 旧Q6(ヘルプ) | ヘルプに受け入れの数え方の説明は足さない |
| 旧Q7(並び) | ピルの並びは「赤 → ツモ損 → 差分の項目 → 共通役牌 / 北 n(右端)」 |

### 1.3 実測(設計担当が実行)

環境: macOS、Node(worktree の `node_modules`)、`main` `c5cab8b`。`npm run build:wasm` → `npm run build` を実行した(生成物の `wasm/*/pkg/`・`dist/` は `.gitignore` の対象で、作業ツリーの差分にならない)。実行前の `uptime` の1分平均は 1.97。

| # | 測ったもの | 結果 |
| --- | --- | --- |
| D1 | 初回 JS(09号の計測方法) | `dist/index.html` の `<script type="module" src>` は `assets/index-DumC7EYb.js` の1本、`modulepreload` はなし。`gzip -9 -c … \| wc -c` を2回 → **131,369 B**(2回とも同値) |
| D2 | 計算画面の遅延チャンク | `assets/EngineScreen-CwvJRETg.js` **11,766 B**(gzip -9) |
| D3 | Worker が読む計算の遅延チャンク | `invalid-remaining-draws` を含む `assets/compute-B9h-mLv-.js` **16,407 B**(gzip -9)。`worker-*.js` は 256 B |

未測定(実挙動未確認): 受け入れの計算の所要時間、360・375・430px での寸法(テキスト幅の実測は Browser pane がローカルファイルを静止画でしか開けず、実行できなかった)。これらは検収で測る(§5 M1・M3)。

### 1.4 主要な設計判断と根拠

| 判断 | 根拠 |
| --- | --- |
| 受け入れは `src/engine/acceptance.ts`(新規)で、候補ごとに `calc_shanten_sanma` を引いて求める | Rust を変えない(確定)。候補は最大14、牌は27種なので呼び出しは最大 14×27 = 378 回。`compute.ts` は既に同じ関数で候補の向聴を求めている |
| 山の枚数は `compute.ts` の `u0` をそのまま使う | Q1-1。`u0` は打牌前の手牌(14枚)・副露・ドラ表示牌・抜き北を引き、裏ドラ表示牌を引かない。捨てた牌は手牌側に数えられているので、山に戻らない |
| Worker は牌ごとの枚数 `TileAvailability[]` だけを返し、種類数・枚数は UI で `summarizeAcceptance` が数える | H2(種類数は赤を区別しない)と F1 の数え方を1か所(`summarizeAcceptance`)にそろえる。`ShantenBody`・`TempaiBody` がそのまま受け取れる型 |
| H4-2 の北の除外は `AcceptancePolicy.excludeNukiNorth` の1つの真偽値にする(確定値 `true`)。H4-1 は役の判定をしない(方針の項目を持たない) | H4-1=A・H4-2=A'(2026-11-30)。除外を引数で切り替えられるので、T1-4 で両方の挙動を検証できる |
| `EngineView.tsx` は変えない。ルールは `EnginePremiseProps` に `rule` を足して渡し、`nukiEnabled` はやめて `EnginePremise` の中で `isNukiEnabled(rule)` から求める | `EngineView` は `premise` をそのまま展開して `EnginePremise` に渡している。#162 と重なるファイルを減らす(§4)。`nukiEnabled` と `rule.north` を両方持つと食い違った状態を型で防げない(レビュー P2-3) |
| コード(`src/` 配下)のコメントでは Issue を「Issue 190」と書き、`#190` と書かない | 既存テスト U-12(`engine-view.test.tsx` 274〜286 行)が `src/ui/engine/` 配下と `EngineScreen.tsx` の全文に `/#[0-9a-fA-F]{3,8}\b/` が現れないことを検査しており、`#190` はこれに当たる(レビュー P0-1) |
| `SummaryStatusRow` に省略可能な `extra` を足し、1行目の北のピルの前にルールのピルを入れる | H7-1 C(1行目に詰める)。主画面は `extra` を渡さないので変わらない |
| 13枚のカードの CSS は `result.css` を `EngineResult.tsx` から明示的に import する | `slots.tsx` は `result.css` を import していない(`ResultBody.tsx` 等が import)。本番ビルドの CSS 欠落(G-11)を避ける。初回の CSS には既に含まれるため、重複は Vite がまとめる(実挙動未確認。§5 M3 で確認) |

## 2. 外部事実の確認記録

| # | 事実 | 実行したコマンドと結果 | 状態 |
| --- | --- | --- | --- |
| E1 | `wasm-pack`・`cargo` がある | `which wasm-pack cargo` → 両方あり。`npm run build:wasm` が成功(rc=0) | 確認済み |
| E2 | `npm run build` が `main` `c5cab8b` で通る | rc=0。ログ末尾に `dist/sw.js` | 確認済み |
| E3 | `pkg/`・`dist/` は git の対象外 | `.gitignore` に `dist/`、`wasm/engine/.gitignore` に `pkg/`。ビルド後の `git status --porcelain` は空 | 確認済み |
| E4 | `calc_shanten_sanma` は `Mode::all()`(一般形・七対子・国士)で、和了形なら負の値を返す | `wasm/engine/src/lib.rs` 131〜139 行を読んだ。`compute.ts` の「14枚入力で既に和了形なら対象外(`s0 < 0`)」の判定がこれを使っている | コードで確認(実行はしていない) |
| E5 | 赤五の残り枚数の材料 | `compute.ts` の `redBaselineOf` の `availableRed`(ルールの赤の枚数 − 見えている赤。見えている牌は裏ドラ表示牌を除く) | コードで確認 |
| E6 | 主画面の赤五の並び | `src/core/tile/index.ts` の `compareTiles`: 同じ五は非赤が先、赤が後 | コードで確認 |
| E7 | #162 の設計書 | 統括が 2026-11-30 に、#162 の worktree `.claude/worktrees/issue-162-check-anim-04b80d` の `docs/design/issue-162-check-anim.md` を読んだ。冒頭に「状態: 設計承認済み(承認者: オーナー、2026-11-30)」。7.1 の変更ファイルに新規 `src/ui/engine/engine-view-announce.test.tsx`(162-V3)がある | §4 に反映。**#162 は設計承認済み(2026-11-30)** |
| E8 | 文字幅(「27種 108枚」等) | Browser pane で一時 HTML を開いたが、ローカルファイルは静止画表示でスクリプトを実行できなかった | **未確認**(見積もりは §3.5) |

## 3. 変更対象と仕様

### 3.1 変更ファイル

| ファイル | 種別 | 内容 |
| --- | --- | --- |
| `src/engine/types.ts` | 修正 | `CandidateStat.acceptance` を追加 |
| `src/engine/acceptance.ts` | 新規 | 受け入れの計算(§3.3) |
| `src/engine/acceptance.test.ts` | 新規 | §3.10 |
| `src/engine/compute.ts` | 修正 | 候補ごとに `acceptanceOf` を呼ぶ。`EngineComputeMeta.acceptanceMs` |
| `src/ui/engine/EngineResult.tsx` | 修正 | 候補行の「M種 N枚」(§3.5)、見出しの向聴(§3.6)、13枚のカード(§3.4)。`import '../result/result.css'` |
| `src/ui/engine/EnginePremise.tsx` | 修正 | `rule` を受け取り、ルールのピルを出す。`nukiEnabled` をやめ、`isNukiEnabled(rule)` から求める(§3.7) |
| `src/ui/engine/premise-rules.ts` | 新規 | ルール → ピルの表記の純関数(§3.7) |
| `src/ui/engine/premise-rules.test.ts` | 新規 | §3.10 |
| `src/ui/screen/SummaryCard.tsx` | 修正 | `SummaryStatusRow` に省略可能な `extra?: React.ReactNode` |
| `src/ui/screen/EngineScreen.tsx` | 修正 | `premise` の `nukiEnabled: isNukiEnabled(app.rule)` の行を `rule: app.rule` に替える。`isNukiEnabled` がこのファイルで使われなくなったら、17 行目の `import { isNukiEnabled, useAppDispatch, useAppState } from '../state'` から外す |
| `src/ui/engine/engine.css` | 修正 | §3.4〜§3.7 のスタイル(**末尾に1つのブロックとして追記する**。§4) |
| `CandidateStat` を直書きしているテスト(`engine-view.test.tsx`・`chart-series.test.ts`・`engine-run.test.ts`・`EngineScreen.test.tsx`) | 修正 | 型の必須項目 `acceptance` の追加に伴うフィクスチャの更新と、§3.10 のテスト。`engine.test.ts` には `CandidateStat` の直書きがないので変えない |
| `src/ui/engine/engine-view-announce.test.tsx`(#162 が新設。#190 の製造時点の main にはない) | rebase 時に修正 | #162 のマージ後に rebase するときだけ直す: `premise` の `nukiEnabled` を `rule` に替える(§3.7.1 と同じ扱い)。`CandidateStat` を直書きした `sampleCand`(34 行付近)に `acceptance` を足す。期待値は変えない(§4) |
| `EnginePremiseProps` の `premise` を直書きしているテスト(`engine-view.test.tsx` 42・353・369 行付近、`src/ui/screen/AppHeader.test.tsx` 313 行付近の `<EngineView>` の `premise`) | 修正 | `nukiEnabled` を消して `rule` を足す(§3.7.1 の扱い) |

変えないもの: `wasm/`・`src/ui/engine/EngineView.tsx`・`src/ui/result/slots.tsx`・`src/core/`・`src/engine/engine.test.ts`・ヘルプ(変えない。§3.9)・`docs/mahjong-rules.md`(統括が §3.8 の節を設計書と同じブランチで追記する。製造担当は触らない)。

**コメントの表記(必須)**: `src/` 配下のコード・CSS のコメントと文字列には `#190` と書かず、「Issue 190」と書く(既存テスト U-12 の `/#[0-9a-fA-F]{3,8}\b/` に当たるため。対象は少なくとも `src/ui/engine/` 配下と `src/ui/screen/EngineScreen.tsx`。ほかのファイルも同じにそろえる)。テストの名前の頭の `190-` はこの規則に当たらない。

### 3.2 型

```ts
// src/engine/types.ts
import type { Tile, TileAvailability } from '../core/tile';

export interface CandidateStat {
  // …既存…
  /**
   * 受け入れ(Issue 190)。山に残る枚数が1枚以上の牌だけ。牌の添字の昇順で、五は非赤 → 赤の順
   * (赤と非赤は別の要素)。種類数・合計は UI で summarizeAcceptance が数える
   */
  acceptance: TileAvailability[];
}
```

`EngineComputeMeta` に `acceptanceMs: number`(全候補の受け入れの計算にかかった ms の合計。`performance.now()` の差)を足す。`elapsedMs` には従来どおり受け入れの計算も含まれる。

### 3.3 受け入れの計算(`src/engine/acceptance.ts`)

```ts
export interface AcceptancePolicy {
  /**
   * H4-2: 抜きドラ設定で、向聴を下げる北を数えない(エンジンは北を引くと抜くため)。
   * 聴牌の候補の北待ちは数える(H4-1: 役の有無を問わず和了形になる牌はすべて数える)
   */
  excludeNukiNorth: boolean;
}

/** H4 の確定値(2026-11-30 オーナー回答。§3.3 の表) */
export const ACCEPTANCE_POLICY: Readonly<AcceptancePolicy> = Object.freeze({
  excludeNukiNorth: true
});

export interface AcceptanceArgs {
  /** 打牌後の13枚(13枚入力はその手)の枚数配列 */
  counts: TileCounts;
  /** counts の向聴(0〜3) */
  shanten: number;
  /** compute.ts の u0 */
  u0: ArrayLike<number>;
  /** redBaselineOf(...).availableRed */
  availableRed: { p: number; s: number };
  nukiMode: boolean;
  policy: AcceptancePolicy;
  /** calc_shanten_sanma(Uint8Array.from(c), meldsM) を包んだもの */
  shantenOf: (counts: TileCounts) => number;
}

export function acceptanceOf(args: AcceptanceArgs): TileAvailability[];
```

手順:

1. 三麻の牌の添字 `i`(`isSanmaIndex`)を昇順に見る。`u0[i] === 0` なら飛ばす(このとき手の中の枚数は4未満であることも保証される)
2. `counts` に `i` を1枚足した配列の向聴 `s'` を `shantenOf` で求め、`s' < shanten` でなければ飛ばす(聴牌の候補では `s'` が負=和了形。役の有無は見ない。H4-1=A)
3. 方針による除外: `shanten > 0` かつ `nukiMode` かつ `policy.excludeNukiNorth` かつ `i` が北の添字 → 飛ばす(H4-2=A'。聴牌の候補〔`shanten === 0`〕の北待ちは除外しない)
4. 枚数 `u = u0[i]`。五p(添字13)・五s(添字22)は `red = min(u, availableRed[suit])`、`nonRed = u − red` とし、`nonRed > 0` なら非赤、`red > 0` なら赤の要素を、この順に出す。ほかは `countsIndexToTile(i)` と `u`

`compute.ts` からの呼び方: 探索のグループのループ(`for (const [sRef, group] of searchGroups)`)の中で、`solve` の後、`group` の各候補の `statsByCandIdx[cand.index]` を作るところで `acceptanceOf` を呼び、`acceptance` に入れる。`availableRed` は既にある `redBase.availableRed`、`nukiMode` は既にある `nukiMode`。`shantenOf` は `c => calc_shanten_sanma(Uint8Array.from(c), meldsM)`。呼び出しの前後を `performance.now()` で測って `meta.acceptanceMs` に足す。並べ替え(14枚の期待値順)は従来どおりループの後。

**H4 の確定値(2026-11-30 オーナー回答)**

| 論点 | 確定した案 | 実装 | 根拠 |
| --- | --- | --- | --- |
| H4-1 聴牌の候補 | A: 役の有無を問わず、和了形になる牌をすべて数える(F1 の待ちと同じ) | 手順2の `s' < shanten` だけで決まる。役の判定はしない(方針の項目も持たない) | オーナーの確定(2026-11-30)。取り込み元の livewing/mahjong-calc(本リポジトリの F1。`src/core/tile/shanten.ts` の `waitingTiles`)の待ちと同じく形だけで数える。参考(首席保管の受け入れの数え方の調査。設計担当は直接確かめていない): 他の先行実装も形だけで数えるとされる |
| H4-2 抜きドラの北 | A': 抜きドラ設定では、向聴を下げる北を受け入れに数えない。聴牌の候補の北待ちは H4-1 に従って数える | `excludeNukiNorth: true`。手順3の1行だけが効く(`shanten > 0` のときだけ北を除く) | **オーナーの仕様判断(2026-11-30。読み方もオーナーが了承)**。理由: 計算画面の受け入れは和了率・聴牌率と並ぶ数字なので、エンジンの扱いに合わせる。エンジンは、聴牌していないときに北を引くと常に抜いて補充する(`wasm/engine/src/dp.rs` 223〜229 行、`search.rs` の非聴牌の遷移から北を除く分岐)ので、北では向聴が下がらない。聴牌しているときは、役のある和了になる北は抜かずに和了し(`dp.rs` 169〜178 行の `v > 0.0`)、役のない北待ちのときだけ抜いて補充する(179〜186 行)。そのため聴牌の候補の北待ちは数える(役のない北待ちも H4-1 に従って数える)。参考(首席保管の受け入れの数え方の調査。設計担当は直接確かめていない): 先行する他の実装は北を形どおり数えるとされ、他実装の出典では確定できない |

- 13枚の聴牌のカード(`TempaiBody`)の待ちも `acceptance` を出すので、役のない待ちも出る(H4-1=A)
- `acceptance.test.ts` では、H4-2 の除外を `excludeNukiNorth` の引数で明示して `true`・`false` の両方を検証する(§3.10 T1-4)。確定値 `ACCEPTANCE_POLICY` を確かめるのは T1-6

### 3.4 13枚入力のカード(H1=A・H2・H3・H8)

#### 3.4.1 置き場所と部品

`EngineResult` の13枚入力の分岐で、`<EngineSummary …/>` の直後に置く。計算後(`run.status === 'done'`)だけ描かれる(`EngineResult` 自体が done のときだけ描かれる)。

```tsx
<div className="engine-acceptance">
  {current.shanten === 0 ? (
    <TempaiBody tileAvailabilities={current.acceptance} />
  ) : (
    <ShantenBody shanten={current.shanten} tileAvailabilities={current.acceptance} />
  )}
</div>
```

- `onTsumo`・`onOpenEngine` は渡さない(H8。牌のタップと「計算」ボタンを出さない)
- 見出し(`ShantenBody` の `N向聴`+`M種 N枚`、`TempaiBody` の `聴牌`)は部品のまま。`TempaiBody` で山に残る待ちがないときは部品のとおり「和了牌なし」
- `ShantenBody`・`TempaiBody` は `src/ui/result/slots.tsx` から import する(export 済み。`slots.tsx` は初回 JS に既にある)

#### 3.4.2 スタイル

```css
.engine-acceptance {
  padding: 0.75rem;
  background-color: var(--md-sys-color-surface-container);
  border-radius: var(--md-sys-shape-corner-medium);
}
```

`.engine-summary__item` と同じ背景・角丸・余白にそろえる。`.engine-result` の中で `.engine-summary` の下に全幅で並ぶ(`.engine-result` の既存の gap に従う)。牌の大きさは `result.css` の `.result-body { --tile-width: 1.5rem }`(主画面と同じ 24×32px)。


### 3.5 14枚の候補行(H5)

`.engine-candidates__tile` の中を次の構成にする(縦線・牌は従来どおり)。

```tsx
<span className="engine-candidates__tile">
  <span className="engine-candidates__mark" … />
  {discard ? <Tile tile={discard} /> : null}
  <span className="engine-candidates__info" data-back={back ? 'true' : 'false'}>
    {back ? <span className="engine-candidates__chip">向聴戻し</span> : null}
    <span className="engine-candidates__acceptance tabular-nums">
      {kinds}種 {total}枚
    </span>
  </span>
</span>
```

- `back` は従来の `isShantenBack(candidate, candidates)`。`kinds`・`total` は `summarizeAcceptance(candidate.acceptance)`
- 表記は `${kinds}種 ${total}枚`(半角スペース1つ。`ShantenBody` と同じ)。0件なら「0種 0枚」

```css
/* 1列目(6.5rem)の中に収める。文字があふれたときに __info の scrollWidth > clientWidth で検知できるようにする */
.engine-candidates__tile {
  min-width: 0;
}

.engine-candidates__info {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
  min-width: 0;
}

.engine-candidates__acceptance {
  font-family: var(--md-sys-typescale-label-small-font);
  font-size: var(--md-sys-typescale-label-small-size);
  line-height: var(--md-sys-typescale-label-small-line-height);
  white-space: nowrap;
  color: inherit;
}
```

- `.engine-candidates__tile { min-width: 0; }` は既存の規則を書き換えず、末尾のブロックに同じセレクタの規則として足す(§4)。グリッドの項目の既定の `min-width: auto` のままだと、文字が 104px を超えたとき1列目そのものが広がり、`__info` の `scrollWidth === clientWidth` になってあふれを見逃す(レビュー P2-2)
- 文字の大きさはチップと同じ `label-small`(11px・行高 16px)。色は行の色を継ぐ(上位5行の染めの `--tint-fg` を含む)
- 寸法の見積もり(実挙動未確認): 1列目 104px − 縦線 4px − 牌 28px − gap 4px×2 = **64px** が `__info` の幅。「27種 108枚」は漢字 11px×2 + 数字 6.6px×5 + 空白 約 3px ≈ 58px で入る見込み。2段の高さは 16 + 2 + 16 = 34px で、行の中身の高さ 40px(`min-height: 3rem` − 上下の余白 8px)に収まり、行の高さは変わらない見込み
- 入らなかったときの扱いは検収で判断せず、統括に報告する(§5 M3-2。設計を改訂して決める)

### 3.6 14枚の見出しの向聴(H6)

`EngineCandidates` の見出しの1列目 `<span aria-hidden="true" />` を次に替える。

```tsx
<span className="engine-candidates__shanten">{shantenLabel(minShanten)}</span>
```

- `minShanten = Math.min(...candidates.map(c => c.shanten))`。`shantenLabel(0) = '聴牌'`、`n ≥ 1` は `${n}向聴`。関数は `EngineResult.tsx` 内に置いてよい
- `aria-hidden` を付けない(読み上げの対象)
- スタイル: `.engine-candidates__sort` と同じ `label-medium` の4項目(font・size・line-height・weight)、`color: var(--md-sys-color-on-surface-variant)`、`padding-inline-start: 0.5rem`(縦線 4px + gap 4px。牌の左端にそろえる)

### 3.7 ルールの表示(H7)

#### 3.7.1 配置

- `EnginePremiseProps` に `rule: Rule` を足し、**`nukiEnabled` をやめる**。`EnginePremise` の中で `isNukiEnabled(rule)`(`src/ui/state/app-state.ts`。初回 JS に既にある)から求め、`SummaryStatusRow` の `nuki` に渡す(`isNukiEnabled(rule) ? nuki : undefined`。従来と同じ)。`EngineScreen` は `nukiEnabled: isNukiEnabled(app.rule)` の行を `rule: app.rule` に替える
- テストのフィクスチャの扱い(期待値は変えない):
  - `engine-view.test.tsx` 42 行付近(`view()` の既定値)と 353 行付近: `nukiEnabled: true` を `rule: DEFAULT_RULE` に替える(`DEFAULT_RULE.north` は `'nukidora'` なので同じ意味)
  - `engine-view.test.tsx` 369 行付近(「共通役牌モード(nukiEnabled=false)では北の表示自体を出さない」): `nukiEnabled: false` を `rule: { ...DEFAULT_RULE, north: 'yakuhai' }` に替える。期待値(`抜き北` と `北 ` を含まない)はそのまま成り立つ(「共通役牌」のピルは `北 ` を含まない)。テスト名の「(nukiEnabled=false)」は「(rule.north='yakuhai')」に直してよい
  - `src/ui/screen/AppHeader.test.tsx` 313 行付近の `<EngineView … premise={{ … nukiEnabled: true }}>`: `nukiEnabled: true` を `rule: DEFAULT_RULE` に替える
- `SummaryStatusRow` に `extra?: React.ReactNode` を足し、`.summary-card__counters` の中で、積み棒・供託(`showCounters`)の後、北のピルの前に描く
- `EnginePremise` は `premiseRuleLabels(rule)` の各要素を `extra` に次の形で並べる

```tsx
<span
  className="summary-card__pill engine-premise__rule"
  data-keep-stuck={item.keepWhenStuck ? 'true' : 'false'}
>
  <span className="summary-card__count">{item.label}</span>
</span>
```

- 並び(確定。2026-11-30): 赤ドラ → ツモ損(所定値と違うときだけ)→ 差分の項目(§3.7.2 の表の順)→ 共通役牌(共通役牌の設定のときだけ)→ 北 n(抜きドラの設定のとき。従来のピル)。北は従来どおり右端
- 固定中に残るのは、ツモ損のピル(出ているとき)と、共通役牌のピルまたは「北 n」だけ。所定値のルールではツモ損のピルが出ないので、固定中は「北 n」だけになる
- 折り返し(H7-1 C)と固定時の非表示:

```css
.engine-premise .summary-card__status {
  align-items: flex-start;
}
.engine-premise .summary-card__winds {
  flex: none;
}
.engine-premise .summary-card__counters {
  flex: 1 1 0;
  min-width: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  row-gap: 0.25rem;
}
.engine-premise__rule {
  white-space: nowrap;
}
.engine-card[data-stuck="true"] .engine-premise__rule[data-keep-stuck="false"] {
  display: none;
}
```

- ピルの色は既存の `.engine-premise .summary-card__pill`(通常・固定中の2通り)に従う。新しい色は足さない

#### 3.7.2 表記の対応表(`src/ui/engine/premise-rules.ts`)

```ts
export interface PremiseRuleLabel {
  // 並び(出力順)と同じ順に書く: 赤 → ツモ損 → 差分の各項目 → 北の扱い(共通役牌)
  key: 'red' | 'tsumoLoss' | 'kuitan' | 'roundedMangan' | 'accumlatedYakuman'
     | 'doubleWindFu' | 'localYaku' | 'yakumanVariants' | 'north';
  label: string;
  /** 固定状態でも出すか(H7-1: ツモ損と共通役牌だけ true) */
  keepWhenStuck: boolean;
}
export function premiseRuleLabels(rule: Rule): PremiseRuleLabel[];
```

| 項目(`rule-items.ts` の名。**この表の行の順が出力の順**) | 出す条件 | 選択肢 → 表記 | 固定中 | 根拠 |
| --- | --- | --- | --- | --- |
| 赤ドラ `red` | 常に | `0`(赤なし)→「赤なし」、`1`(2枚)→「赤2」、`2`(4枚)→「赤4」 | 隠す | H7-3 の例 |
| ツモ損 `tsumoLoss` | 所定値(`'loss'`)と違うとき | `'north-split'`→「北家分折半」、`'ron-split'`→「ロン打点折半」。`'loss'`(ツモ損あり)は出さない | 出す | H7-3 の例。所定値のとき出さないのは 2026-11-30 オーナー回答 |
| 喰い断 `kuitan` | `false`(所定値 `true` と違う)のとき | 「喰い断なし」 | 隠す | H7-4 の例。副露の有無によらず出す(確定。2026-11-30) |
| 切り上げ満貫 `roundedMangan` | `true`(所定値 `false` と違う)のとき | 「切り上げ満貫」 | 隠す | H7-4 の例 |
| 数え役満 `accumlatedYakuman` | `false` のとき | 「数え役満なし」 | 隠す | H7-4 の例 |
| 連風牌の雀頭 `doubleWindFu` | `2` のとき | 「連風2符」 | 隠す | H7-4 の例 |
| ローカル役 `localYaku` | `true` のとき | 「ローカル役あり」 | 隠す | H7-4 の例 |
| 役満まわりの5項目(役満の複合 `multipleYakuman`・国士無双十三面待ち `kokushi13DoubleYakuman`・四暗刻単騎 `suankoTankiDoubleYakuman`・大四喜 `daisushiDoubleYakuman`・純正九蓮宝燈 `pureChurenDoubleYakuman`) | 5項目のどれか一つでも `DEFAULT_RULE` と違うとき(確定。2026-11-30) | 1つのピルにまとめる。表記は §3.7.3(すべての組み合わせで「多倍役満なし」。確定) | 隠す | H7-4 の例。条件は 2026-11-30 オーナー回答 |
| 北の扱い `north` | `'yakuhai'` のとき | 「共通役牌」。`'nukidora'` は表の要素を出さず、従来の「北 n」のピル | 出す | H7-2 |
| 一発・オープン立直・本場・供託 | 出さない | — | — | H7-4(エンジンの計算に使わない) |

- 差分の基準は `DEFAULT_RULE`(段位戦ルール。H7-4)。比較は `rule[key] !== DEFAULT_RULE[key]` で書き、所定値をコードに再度直書きしない
- すべて所定値のときは「赤2」と「北 n」だけになり、プリセット名は出さない(H7-4)
- UI 文言(監修の対象): 「赤なし」「赤2」「赤4」「北家分折半」「ロン打点折半」「共通役牌」「喰い断なし」「切り上げ満貫」「数え役満なし」「連風2符」「ローカル役あり」「多倍役満なし」「聴牌」「N向聴」「M種 N枚」

#### 3.7.3 「多倍役満なし」の組み合わせごとの表記(確定。2026-11-30)

5項目はいずれも所定値が `true`(`DEFAULT_RULE`: 役満の複合を認める、ダブル役満の4項目はダブル役満とする。`docs/mahjong-rules.md` §3.3 満貫以上の表の「役満の複合」「ダブル役満」の行)。`premise-rules.ts` は5項目をまとめて1つの要素(`key: 'yakumanVariants'`)として扱い、5項目のどれかが `DEFAULT_RULE` と違えば出す(確定)。出す表記は、組み合わせによらず1つの定数「多倍役満なし」にする(オーナー回答: 5項目のうち一つでも「なし」があれば表示する)。

| # | 組み合わせ | 表記 | 補足 |
| --- | --- | --- | --- |
| Y0 | 5項目すべて所定値(`true`) | 出さない | —(確定) |
| Y1 | 5項目すべて `false`(複合を認めず、ダブル役満の4項目もすべて役満) | 「多倍役満なし」 | 合う(2倍以上の役満が出ない) |
| Y2 | 役満の複合だけ `false`、ダブル役満の4項目は `true` | 「多倍役満なし」 | 国士無双十三面待ち等は2倍役満のままだが、表記は「多倍役満なし」で確定 |
| Y3 | 役満の複合は `true`、ダブル役満の4項目がすべて `false` | 「多倍役満なし」 | 役満の複合で2倍以上になりうるが、表記は「多倍役満なし」で確定 |
| Y4 | ダブル役満の4項目のうち1〜3項目だけ `false`(役満の複合はどちらでも) | 「多倍役満なし」 | 残りの項目や複合で2倍以上になりうるが、表記は「多倍役満なし」で確定 |

- 型: この要素の `PremiseRuleLabel['key']` は `'yakumanVariants'`(5項目をまとめた要素であることを名前で示す)
- 比較は5項目それぞれ `rule[k] !== DEFAULT_RULE[k]` の論理和で書く

### 3.8 `docs/mahjong-rules.md` への追記の文案(確定。統括が設計書と同じブランチで追記する。製造担当は書かない)

§2a(牌山)の後に、次の節を足す。統括が `docs/mahjong-rules.md` に追記済みの §2b(44〜49 行)と一字一句同じにしてある(どちらかを直すときは両方を直す)。

```markdown
## 2b. 受け入れ(確率・期待値の計算画面)

- 【確定】確率・期待値の計算画面の「受け入れ」は、打牌後の13枚(13枚入力はその手)に、山に残る牌を1枚加えたとき、向聴数(一般形・七対子・国士無双の最小)が下がる牌とする(Issue #190。オーナー確定 2026-11-30)
- 【確定】種類数は赤五と通常の五を区別しない。枚数は、各牌4枚(うち五筒・五索の赤はルールの赤の枚数、非赤はその残り)から、打牌前の手牌・副露・ドラ表示牌・抜き北を引いた数とする。捨てた牌は山に数えない。裏ドラ表示牌は引かない(Issue #190。主画面の有効牌とは数え方が違うことがある。最小向聴の打牌では捨てた牌の扱いで枚数は変わらず、差が出るのは向聴戻しの候補)
- 【確定】聴牌の候補(打牌後0向聴)の受け入れは、役の有無を問わず、和了形になる牌すべてとする(Issue #190。オーナー確定 2026-11-30。取り込み元の livewing/mahjong-calc の待ちと同じく、形だけで数える)
- 【確定】抜きドラの設定では、向聴を下げる北を受け入れに数えない。計算画面のエンジンは、聴牌していないときに北を引くと抜いて補充するため(Issue #138)、北では向聴が下がらないことに合わせる。聴牌の候補の北待ちは、前項に従って数える。エンジンも聴牌では、役のある和了になる北を抜かずに和了する(Issue #138)。主画面の有効牌は、北を形どおり数える(Issue #190。オーナーの仕様判断 2026-11-30。読み方はオーナーが了承 2026-11-30)
```

- 根拠は、オーナーの確定と仕様判断、取り込み元の livewing/mahjong-calc、#138 のエンジン仕様だけにした(レビュー P1-1)。ほかの実装についての調査(首席保管)は、§3.3 に「参考」として残した

### 3.9 ヘルプ

変えない(確定。2026-11-30 オーナー回答。受け入れの数え方の説明は足さない)。

### 3.10 テスト

テストの名前の頭に `190-` を付ける。

| ID | ファイル | 内容 |
| --- | --- | --- |
| T1-1 | `acceptance.test.ts` | **コアとの一致(独立の実装を出典にする。07号)**: 13枚入力の手(1〜3向聴を各1以上、七対子の向聴が最小になる手を1つ、五p・五s を含み赤の設定が 2枚 の手を1つ。副露なし・抜き北なし・裏ドラなし・北を含まない手)を、**ルールを `{ ...DEFAULT_RULE, north: 'yakuhai' }`(赤の手だけ `red` も明示)にして**(抜きドラの設定では H4-2=A' のとき北の扱いがコアと分かれ、北を持たない手でも七対子・国士の有効牌に北が入りうるため。抜きドラの北は T1-4 で検証する)、`computeEngine` の `candidates[0].acceptance` が、主画面のコアの結果(`src/core/result.ts` の `generateResult` の向聴の結果の `tileAvailabilities` から `count > 0` だけを取ったもの)と、牌と枚数・並びまで一致する。コメントに「出典: コアの有効牌(livewing 由来の独立実装)」と書く |
| T1-2 | 同上 | **捨てた牌は山に数えない**: 14枚入力の各候補 `d` の `acceptance` が、「`d` を除いた13枚を手、ドラ表示牌に `d` を足した」13枚入力の `acceptance` と一致する(ドラ表示牌は山から引かれるが受け入れの判定には効かないため、同じ山になる)。少なくとも2つの14枚の手(`BENCH_HANDS_14` の C-03・C-09)で。受け入れは `remainingDraws` に依存しないので、所要を抑えるため `remainingDraws: 1`・`diffSlack: 0` でよい |
| T1-3 | 同上 | **三麻の不変条件(07号)**: T1-1・T1-2 のすべての結果に、萬子の 2〜8 が現れない。どの要素も `count ≥ 1` |
| T1-4 | 同上 | **H4-2(北の除外)の引数の両方**: 抜きドラの設定で北1枚を含む1向聴以上の13枚の手について、`acceptanceOf` を `excludeNukiNorth: true` で呼ぶと北が含まれず、`false` で呼ぶと北が含まれる |
| T1-5 | 同上 | **聴牌の候補は役の有無を問わず和了形の牌すべて(H4-1=A)**。主画面のコアは、13枚の聴牌では役の有無によらず `generateResult` が `{ type: 'hora-shanten', info: { type: 'hora', hora } }` を返す(`type: 'tempai'` は入力途中のときだけで、`computeEngine` の対象外)。そこでコアの和了の結果から待ちを組んで照らす: (1) 副露ありで役のない聴牌の13枚(例: ポン 1m、手 `123p789p22s78s`、待ち 6s・9s。五を含まない手にして赤の分け方を避ける)を、`riichi: 'none'` の状況・`{ ...DEFAULT_RULE, north: 'yakuhai' }` で `generateResult` に通し、`info.type === 'hora'` で全要素が役なし(`isNoYaku`)であることを確かめる。`info.hora` の和了牌を重複なく集め、各牌の山の残りを `tileAvailableCount`(見えている牌は手牌・副露・ドラ表示牌)で求めた `TileAvailability[]`(`count > 0` だけ、`compareTiles` の順)を期待値とし、同じ手・同じルールの `computeEngine`(`remainingDraws: 1`)の `candidates[0].acceptance` と牌・枚数・並びまで一致する。牌姿と、役がないことの根拠(`docs/mahjong-rules.md` §4 の該当行)をコメントに書く (2) 北の単騎待ち: 抜きドラの設定(`DEFAULT_RULE`)で、ポン 1m、手 `123p456p789s4z`(北の単騎。北以外では和了形にならない)の13枚を `computeEngine` に通し、`acceptance` が北1種だけ(枚数は 4 − 手の北1枚 = 3)になる(聴牌の候補の北待ちは除外しない)。この手が実際に `computeEngine` で `type: 'ok'` になることを先に確かめ、ならなければ同じ条件を満たす別の手に替えて、その旨をコメントに書く |
| T1-6 | 同上 | `ACCEPTANCE_POLICY` が `{ excludeNukiNorth: true }`(§3.3 の確定値)と一致する |
| T1-7 | 同上 | 赤の分け方(2つに分ける): (a) 非赤と赤が両方とも山に残る手(赤の設定 2枚〔`red: 1`〕で手に赤五p なし、または赤の設定 4枚〔`red: 2`〕で手に赤五p 1枚)で、五p が受け入れになる手について、五p の要素が「非赤 → 赤」の順に2つに分かれ、赤の要素の枚数が `availableRed.p`、非赤が `u0[13] − availableRed.p` に一致する (b) 赤の設定 2枚で手に赤五p 1枚(`availableRed.p = 0`)の手について、五p の要素が非赤の1つだけで、赤の要素が出ない |
| T2-1 | `premise-rules.test.ts` | §3.7.2 の表の全行・全選択肢を1つずつ検証する(`DEFAULT_RULE` から1項目だけ変えた Rule を作り、出る表記・出ない項目・`keepWhenStuck` を確かめる)。`DEFAULT_RULE` そのままでは `['赤2']` の1要素(ツモ損は所定値なので出ない)。`tsumoLoss` が `'north-split'`・`'ron-split'` のときだけツモ損の要素が出て `keepWhenStuck: true`。喰い断なしは副露の有無に関係しない(関数は副露を受け取らない) |
| T2-2 | 同上 | §3.7.3 の Y0〜Y4 をそれぞれ1つ以上の Rule で検証する: Y0 は役満まわりの要素が出ない。Y1〜Y4 は `key: 'yakumanVariants'` の要素がちょうど1つ出て、表記が §3.7.3 の表のとおり、`keepWhenStuck: false`。Y4 は4項目のそれぞれ1つだけを `false` にした4通りすべて |
| T2-3 | 同上 | **出力順(完全一致)**: `{ ...DEFAULT_RULE, red: 2, tsumoLoss: 'north-split', kuitan: false, roundedMangan: true, accumlatedYakuman: false, doubleWindFu: 2, localYaku: true, multipleYakuman: false, north: 'yakuhai' }` の `premiseRuleLabels` の `label` の列が `['赤4', '北家分折半', '喰い断なし', '切り上げ満貫', '数え役満なし', '連風2符', 'ローカル役あり', '多倍役満なし', '共通役牌']` と完全に一致する(§3.7.1 の並び: 赤 → ツモ損 → 差分 → 共通役牌) |
| T3-1 | `engine-view.test.tsx` | 14枚: 各行に `M種 N枚`(半角スペース)が1つずつあり、値が `acceptance` から数えた種類数・合計(赤と非赤の五は1種)と一致する |
| T3-2 | 同上 | 向聴戻しの行は `.engine-candidates__info[data-back="true"]` の中にチップ → 受け入れの文字の順。ほかの行はチップがなく `data-back="false"` |
| T3-3 | 同上 | 見出しの1列目が `engine-candidates__shanten` で、最小向聴 1 なら「1向聴」、0 なら「聴牌」。`aria-hidden` を持たない |
| T3-4 | 同上 | 13枚: 1向聴以上なら `data-result-kind="shanten"`、0向聴なら `data-result-kind="tempai"` が `.engine-acceptance` の中に1つあり、`.engine-summary` より後にある。`button` 要素・「をツモ」の aria-label・「計算」の文字がその中にない。計算前(`run.status` が `idle`・`running`)には `.engine-acceptance` がない |
| T3-5 | 同上 | 前提: 所定値のルール(`rule: DEFAULT_RULE`)で「赤2」と「北 n」がこの順に並び、ツモ損のピルはない。`tsumoLoss: 'north-split'` で「赤2」「北家分折半」「北 n」の順。`rule: { ...DEFAULT_RULE, north: 'yakuhai' }` で「北 n」(`aria-label="抜き北 …"`)がなく「共通役牌」がある。差分の項目には `data-keep-stuck="false"`、ツモ損・共通役牌には `"true"`。**複合ルールの順序**: `{ ...DEFAULT_RULE, tsumoLoss: 'ron-split', kuitan: false, localYaku: true, north: 'yakuhai' }` で、ピルの文字の並びが `['赤2', 'ロン打点折半', '喰い断なし', 'ローカル役あり', '共通役牌']` と完全に一致する |
| T3-6 | 同上(CSS を文字列で読む既存の流儀) | `engine.css` に §3.5〜§3.7 の規則がある(`.engine-card[data-stuck="true"] .engine-premise__rule[data-keep-stuck="false"]` に `display: none`、`.engine-premise__rule` に `white-space: nowrap`、`.engine-candidates__acceptance` に `label-small` の3トークン、`.engine-candidates__tile` の追加の規則に `min-width: 0`、`.engine-premise .summary-card__counters` に `flex-wrap: wrap`) |
| T4-1 | `EngineScreen.test.tsx` | 画面から `EnginePremise` に `rule` が渡り、設定を共通役牌にすると「共通役牌」が出る |

既存のテスト: `CandidateStat` のフィクスチャに `acceptance: []`(または検証に使う値)を足す。`premise` のフィクスチャは §3.7.1 のとおり `nukiEnabled` を `rule` に替える。既存の期待値は変えない(受け入れの追加で順位・確率・期待値は変わらない)。既存テスト U-12(色の直書きなし)はそのまま通ること(§3.1 のコメントの表記)。

## 4. 並行する #162 との関係

> **注記(設計承認時、2026-11-30)**: #162 は PR #192 として `d8ba36a` で `main` にマージ済みで、マージ後の `main` の該当ファイルは `584dbe3` と同じ内容である(統括が `git diff --stat 584dbe3 d8ba36a` が空であることを確かめた)。製造ブランチは `d8ba36a` から切るので、**rebase の工程はない**。この節と §3.1・§5 で「rebase 時」「rebase 後」と書いた作業(`engine-view-announce.test.tsx`・`AppHeader.test.tsx` 等のフィクスチャの更新、`162-` のテスト数の確認、必ず通すコマンド)は、**製造の中で行う**。`162-` のテスト数は `origin/main` と `HEAD` で比べる。下の「未マージ」「競合したら」の記述は、設計時の状況として残す

- #162(計算完了のチェック演出と reduced-motion)は別の統括が並行して設計・製造する。**製造は並行**(どちらも AGY に委託する予定)
- 検収は **#162 を先に行う**。#162 のマージ後に、#190 のブランチを `main` に rebase して競合を直す(Sonnet が担当)。その後に #190 を検収する(§5 の前提)
- #162 の設計書(`docs/design/issue-162-check-anim.md`)は**設計承認済み(2026-11-30)**。その 7章・8章と照らした(統括が確認)。#162 の変更: 新部品 `CompletionCheck`(`src/ui/expressive/`)、`circular-progress.css` の reduced-motion、`engine-run.ts` の新しい状態 `checking`、`use-engine-run.ts` の `finishCheck`、`EngineView.tsx` の計算中ブロック・`onCheckDone`、`engine.css` の `.engine-screen__elapsed` の直後への `.engine-screen__status` の追記、`EngineScreen.tsx` の `onCheckDone` の1行、新規テスト `src/ui/engine/engine-view-announce.test.tsx`(162-V3。happy-dom で `EngineView` を描画し、props の既定値を自前で持つ)、関連テスト。#162 は `EngineResult.tsx`・`chart-series.ts`・`src/engine/**` を変更禁止にしている
- **#162 の実際の変更(PR #192、ブランチ `feature/issue-162-check-anim`、HEAD `584dbe3`。未マージ。設計担当が `git diff --stat c5cab8b 584dbe3` と `git show 584dbe3:<ファイル>` で確かめた)**:
  - `engine-run.ts` の `EngineRunState` に `status: 'checking'`(`candidates`・`elapsedMs`・`key`・`waitedMs` を持つ)が加わる
  - `EngineViewProps` に `onCheckDone: () => void`(必須)が加わる
  - 読み上げ領域 `<p role="status" aria-live="polite" className="engine-screen__status">` が、計算中ブロック(`engine-screen__running`。チェックの `CompletionCheck` を含む)のすぐ後ろにある
  - `EngineView.tsx` の `../expressive` からの import 行が、Biome の整形で複数行に折り返されている(`CircularProgress`・`CompletionCheck`・`ConnectedButtonGroup`)
  - 新しいテスト `src/ui/engine/engine-view-announce.test.tsx` がある。`CandidateStat` を直書きした `sampleCand`(34 行付近)と、`premise: { …, nukiEnabled: true }`(56 行付近)・`onCheckDone: noop`(65 行付近)を持つ既定の props がある
  - そのほか: `engine.css` に 11 行の追加、`use-engine-run.ts`・`EngineScreen.tsx`(1 行)・`AppHeader.test.tsx`(1 行。`onCheckDone`)・`engine-view.test.tsx`・`engine-run.test.ts`・`EngineScreen.test.tsx` の変更、`src/ui/expressive/` の新部品とテスト
- **rebase 後のフィクスチャ(必須)**: #190 の側で `EngineView` を描画するテストのフィクスチャ(`src/ui/screen/AppHeader.test.tsx`・`src/ui/engine/engine-view.test.tsx` の `view()` の既定値・`src/ui/engine/engine-view-announce.test.tsx`)では、**`onCheckDone`(#162)と `rule`(#190。`nukiEnabled` は消す)の両方がそろう**こと。どちらかが欠けると `npm run typecheck` が通らない。`engine-view-announce.test.tsx` の `sampleCand` には `acceptance` を足す(`acceptance: []` でよい。#162 のテストの期待値は変えない)
- **`checking` のあいだは結果(候補表・13枚のカード)を出さない**(#162 の前提)。#190 の表示はすべて `EngineResult` の中にあり、`EngineResult` は `run.status === 'done'` のときだけ描かれるので、この前提は自然に満たされる。#190 は `run.status` で分岐する処理を足さない

重なりうるファイルと、競合を直すときの方針:

| ファイル | #190 の変更 | 競合時の方針 |
| --- | --- | --- |
| `src/ui/engine/engine.css` | 末尾に §3.4〜§3.7 の規則を1つのブロック(先頭に `/* Issue 190: 受け入れ・向聴・ルールの表示 */`。`#` を付けない。§3.1)で追記する。既存の規則は書き換えない(§3.5 の `.engine-candidates__chip` も変えない) | **両方の変更を残す**。#162 の追記は `.engine-screen__elapsed` の直後で、#190 はファイルの末尾なので、位置は重ならない見込み。競合したら #162 の規則は main のまま、#190 のブロックをファイルの末尾に置き直す。同じセレクタを両方が変えていたら、手で直さず統括に報告する |
| `src/ui/engine/EngineView.tsx` | **変えない** | 競合しないはず。競合したら #190 側が誤って触れているので、main(#162)の内容を採る。注(#162 の統括からの連絡): #162 は `EngineView.tsx` の import 行を、Biome の整形で複数行に折り返した。#190 は `EngineView.tsx` に触れないので競合しない |
| `src/ui/engine/EngineResult.tsx` | §3.4〜§3.6 | #162 は変更禁止にしているので、競合しない |
| `src/ui/engine/engine-view.test.tsx` | 190- のテストの追加、フィクスチャの `acceptance` | **両方のテストを残す**。`cand`・`done` 等の共通のヘルパーを #162 が変えていたら #162 の形を採り、`acceptance` を足し直す。#162 は `view()` の既定値の `onCancel: noop` の直後に `onCheckDone: noop` を足し、ファイルの末尾に `describe` を足す。#190 は `view()` の既定値のその隣に項目を足さない。末尾の `describe` が競合したら、両方を残す |
| `src/ui/screen/EngineScreen.tsx` | `premise` の `nukiEnabled` の行を `rule: app.rule` に替える | #162 は `onCancel={engine.cancel}` の直後に `onCheckDone={engine.finishCheck}` を足す。箇所が離れているので、競合したら両方の行を残す |
| `src/ui/screen/AppHeader.test.tsx` | 313 行付近の `<EngineView>` の `premise` の `nukiEnabled: true` を `rule: DEFAULT_RULE` に替える(§3.7.1) | #162 も同じ `<EngineView>` の呼び出しに必須の `onCheckDone` を足す。**両方を残す**(`premise` は #190 の形、`onCheckDone={noop}` は #162 の形)。どちらかを落とすと `npm run typecheck` が通らない |
| `src/ui/screen/EngineScreen.test.tsx` | フィクスチャ・T4-1 | #162 は末尾に `describe` を足す。競合したら両方を残す |
| `src/ui/engine/engine-view-announce.test.tsx` | #190 の製造時点ではない(#162 の新規) | rebase 後に、`premise` の `nukiEnabled` を `rule`(`DEFAULT_RULE` など同じ意味の値)に替え、`CandidateStat` を直書きした `sampleCand` に `acceptance` を足す。#162 のテストの期待値・件数は変えない。直さないと `npm run typecheck` と A7 が通らない |
| `src/ui/engine/engine-run.test.ts` | フィクスチャの `acceptance` | #162 は末尾に 162-R1〜R4 を足す。競合したら両方を残し、#162 のテストのフィクスチャにも `acceptance` を足す(型の必須項目のため) |

rebase 後に必ず通すコマンド(すべて成功すること。worktree に `wasm/*/pkg/` がなければ先に `npm run build:wasm`): `npm run lint` → `npm run typecheck` → `npm run format:check` → `npm test` → `npm run build`。さらに `git diff origin/main...HEAD --stat` に §3.1 にないファイル(統括のコミット分の `docs/design/issue-190-engine-acceptance.md`・`docs/mahjong-rules.md` を除く)がないこと、`git diff origin/main...HEAD -- src/ui/engine/EngineView.tsx` が空であることを確かめる。#162 のテストを消したり期待値を変えたりしていないことを、次の削除行で目視する(削除行が #190 のフィクスチャ更新〔`acceptance` の追加に伴う行の組み替え、`nukiEnabled` → `rule`〕だけであること):

```sh
git diff origin/main...HEAD -- src/ui/engine/engine-view.test.tsx src/ui/screen/EngineScreen.test.tsx src/ui/engine/engine-run.test.ts src/ui/screen/AppHeader.test.tsx src/ui/engine/engine-view-announce.test.tsx | perl -ne 'print if /^-(?!--)/'
```

あわせて `162-` で始まるテスト名の数が rebase の前後(`origin/main` と `HEAD`)で同じことを確かめる: `for r in origin/main HEAD; do git grep -c -E "162-[A-Z]+[0-9]" $r -- src | awk -F: '{s+=$NF} END {print s+0}'; done`(2つの数が等しく、0 でない)。

## 5. 受け入れ条件

### 5.1 共通の前提

- 検収の時点で #162 はマージ済みで、#190 のブランチは rebase 済み(§4)。基準は `origin/main`(以下 `BASE`)
- **並列検収(試行2回目)を適用する。** 理由: 測定(本番ビルド・vite preview で3つの画面幅・Worker の所要)が重く時間がかかる一方、レビューの項目の多く(差分の内容・grep・型)は `git show`/`git diff` だけで確かめられ、作業ツリーに触れない。両者は資源も作業ツリーも取り合わない
- (a) 検収担当が測定と並行して行う。**`git show`・`git diff`・`git log` だけを使う**(作業ツリーのファイルを読む `npm` 系・`vitest`・`biome` は使わない)
- (b) 測定担当が完了を報告した後に、検収担当が行う。測定担当の完了報告には、作業ツリーを戻したこと、`git diff --stat` と `git status --porcelain` が空であることを含める
- **人工的な負荷はかけない**(この Issue の測定は負荷を要しない)。統括は測定担当を呼ぶ前に、首席の了承を1回取る(測定の内容: 本番ビルド・vite preview での実測・Worker の所要の計測)。測定担当は M1 の前に、ロードアベレージの条件(1分平均 30 以下。超えていたら 30 以下になるまで最大 30 分待つ。`sysctl -n vm.loadavg | awk '{print $2}'`)だけを守る。もし測定担当が負荷のプロセスを起動する事情が生じた場合は、自分が起動した PID だけを止め、`pkill`・`pgrep -x` は使わない
- LOGDIR: 測定担当は Issue ごとに新しく作る: `LOGDIR="$(mktemp -d "${TMPDIR:-/tmp}/issue190-XXXXXX")"`。**絶対パスを報告に書く**。各項目の開始・終了に `@@start <ID>`・`@@end <ID>` の行と `uptime` をログに書く(テストの出力と重ならない目印)
- ログや出力の加工は `perl` か `awk` で書く(BSD と GNU の `sed` の差を避ける)
- 下の表の中のコマンドの `\|` は Markdown の表の都合で書いたもので、実行するときは `|` と読む(シェルのパイプも、`perl` の正規表現の「または」も同じ)
- 「grep が0件」の条件は、対象のパスと除外を各項目に書く。差分を検査するときは追加行(`^\+` で、`+++` の見出しを除く)だけを `perl` で見る。A11(ホームディレクトリ名)は設計書を含むすべてのファイルを対象にし、除外しない

### 5.2 (a) 測定と並行してよい読み取り専用の項目(検収担当)

| ID | 実行すること | 合格 |
| --- | --- | --- |
| A1 | `git diff --stat BASE...HEAD` と `git diff BASE...HEAD -- docs/mahjong-rules.md \| perl -ne 'print if /^[-+](?![-+]{2})/'` と `git log --format=%h%x09%an%x09%s BASE..HEAD -- docs/` | (1) 変更ファイルが §3.1 の表の範囲(`src/ui/engine/engine-view-announce.test.tsx` の rebase 時の修正を含む)に収まる (2) `wasm/`・`src/core/`・`src/ui/result/slots.tsx`・`src/ui/engine/EngineView.tsx` を含まない (3) 統括のコミット分として `docs/design/issue-190-engine-acceptance.md` と `docs/mahjong-rules.md` は含まれてよい。ただし `docs/mahjong-rules.md` の変更は §3.8 の節(`## 2b.`)の追加だけで、perl の出力に削除行(`-` で始まる行)がなく、追加行が §3.8 の文案の各行と空行だけ (4) `docs/` に触れたコミットが統括のコミットだけ(製造担当のコミットは `docs/mahjong-rules.md` に触れていない) |
| A2 | `git show HEAD:src/engine/types.ts` | `CandidateStat` に `acceptance: TileAvailability[]` があり、§3.2 の意味のコメントがある |
| A3 | `git show HEAD:src/engine/acceptance.ts` | §3.3 の `AcceptancePolicy`・`ACCEPTANCE_POLICY`・`acceptanceOf` があり、`ACCEPTANCE_POLICY` の値が §3.3 の表の確定値と一致する。手順1〜4 のとおり(u0 が 0 の牌を飛ばす、`s' < shanten`、方針の除外、五の赤と非赤の分け方) |
| A4 | `git show HEAD:src/engine/compute.ts` と `git diff BASE...HEAD -- src/engine/compute.ts` | 探索のグループのループの中(`solve` の後)で `acceptanceOf` に `u0`・`redBase.availableRed`・`nukiMode` を渡し、`statsByCandIdx` の各要素の `acceptance` に入れている(§3.3)。役の判定(`evaluateTempaiForm`・`evalCache` の参照)を受け入れの計算に足していない(H4-1=A)。`meta.acceptanceMs` を足している。探索・`solve`・確率・期待値の計算の行を変えていない |
| A5 | `git show HEAD:src/ui/engine/EngineResult.tsx` | §3.4.1(13枚のカード、`onTsumo`・`onOpenEngine` なし)、§3.5(`__info`・`__acceptance`・`summarizeAcceptance`)、§3.6(`__shanten`、`aria-hidden` なし)、`import '../result/result.css'` |
| A6 | `git show HEAD:src/ui/engine/premise-rules.ts` | §3.7.2 の表の全行と一致する(表記の文字・出す条件・`keepWhenStuck`)。所定値の比較が `DEFAULT_RULE` を参照している |
| A7 | `git diff BASE...HEAD -- src/ui/screen/SummaryCard.tsx`、`git show HEAD:src/ui/engine/EnginePremise.tsx`、`git grep -n nukiEnabled HEAD -- src/ui/engine src/ui/screen/EngineScreen.tsx src/ui/screen/AppHeader.test.tsx` | `SummaryCard.tsx` は `extra` を足しただけで、既存の要素・クラス・aria-label を変えていない。`EnginePremiseProps` に `rule` があり、北の表示を `isNukiEnabled(rule)` で決めている。`git grep` は0件(`nukiEnabled` が計算画面から消えている。主画面の `HoraDetail` 等は対象外) |
| A8 | `git diff BASE...HEAD -- src/ui/engine/ src/ui/screen/EngineScreen.tsx ':(exclude)src/**/*.test.*' \| perl -ne 'print if /^\+(?!\+\+)/ && /#[0-9a-fA-F]{3,8}\b/'` | 0件(色の HEX の直書きなし。06号。既存テスト U-12 と同じくテストファイルは除外する。コメントの `#190` もここで検出される。§3.1 のとおり「Issue 190」と書いてあれば当たらない) |
| A9 | (1) `git diff BASE...HEAD -- src/ui/engine/engine.css \| perl -ne 'print if /^-(?!--)/'` (2) `git diff BASE...HEAD -- src/ui/engine/engine.css \| perl -ne 'print if /^\+(?!\+\+)/ && /[0-9]px\|[0-9]ms\|cubic-bezier\|rgba?\(/'` (3) `git show HEAD:src/ui/engine/engine.css \| perl -ne 'print "$.: $_" if /Issue 190/'` | (1) 0件(既存の行を消していない。§4) (2) 0件(px・ms・cubic-bezier・rgb の直書きなし。寸法は rem とトークン) (3) 1件以上で、その行以降がファイルの末尾まで #190 の規則だけ(追加は末尾の1ブロック) |
| A10 | `git diff BASE...HEAD -- 'src/**/*.tsx' ':(exclude)src/**/*.test.tsx' \| perl -ne 'print if /^\+(?!\+\+)/ && /<md-/'` | 0件(Material Web の生タグなし。06号。テストファイルは除外) |
| A11 | `git diff BASE...HEAD \| perl -ne 'print if /^\+(?!\+\+)/ && index($_, $ENV{HOME}) >= 0'` | 0件(ホームディレクトリ名の混入なし。設計書・docs を含む全ファイルの追加行が対象で、除外しない。設計書に書かれた文字列 `$HOME` は展開後の値と一致しないので当たらない) |
| A12 | `git show HEAD:src/engine/acceptance.test.ts`・`HEAD:src/ui/engine/premise-rules.test.ts`、`git diff BASE...HEAD -- src/ui/engine/engine-view.test.tsx src/ui/screen/EngineScreen.test.tsx src/ui/engine/engine-view-announce.test.tsx src/ui/engine/engine-run.test.ts src/ui/engine/chart-series.test.ts src/ui/screen/AppHeader.test.tsx` | §3.10 の T1-1〜T4-1 がそれぞれあり、T1-1 に出典のコメントがある。既存のテストの期待値の行を変えていない。例外は §3.1・§3.7.1 で許したものだけ: フィクスチャへの `acceptance` の追加、`premise` の `nukiEnabled` → `rule` の置き換え、テスト名の「(nukiEnabled=false)」→「(rule.north='yakuhai')」 |
| A13 | `git log --format='%s%n%b' BASE..HEAD` | コミットの書式・署名が 01号どおり |

### 5.3 測定担当の項目(作業ツリーを使う。終わったら戻す)

| ID | 実行すること | ログ | 合格 / 記録 |
| --- | --- | --- | --- |
| M1 | **Worker の所要(受け入れの計算の増分)**。ロードアベレージの条件を確かめてから、一時テストファイル `src/engine/__tmp190_bench.test.ts` を作り、`computeEngine` を `onMeta` 付きで呼び、各回の `meta.acceptanceMs` と `elapsedMs` を `@@m1 {JSON}` の形で1行ずつ出す。条件は画面の「概算」と同じ `engineOptionsOf({ detailed: false, … })`(`src/ui/engine/engine-request.ts`: `tegawari: true, backtrack: true, diffSlack: 0, oneShantenSlack: true`)、`DEFAULT_RULE`、`remainingDraws: 18`。手と回数: `BENCH_HANDS_14` の C-03(14枚・向聴1と2の候補が混在)5回、C-09(14枚・3向聴、候補が最も多い)3回、`BENCH_HANDS` の S2-07(13枚)5回(入力の作り方は `engine.test.ts` の `benchSpecToInput` に倣う)。各 `it` に第3引数で `120_000` の期限を付ける(設計時の記録で C-03 概算は約 1.4 秒、C-09 概算は約 0.85 秒/回。`docs/research/issue-139-ui-build-record.md`)。「詳しく」(`diffSlack: 1`)は測らない: `acceptanceOf` は候補の13枚と `u0` だけで決まり `diffSlack` に依存せず、C-09 の詳しくは1回約 51 秒かかるため。`npx vitest run src/engine/__tmp190_bench.test.ts > "$LOGDIR/M1.log" 2>&1`。終わったらファイルを消す | `M1.log`。`@@m1` の行を `perl` で集めて中央値を求め、`M1-summary.txt` に書く | **記録**: 手ごとの `acceptanceMs` と `elapsedMs` の中央値、比率。目安(見積もり。実挙動未確認)は C-03・C-09 で `acceptanceMs` の中央値 50 ms 以下。超えたら不合格にせず統括に報告する |
| M2 | **初回 JS(09号)**。`npm run build:wasm`(未ビルドなら)→ `npm run build > "$LOGDIR/M2-build.log" 2>&1`。`dist/index.html` の `<script type="module" src>`・`modulepreload` の JS を `gzip -9 -c <file> \| wc -c` で測り合計する。あわせて `EngineScreen-*.js` と、`invalid-remaining-draws` を含む `compute-*.js` を測る | `M2.txt` | **記録**: 基準値は、rebase 後の `BASE`(#162 のマージ後の `origin/main`)を同じ方法で測った値とする(設計時の値は 131,369 B。§1.3 D1。#162 の分だけ変わりうる)。目標値は「その基準値 + 100 B」(積算した増分 +100 B: `SummaryStatusRow` の `extra` のみ。`slots.tsx` の部品は既に初回 JS にある)、実測値、増分、目標値との差。超過は不合格にしない。遅延チャンクの増分(見積もり: EngineScreen +1,500 B 前後、compute +500 B 前後)も記録する |
| M3-1 | **本番ビルドでの画面の実測**。M2 のビルドのまま、`npx vite preview --port <空いている番号> --strictPort` を自分でバックグラウンドで起動する(`npm run preview` は使わない。`npm` の子として `vite` が残ることがあるため)。起動後に `lsof -t -iTCP:<番号> -sTCP:LISTEN` で LISTEN している PID を控えて `M3-server.txt` に書く。ブラウザで `http://localhost:<番号>/mj-3player-calc/`(本番ビルドの base)を開いて計算画面へ進み、画面幅 360・375・430px で次を測る(`getBoundingClientRect` の値を `M3.json` に書く): (i) **14枚 C-03**(手 `23p067p34567s1z`〔`0p` は赤五筒〕、ポン 7z、ドラ表示牌 2s。`bench/engine/hands.ts` のコメントのとおり打牌後の向聴は 1 と 2 が混在し、向聴2 の 5p・6p・7p・5s が向聴戻しの行になる)の結果で、向聴戻しの行と通常の行の `.engine-candidates__row` の高さ、`.engine-candidates__info` の `scrollWidth`・`clientWidth`、`.engine-candidates__tile` の `right` と同じ行の最初の `.engine-candidates__value` の `left`、`.engine-candidates__shanten` の文字 (ii) **13枚 S2-07**(2向聴)の結果と、**13枚の聴牌** `11m123789p12379s`(8s のカンチャン待ち。`EngineScreen.test.tsx` の `HAND_13_TEMPAI`)の結果で、`.engine-acceptance` の位置(`.engine-summary` の下端より下)と幅(`.engine-result` と同じ)、中の `data-result-kind`(前者 `shanten`・後者 `tempai`)、牌の幅・高さ、`×n` の表示 (iii) 前提のカードの1行目の高さを、所定値のルールと、差分が5項目以上あるルール(設定画面でツモ損を北家分折半・喰い断なし・切り上げ満貫・数え役満なし・連風2符)で、スクロール前と固定中それぞれ。固定中は、縦にスクロールできる 14枚 C-03 の結果を表示した状態で、前提のカードがヘッダーの下に固定されるまでスクロールして測る | `M3.json`・`M3-server.txt`・スクリーンショット | (i) 全幅で、行の高さが 48px(`min-height`)で戻しの行と通常の行が同じ。`__info` の `scrollWidth ≤ clientWidth`、`__tile` の `right` ≤ `__value` の `left`。戻しの行が4行ある。見出しに「1向聴」 (ii) 2向聴は見出し「2向聴」と「M種 N枚」、聴牌は見出し「聴牌」と待ちの牌・`×n`。牌が 24×32px、`result-body` のスタイル(見出しの書体・牌の間隔)が主画面の結果欄と同じに見える (iii) 所定値のルールでは、スクロール前は「赤2」「北 n」だけ、固定中は「北 n」だけが見える。差分のあるルールでは、固定中は赤・差分のピルが `display: none` で、「北家分折半」と「北 n」だけが見える。スクロール前は折り返しても全ピルが見え、ピルの中で文字が2行に割れず、カードの外にはみ出さない |
| M3-2 | **最長の表記**。M3-1 の 360px の画面で、開発者ツールから任意の1行の `.engine-candidates__acceptance` の文字を一時的に「27種 108枚」に書き換え(DOM の一時変更。コードは変えない)、`__info` の `scrollWidth`・`clientWidth` と、`__tile` の `right`・同じ行の最初の `__value` の `left` を測る | `M3.json` | **記録**。`scrollWidth > clientWidth`、または `__tile` の `right` > `__value` の `left` なら不合格にせず、値を統括に報告する(§3.5) |
| M3-3 | 固定の振動の確認。375px で、ルールのピルが2行に折り返す設定にして、前提のカードが固定に入る境目の前後でゆっくりスクロールし、`.engine-card` の `data-stuck` の変化を記録する | `M3-stuck.log` | 境目を一方向に越えるときに `data-stuck` が1回だけ変わる(行き来しない) |
| M4 | 後始末 | `M4.txt` | 一時テストファイルを消し、`M3-server.txt` に控えた PID だけを `kill` で止め、`lsof -t -iTCP:<番号> -sTCP:LISTEN` が空になったことを記録した(`pkill`・`pgrep -x` は使わない)。`git diff --stat` と `git status --porcelain` が空(`dist/`・`pkg/` は対象外)。LOGDIR の絶対パスを報告する |

### 5.4 (b) 測定の完了報告を受けてから行う項目(検収担当)

| ID | 実行すること | 合格 |
| --- | --- | --- |
| B1 | `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` | すべて成功 |
| B2 | `npx vitest run src/engine/acceptance.test.ts src/ui/engine/premise-rules.test.ts src/ui/engine/engine-view.test.tsx src/ui/screen/EngineScreen.test.tsx` の出力に、§3.10 の 190- の各テストが通過として現れる | T1-1〜T4-1 がすべて通過。既存の U-12 も通過 |
| B3 | **テストの有効性(05号)**。(1) **対照実験を先に行う**: `acceptance.ts` と `premise-rules.ts` の先頭に、意味を変えないコメント行(`// 190-control`)をそれぞれ1行足し、`npx vitest run src/engine/acceptance.test.ts src/ui/engine/premise-rules.test.ts` を実行して全件通過(SURVIVED)を確かめ、戻す。(2) 本番の判定: `acceptance.ts` の手順2の比較を一時的に `s' <= shanten` に変えて `npx vitest run src/engine/acceptance.test.ts` を実行し T1-1 が失敗することを確かめ、戻す。`premise-rules.ts` の「赤2」を一時的に別の文字にして `npx vitest run src/ui/engine/premise-rules.test.ts` で T2-1 が失敗することを確かめ、戻す。各段の後に `git diff --stat` を記録する | (1) 全件通過 (2) 2つとも失敗(KILLED)。戻した後に `git diff --stat` が空。対照実験を省いた判定は無効(05号) |
| B4 | 測定担当のログ(M1〜M4)を `perl -ne 'print if /^@@(start|end)/'` で開始・終了の対応を確かめ、M3 の値を設計の見積もり(§3.5)と照らす | M3-1・M3-3 が合格。M1・M2・M3-2 の記録が揃っている |
| B5 | 07号の三麻の不変条件: T1-3 の通過(B2)と、M3-1 の画面で萬子の 2〜8 が受け入れ・カードに現れないこと | 現れない |
| B6 | PR 本文に、09号の項目(基準値・実測値・増分・目標値との差。目標値を超えた場合は、超過量と、意図しない取り込みがないかを調べた原因)、M1 の中央値、M3 の実測値、#162 の rebase の結果(§4 のコマンドの成否)を書く | 書いてある |

## 6. 後続Issueへの引き継ぎ

- 共有画像(予備調査の下書きB。v2.1 以降)は、本 Issue の「M種 N枚」・向聴・ルールのピルの表記をそのまま使う想定
- #113(利用者プリセット、v2.1)で複数のプリセットができたら、差分の基準(今は `DEFAULT_RULE`)をどれにするかを決め直す
- F1(主画面)と計算画面で、受け入れの数え方が違いうる(捨てた牌・裏ドラ表示牌・H4-2)。ヘルプでは説明しない(確定。§3.9)
- (本 Issue の範囲外)抜きドラ設定でエンジンが北を引いたら抜く扱いは、将来見直す可能性がある(2026-11-30 オーナー「今後、計算エンジンの扱いをどうするかは検討すべき」)。見直したときは、`docs/mahjong-rules.md` §2b の北の項と `ACCEPTANCE_POLICY.excludeNukiNorth` も合わせて見直す。Issue にはしない(首席が申し送りに控える)

## 7. 残留リスク・実挙動未確認

- **実挙動未確認**: 受け入れの計算の所要(§5 M1)、1列目の文字の幅(§3.5 の 64px と 58px は見積もり)、前提のカードの折り返しの見え方、`result.css` の重複 import のビルド結果
- 固定中にピルを隠すと前提のカードの高さが変わる。下の内容が少し上にずれる(手牌の牌が固定中に縮む既存の挙動と同種)。`data-stuck` の振動は起きない見込みだが、M3-3 で確かめる
- 「0種 0枚」(受け入れの牌がすべて見えている候補)はそのまま出る。13枚の聴牌で山に待ちがないときは `TempaiBody` の「和了牌なし」
- 製造担当が迷いそうな点: `CandidateStat` の必須項目の追加と `nukiEnabled` の廃止で、テストのフィクスチャが型エラーになる(§3.1・§3.7.1・§3.10 末尾。`AppHeader.test.tsx` を含む)。`engine.test.ts` は `computeEngine` の戻り値を検査するだけで `CandidateStat` を直書きしていないので、変えなくてよい
- コメントに `#190` と書くと既存テスト U-12 が落ちる(§3.1)
- 抜きドラ設定では、主画面(F1)は北を形どおり数え、計算画面は数えない(H4-2=A')。北が絡む手で両画面の数字が食い違うのは仕様どおり
- `SummaryStatusRow` の `extra` は主画面からは渡さないが、`main-screen.css` の `.summary-card__counters` を共有している。計算画面側の上書きは `.engine-premise` に限定する(§3.7.1)
- §4 の重なりは、#162 の PR #192(`584dbe3`)の実際の差分と照らした。マージまでに #162 に変更が入れば、§4 と A1 を見直す

## 8. 要ヒアリング事項

なし(すべて解消。第2版の Q1〜Q7 と第3版の Q1、H1・H4 は 2026-11-30 のオーナー回答で確定し、§1.2 に記載)。
