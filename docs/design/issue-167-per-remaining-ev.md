# Issue #167 設計書: 巡目別の値を「残り回数ごとの最適方針の値」に変える

- 対象 Issue: #167(マイルストーン v2.0.1)
- 基準コミット: `main` `5d37986`(2026-11-30 時点。PR #186 マージ済み)
- 作業ブランチ: `feature/issue-167-per-remaining-ev`(製造はこのブランチ上で行う)
- PR の base ブランチ: `main`
- 状態: 第3版(第1回の独立レビューの指摘 P1-1〜P1-8・P2-1〜P2-3・P3-1・P3-2、第2回の指摘 新-1〜新-10 を反映)。ヘルプ文言 §6 はオーナー監修(2026-11-30)で確定(H-a・H-b)。§11 の H-a〜H-d はすべて確定(2026-11-30)
- 設計担当モデル: Claude Opus 5.5
- 設計承認: オーナー(2026-11-30)。原文「#167は設計承認します。AGYスキル式で製造開始、PR発行と自動レビュー対応まで委任します。」

---

## 0. 参照した資料と根拠

| 資料 | 使い方 |
| --- | --- |
| Issue #167 本文(`gh issue view 167`) | 問題の所在(17巡目に 18 回方針の最初の 1 回分を出している) |
| `wasm/engine/src/dp.rs` `run_solve`・`select_best_next`・`query_policy_discard` | 後退 DP の表の意味、前進計算の中身、方針の引き方(§2) |
| `wasm/engine/src/search.rs` `run_search`(BFS 展開。`lib.rs` の `search` はこのラッパー)・`SolvedTables` | 表の値が「残り k 回で解き直した値」と一致する根拠(§2.3) |
| `wasm/engine/src/lib.rs` `search`・`solve`・`solve_for_candidates`・既存の Rust テスト3件 | 返り値の配列形・既存テストへの影響 |
| `src/engine/compute.ts`(`solve` の返り値を `CandidateStat` に詰める箇所)・`src/engine/types.ts` | 型と配列の読み方 |
| `src/ui/engine/chart-series.ts` `statAt`・`rankCandidates`、`src/ui/engine/EngineResult.tsx`(`statAt` の利用) | 巡目 i → `perTurn[17−i]` の対応と、候補の順位づけ |
| `src/ui/engine/engine-request.ts` `engineOptionsOf` | UI が送る構成(概算・詳しく)。E-2・P-1 の構成の根拠 |
| `src/engine/engine.test.ts` `assertPerTurnValid`(A-6)・F31-A1〜A3 | 既存テストへの影響(§4) |
| `src/engine/monte-carlo.harness.ts` `simulate`・`monte-carlo.test.ts` | MC 検証が見ている値(§4.4) |
| `bench/engine/run-chrome.mjs`・`bench/engine/hands.ts`・`vite.engine-bench.config.ts` | 速度計測の手順(P-1) |
| `src/ui/screen/HelpScreen.tsx` 「確率・期待値」節・`HelpScreen.test.tsx` V2-H1 | 現行文面(#152 で確定)と、それを検査するテスト |
| `docs/design/issue-138-engine.md` §3.6a・§3.7・§5.3・§6・§9 A-6、`docs/design/issue-139-ui.md` E-1 | 現行の巡目別の表の定義(本設計で置き換える範囲)、速度の閾値の対象 |
| `docs/rules/01`・`02`・`05`・`07`・`09` | サーバーの停止規律・権限境界・red 確認と命名・ルールの扱い・バンドル目標値 |

### 0.1 ヒアリング済みの確定事項(統括から受領。再検討しない)

- **Q1 = 案B**: 計算画面の巡目 i(残りツモ 18−i 回)の値(聴牌率・和了率・期待値)と候補の順位を、「残り 18−i 回で期待値最大の方針をとった値」に変える
- **Q2**: 和了率・聴牌率が巡目に沿って上下しうること(単調でないこと)を許容し、ヘルプで説明する
- **Q3**: ヘルプの新しい文言の案を設計書に示す。差し替え前後を並べる(§6)。文言は設計承認の前にオーナーが監修する
- **範囲外**: 1巡目=残り17回のため 18 回の値がスライダーに出ない件は扱わない。巡目↔残り回数の対応(`statAt`)は変えない
- **追加確定(2026-11-30)**: 上の「18 回の値がスライダーに出ない」件は派生 Issue にせず、申し送りのみとして放置する(§9)

### 0.2 麻雀ルールとの関係(業務標準07)

本 Issue は「どの方針の値を表示するか」という集計の定義だけを変える。役・符・点数・和了価値 V・山の近似(issue-138 §3.2〜3.5)には触れないので、新たに確定させるルールの解釈・点数はない。三麻の不変条件(2m〜8m を含まない等)は探索側の既存検査(`assertNo2m8mInSearch`)のまま変わらない。

---

## 1. 現状と変更の要点

### 1.1 現状

`run_solve` は (1) 後退 DP で t=1..T の表 `dp[t][状態][e]` を作り、(2) 候補ごとに **t=T の表から決まる方針**(`select_best_next(dp, t−1, …)` を t=T, T−1, … の順に引く)で状態分布を前進させ、ツモ i 回目までの累積を `perTurn[i−1]` に出す。画面は巡目 i を `perTurn[17−i]` に対応づける(`statAt`)。したがって巡目 17(残り 1 回)の値は「18 回を見込んだ方針で 1 回だけ引いたときの累積」であり、「残り 1 回で最善を尽くした値」ではない。

### 1.2 変更後

- `perTurn[k−1]`(k = 1..T)を **`dp[k][起点の状態][e=0]` の (tenpai, win, ev)** にする。これは「残り k 回のツモで、期待値最大(同値なら和了率→聴牌率)の方針をとったときの値」である(§2)
- 前進計算(`run_solve` の候補ごとのループのうち、`cur_mass`・`next_mass`・`rinshan_mass`・`cum_win`・`cum_ev` を使う部分)を削除する
- 返り値の配列形 `[tenpai, win, ev, perTurn×3T]`(候補ごと、stride = 3+3T)・`CandidateStat` の型・`statAt` の対応・画面は変えない。値の意味だけが変わる
- 要約(`CandidateStat.tenpai/win/ev`)は従来どおり `dp[T][起点][0]`。`perTurn[T−1]` は要約と**同じ数値**になる(従来は前進計算の丸め誤差の範囲で一致)
- 方針表(`SolvedTables`)と `policy_discard` は変えない(MC はこれを使う。§4.4)

---

## 2. 論証: 表 `dp[k][起点][0]` が「残り k 回の最適値」であること

### 2.1 DP の再帰が k 回の問題そのものであること

`run_solve` の後退 DP は t=0 を初期条件(聴牌状態のみ tenpai=1)とし、t=1..T を `dp[t−1]`(ツモ切り・打牌後)と `dp[t][·][e+1]`・`dp_tempai_rinshan[t]`(抜き北の補充。ツモ回数を消費しない)だけから計算する。`dp[t]` の計算は T に依存しない(T はループの上限にしか現れない)。よって `dp[k]` は「残り k 回の問題を t=0 から解いた値」であり、T=k で `run_solve` を呼んだときの `dp[k]` と同じ漸化式・同じ演算順で得られる。

### 2.2 方針の最適性

各状態で `select_best_next` が (ev, win, tenpai) の辞書式最大を選ぶ。辞書式順序は正の重みの和で保たれるので、この貪欲選択は残り k 回の問題における辞書式最適(特に ev は最大)になる。表示の ev は「残り k 回で ev を最大にする方針の ev」と一致する。

### 2.3 探索グラフの違いが値を変えないこと(T=18 で作ったグラフで k 回を解いてよい理由)

`run_search` は BFS で、最短深さ `depth < max_draws` の聴牌前の状態だけを展開する(`register_state` の `if depth < max_draws`)。各状態の遷移(ツモごとの打牌候補 `discard_candidates`)は手牌・`h0`・`u0`・`s_ref`・オプションだけで決まり、深さにも `max_draws` にも依存しない(`state_map`・`states` は向聴のキャッシュとしてだけ参照する)。残り k 回の問題で起点から j 手(j ≤ k−1)後に遷移を引く状態は最短深さ ≤ j < k なので、`max_draws=k` のグラフでも `max_draws=18` のグラフでも同じ遷移を同じ順で持つ。和了価値の表(`buildValuesTable`)も聴牌形・待ち・e・r だけで決まり T に依存しない(`evaluate.ts` は海底等を常に false で評価)。`s_ref`(共通 = 候補の向聴の最大)も T に依存しない。構成(A・B′・B′+戻し、`diffSlack`、`oneShantenSlack`、抜き北の有無)にも T に依存する分岐はない。

**結論**: `computeEngine(remainingDraws=18)` の `perTurn[k−1]` は、同じ入力・同じ options で `computeEngine(remainingDraws=k)` の要約と一致する。浮動小数の演算順も同じなので、ほぼビット一致の見込み【実挙動未確認】。受け入れ条件 R-1・E-2 で許容誤差つきで実測する。

### 2.4 単調性

- **ev は k について単調非減少**(論証): 和了価値 V ≥ 0。k=0 で ev=0、k=1 で ev ≥ 0。各状態の更新 `ev_k = Σ p·(V または ev_{k−1} または同じ k の補充側の値)` と `max` はいずれも引数について単調なので、k について帰納し、同じ k の中では e の降順(補充ツモの参照先 e+1 が先に確定する順)・r=1→r=0 の順に帰納すれば `ev_k ≥ ev_{k−1}` が全状態で成り立つ。山が尽きた状態(`total_c == 0`)は k によらず同じ値。**R-2・E-1 でテストする**
- **和了率・聴牌率は単調とは限らない**: 方針は k ごとに ev 最大で選び直すので、ある k で ev 最大の打ち方が、別の k で ev 最大の打ち方より和了率・聴牌率が低いことがある。確定 Q2 のとおり許容し、ヘルプで説明する(§6)
- 成り立つ不変条件: `0 ≤ win ≤ tenpai ≤ 1`(聴牌状態は tenpai=1。非聴牌は同じ遷移の重み付き和なので帰納で保たれる)。浮動小数の誤差 1e-12 を許す
- 参考(テスト不能のため検査しない): 新しい `perTurn[k−1].ev` は旧定義の値以上(18 回方針を最初の k 回で打ち切ったものは残り k 回の方針の1つ)。等号は k=T

---

## 3. 型・シグネチャ

### 3.1 `perTurn` の扱い(設計判断: 名前・型を変えず意味を変える)

| 案 | 内容 | 採否と理由 |
| --- | --- | --- |
| **A(採用)** | `CandidateStat.perTurn` のまま、値の意味を「残り draw 回の最適値」に変える | 配列形・`statAt`・画面・`src/ui/engine/` のテスト・`EngineScreen.test.tsx` をすべて変えずに済む(並行中の #187 と衝突しない)。旧定義の値に依存する本体コードは残らない(§7 の grep のとおり、`perTurn` の本体の消費者は `chart-series.ts` の `statAt` だけで、`EngineResult.tsx` は `statAt` を経由する) |
| B | 新フィールド(例 `perRemaining`)を足し、`perTurn` を残すか消す | 残すと前進計算が残り速度の利点が消え、Worker の応答も倍になる。消すと `statAt` と `src/ui/engine/` のテストの改修が必要になり、#187 と衝突する |

### 3.2 型のコメントの変更(`src/engine/types.ts`)

```ts
export interface TurnStat {
  /** 1始まり。残りのツモ回数(この回数で期待値最大の方針をとったときの値) */
  draw: number;
  tenpai: number;
  win: number;
  ev: number;
}
// CandidateStat.perTurn: 長さ remainingDraws。perTurn[k−1] は残り k 回の値(k=remainingDraws の行は要約と同じ値)
```

型そのもの(フィールド名・型)は変えない。

### 3.3 変更するファイル

| ファイル | 変更 |
| --- | --- |
| `wasm/engine/src/dp.rs` | `run_solve` の前進計算を削除し、候補ごとに `dp[max_t][root][0]` の3値の後へ `k=1..=max_t` の `dp[k][root][0]` の3値を順に積む。`max_t == 0` のときは3値だけ(従来どおり)。関数の doc コメント「後退 DP と前進計算」を「後退 DP」に、返り値の説明を §1.2 の意味に改める。値の `.min(1.0)` の丸めは入れない(要約と同値にするため) |
| `wasm/engine/src/lib.rs` | `solve`・`solve_for_candidates` の doc コメントの「前進計算」を削る。既存テストのうち `forward_keeps_tempai_mass_when_wall_empty`・`forward_keeps_rinshan_tempai_mass_when_wall_empty` を `dp_keeps_tempai_value_when_wall_empty`・`dp_keeps_rinshan_tempai_value_when_wall_empty` に**改名する**(本体・期待値は変えない)。3件とも期待値を変えずに通る見込み【実挙動未確認】(山が空の聴牌は DP でも tenpai=1・win=ev=0) |
| `wasm/engine/src/lib.rs` の `#[cfg(test)]` | R-1・R-2 のテストを追加(§8) |
| `wasm/engine/src/search.rs` | **コメントだけ**: 40 行の `SolvedTables` の doc「後退 DP と前進計算のテーブルを保持し」を「後退 DP のテーブルを保持し」に。ロジックは変えない |
| `src/engine/types.ts` | §3.2 のコメント |
| `docs/design/issue-138-engine.md` | **注記の追加だけ**(H-d で確定): §3.7 の「巡目別の表: …」の項目の直後、§5.3 の `solve` の項目の直後、§9 A-6 の項目の直後に、それぞれ1行「(#167 で置き換え。`docs/design/issue-167-per-remaining-ev.md` を参照)」の趣旨の注記を入れる。既存の行は変えない |
| `src/engine/compute.ts` | 変更なし(配列の読み方は同じ。`grep -n "前進\|累積" src/engine/compute.ts` は 0 件) |
| `src/engine/engine.test.ts` | `assertPerTurnValid`(A-6)の改訂、E-2・E-4 のテストの追加(§4.3・§8) |
| `src/ui/engine/chart-series.ts` | **コメントだけ**直す。ロジックは変えない。(1) `TurnValue` の「巡目 i の値(累積)」→「巡目 i の値(残り 18−i 回で期待値最大の方針をとった値)」。(2) `statAt` の JSDoc の「累積値(1巡目が最大、18巡目は残り0回)」→「残り 18−i 回で期待値最大の方針をとった値。期待値は1巡目が最大で、巡目が進んでも増えない。和了率・聴牌率は巡目で上下しうる。18巡目は残り0回」の趣旨。文言は製造担当が整える。(3) 「perTurn[k] は draw=k+1 回までの累積」→「perTurn[k] は残り k+1 回の値」 |
| `src/ui/screen/HelpScreen.tsx` | §6 の確定文面: 1項目めの1文目の差し替え(§6.1)、その直後への1項目の追加(§6.2)、既存の項目「方針は期待値が最大になる打ち方です。…」の `<li>` ごとの削除(§6.3) |
| `src/ui/screen/HelpScreen.test.tsx` | V2-H1 から `'18巡分のツモを見込んだ期待値最大の方針'` の検査を外し、`167-H1` を追加(§8 H-1) |

**変えないもの**: `src/ui/screen/EngineScreen.test.tsx`、`src/ui/engine/` 配下のテスト(`*.test.ts`・`*.test.tsx`)、`statAt` のロジック、`compute.ts` のロジック、`monte-carlo.harness.ts`・`monte-carlo.test.ts`、`search.rs` のロジック、`query_policy_discard`。`src/ui/engine/` の既存テストは `perTurn` に合成値を入れて対応だけを検査しており(U-7 等)、意味の変更の影響を受けない。

**旧定義の表記が残る箇所(意図的)**: `src/ui/engine/chart-series.test.ts` の U-7 のテスト名・コメント(42・43・75 行付近)に「累積」「累積値」が残る。これらは合成値で巡目の向きを検査しているだけで、テストの意味は新定義でも成り立つ。並行中の #187 との衝突を避けるため、本 Issue では変えない。後続で整理する(§10)。
  - 追記(2026-11-30): #187(PR #189)のマージ後、本 PR の追加コミットで整理した(テスト名・コメントの表記だけ。expect は変えない。設計承認は省略)。オーナー原文「167の件はできたらPRで片付けてください。設計承認は省略し、テストが通ればそれでいいです。」

---

## 4. 既存テスト・検証への影響

### 4.1 F31-A1(聴牌の厳密解)

聴牌の起点は手が変わらないので、残り k 回の最適値も `win = 1−(1−q)^k`。従来の期待式 `perTurn[i].win = 1−(1−q)^(i+1)` のまま通る見込み【実挙動未確認】(変更不要)。

### 4.2 F31-A3(1向聴の厳密解、構成A・T=2)

構成A では打牌が前進のみで方針に選択肢がない。`perTurn[0]` = 残り1回の値 = (p, 0, 0)、`perTurn[1]` = 要約。従来の期待値のまま通る見込み【実挙動未確認】(変更不要)。

### 4.3 A-6 `assertPerTurnValid`

- 削除: `tenpai`・`win` の単調非減少の検査(§2.4 のとおり成り立たない。確定 Q2)
- 残す: 長さ、`draw = i+1`、`ev` の単調非減少(許容 1e-9。ev は点単位なので 1e-12 では厳しすぎる可能性がある)、`perTurn[T−1]` と要約の一致
- 追加: 各行で `win ≥ −1e-12`、`win ≤ tenpai + 1e-12`、`tenpai ≤ 1 + 1e-12`、`ev ≥ −1e-9`
- 他のテスト(F31-C10 の「全 perTurn の tenpai が 1 に近い」(聴牌の候補)、1151 行・1470 行付近の `perTurn[0]` の検査)は、値が旧定義以上になる方向にしか動かないか聴牌起点で不変なので、そのまま通る見込み【実挙動未確認】。落ちた場合は、旧定義に依存した期待値かを確かめ、依存していれば新定義の期待値(§2.3 により `remainingDraws=1` の要約)に直してよい。直した箇所は製造報告に列挙する

### 4.4 モンテカルロ検証(`test:engine-mc`)

- MC は `simulate` で T 回を `policy_discard(sr, curH, t, e, k)`(残り t の表 `dp[t−1]` を引く)で模擬し、要約(`dp[T]`)と突き合わせている。`perTurn` は見ていない(`grep -n perTurn src/engine/monte-carlo.*` は 0 件)。方針表も要約も変わらないので、**MC の harness・テストは変更しない**
- 新しい `perTurn[k−1]` の正しさは、MC を残り回数ごとに増やすのではなく、等価性テスト(R-1・E-2: `perTurn[k−1]` = `remainingDraws=k` の要約)で担保する。要約は MC(T=18)と厳密解(A-1・A-3)で検証済みの同じ DP の値なので、k ごとの MC は同じ漸化式を重ねて検証するだけになる
- 等価性テストで選ぶ代表の残り回数: **k = 1**(端。聴牌の候補しか和了できず方針の差が最も出る)、**k = 2**(A-3 の手計算と同じ回数)、**k = 9**(中ほど)、**k = 17**(巡目 1 に出る最大の回数)、**k = 18**(要約と同値の確認)
- MC 全体は回帰確認として受け入れ条件 M-1 で1回実行する(重い試験)

---

## 5. 速度・サイズ(業務標準09)

### 5.1 速度

- 前進計算は候補ごとに O(T × 状態数 × e × 遷移) で、後退 DP(全候補で1回)とほぼ同じ規模の処理を**候補数ぶん**繰り返していた。削除で `solve` の時間が減る見込み(14枚入力で特に)【実挙動未確認】。P-1 で計測する
- 閾値の対象: issue-138 §6 の閾値(開始向聴ごとの中央値の中央値 ≤ 1,000 ms)の対象は **13 枚入力(S1〜S3)だけ**とする。14 枚入力(C-01〜C-09)は時間超過を UI で扱う確定(issue-138・issue-139 E-1)なので、参考として別に実行し、閾値の対象にしない
- 計測する構成: UI が実際に送る構成(`engineOptionsOf`)に合わせる。概算 = `Bt_M0_O`(手替わり・戻しあり、M=0、`oneShantenSlack: true`)、詳しく = `Bt_M1`(M=1、`oneShantenSlack: false`。UI は `oneShantenSlack: true` を送るが、M=1 のとき実効の M は `max(1,1)=1` で同じ計算になるので、`run-chrome.mjs` の既存構成 `Bt_M1` で代える)
- 速度で合否は付けない(issue-138 §6・D-1 の扱いに合わせる)。1,000 ms の閾値は、本ブランチの13枚・概算(`Bt_M0_O`)で製造・検収を止めて統括へ報告する条件として使う(P-1)。詳しく(`Bt_M1`)と14枚は記録のみ。参考の実測(issue-138 製造記録 D-1、`oneShantenSlack=true`): S1 201 ms・S2 70 ms・S3 261 ms

### 5.2 初回 JS・WASM

- 基準値: 業務標準09 の現在の基準値 **131,293 B**(v2.0.0)。**設計時の実測はしていない【実挙動未確認】**。理由: この worktree に WASM の生成物(`wasm/engine/pkg`・`wasm/decomposer/pkg`)がなく、`npm run build` には `npm run build:wasm`(両クレートの wasm-pack ビルド)が要る。同じマシンで別 Issue が負荷試験中のため、統括の指示によりビルドを控えた。main `5d37986` は v2.0.0 以降の変更(#146 等)を含むので、基準値は B-1 で main を実測し直す
- 増分の積算: 初回 JS は **+0 B の見込み**【実挙動未確認】。変更は WASM(エンジンは遅延読み込み)・`HelpScreen`(遅延チャンク `HelpScreen-*.js`。09 号の表の記録による)・テスト・コメントだけで、初回チャンクに入るコードを変えない。ただし 09 号の履歴(G3 で +4 B、#152 で +2 B)のとおり、遅延チャンクのハッシュの変化等で初回 JS が数 B 揺らぐことがある。目標値 = 基準値 + 0 B(数 B の揺らぎは原因を確かめて記録する)
- WASM(`engine_bg.wasm`)は前進計算の削除で小さくなる見込み【実挙動未確認】。B-2 でサイズを main と比べて記録する

---

## 6. ヘルプ文言(確定。オーナー監修 2026-11-30)

対象: `src/ui/screen/HelpScreen.tsx` の「確率・期待値」節(`<Disclosure summary="確率・期待値">`)の `<ul>`。節の冒頭の `<p>` と、下に挙げない項目は変えない。

オーナーの監修結果(2026-11-30。原文「案1にします。H-bは重複するので削ってもいいです。」): §6.1 は案のとおり、§6.2 は案1、§6.3 の既存項目は削除。

### 6.1 差し替え(1項目め)

**前(現行。#152 で確定)**

> 18巡分のツモを見込んだ期待値最大の方針を基準に、各巡目から18巡目までの累積値を近似計算します。1巡目が残り17回のツモ、18巡目が残り0回(和了率0%、聴牌率は聴牌の手なら100%)に対応します。配牌直後の手なら実際の巡目と一致し、途中の手ではずれます。

**後(確定)**

> 各巡目の値は、その巡目から18巡目までの残りのツモで、期待値が最大になる打ち方をしたときの近似値です。1巡目が残り17回のツモ、18巡目が残り0回(和了率0%、聴牌率は聴牌の手なら100%)に対応します。配牌直後の手なら実際の巡目と一致し、途中の手ではずれます。

(変えたのは1文目だけ。2文目・3文目は現行のまま)

### 6.2 追加(1項目めの直後に1項目を新設)

**前**: なし

**後(確定。案1)**

> 打ち方は巡目ごとに、残りのツモ回数で期待値が最大になるように選び直します。そのため、巡目によって候補の順位が入れ替わったり、和了率・聴牌率が上がり下がりしたりすることがあります。各候補の期待値は、巡目が早い(残りのツモが多い)ほど高いか同じです。

記録(不採用): 案2「打ち方は、残りのツモ回数ごとに選び直します。そのため巡目によって候補の順位が入れ替わることがあり、和了率・聴牌率は巡目に沿って上がり下がりすることがあります(各候補の期待値は、巡目が早いほど高いか同じです)。」は不採用。

期待値についての記述は §2.4 の論証(残り回数について単調非減少)と一致する。和了率・聴牌率の上下は「ことがある」に留め、原因の傾向は断定しない。

### 6.3 既存の項目「方針は期待値が最大になる打ち方です。…」の削除(確定)

**前(現行。`HelpScreen.tsx` 375 行付近の `<li>`)**

> 方針は期待値が最大になる打ち方です。条件を変えると、和了率・聴牌率が下がることがあります。

**後**: 項目(`<li>` ごと)を削除する。§6.2 の追加項目と内容が重なるため(オーナー監修)。

- この文は `src` では `HelpScreen.tsx` にだけある(`grep -rn "方針は期待値が最大" src` は `HelpScreen.tsx:375` の1件)。`HelpScreen.test.tsx` はこの文を参照しておらず、`<li>` の個数を数える検査もない(同ファイルの `match`・`length` 等の検査はバージョン表記の2件だけ。設計担当が `grep -n "方針は期待値\|<li\|length\|toHaveLength\|match(\|split" src/ui/screen/HelpScreen.test.tsx` で確認)ので、削除で既存テストは落ちない見込み【実挙動未確認】
- `docs/design/issue-139-ui.md`・`docs/design/issue-152-v2-release.md` にもこの文が出てくるが、完了済みの記録なので変えない

### 6.4 テストで検査する語句(`167-H1`)

- 含む(確定文面にそのまま含まれる部分文字列):
  - `'その巡目から18巡目までの残りのツモで、期待値が最大になる打ち方をしたときの近似値です'`(§6.1)
  - `'打ち方は巡目ごとに、残りのツモ回数で期待値が最大になるように選び直します'`(§6.2)
  - `'各候補の期待値は、巡目が早い(残りのツモが多い)ほど高いか同じです'`(§6.2)
- 含まない:
  - `'18巡分のツモを見込んだ'`・`'累積値'`(旧 §6.1)
  - `'方針は期待値が最大になる打ち方です'`(§6.3 で削除した項目)
- 既存の V2-H1 の他の語句(`'4向聴以上の手牌は計算対象外です'` 等)と `'i巡目'` を含まない検査は残す
- `renderToStaticMarkup` の出力では括弧等がエスケープされないことを、語句の選定時に確かめる(`(`・`)`・`、` は HTML の特殊文字ではないのでそのまま一致する見込み)

---

## 7. 外部事実・実物の確認記録(設計担当が実行したもの)

| 確認 | コマンド | 結果 |
| --- | --- | --- |
| Issue 本文 | `gh issue view 167` | OPEN、v2.0.1。本文は §1.1 の要旨 |
| 基準コミット | `git rev-parse HEAD`・`git log --oneline -1 origin/main` | ともに `5d37986`(Merge PR #186) |
| ブランチ | `git branch --show-current` | `feature/issue-167-per-remaining-ev` |
| 既存 Rust テスト | `cd wasm/engine && cargo test` | 7 passed(`tests::tempai_closed_exact_win_prob`・`tests::forward_keeps_tempai_mass_when_wall_empty`・`tests::forward_keeps_rinshan_tempai_mass_when_wall_empty`・`search::tests::` 4件。4.35 s) |
| WASM 生成物 | `ls wasm/engine/pkg` | 存在しない(§5.2 の未実測の理由) |
| `perTurn` の消費者 | `grep -rn "perTurn\|statAt" src` | `perTurn` の本体の生成は `compute.ts`、読み出しは `chart-series.ts` の `statAt` だけ。`statAt` は `chart-series.ts`(`turnValues`・`rankCandidates`)と `EngineResult.tsx`(16・40・110 行)が使う。他はテスト(`engine.test.ts`・`src/ui/engine/*.test.*`・`EngineScreen.test.tsx`) |
| MC が `perTurn` を見ないこと | `grep -n "perTurn" src/engine/monte-carlo.harness.ts src/engine/monte-carlo.test.ts` | 0 件 |
| UI の構成 | `sed -n 1,30p src/ui/engine/engine-request.ts` | `engineOptionsOf`: `tegawari: true, backtrack: true, diffSlack: detailed ? 1 : 0, oneShantenSlack: true` |
| bench の構成名・引数・集計 | `sed -n 1,80p bench/engine/run-chrome.mjs`・`sed -n 176,230p bench/engine/run-chrome.mjs` | 既定 URL `http://localhost:4317/`、CDP ポート 9337 固定、`--configs`・`--hands`(id または接頭辞)・`--draws`・`--runs`・`--out`。構成名 `Bt_M0_O`(M=0・`oneShantenSlack: true`)・`Bt_M1`(1〜80 行)。集計は向聴(1〜3)ごとの `summary`(`medianOfMedians`・`worstSingle` 等。200〜219 行) |
| bench の preview | `cat vite.engine-bench.config.ts` | `root: 'bench/engine'`、`outDir: '../../dist-engine-bench'`。preview がこの outDir を配るかは未確認【実挙動未確認】 |
| `src/engine` から `src/ui` への依存 | `grep -rln "from '\.\./ui" src/engine` | 0 件(エンジン層は UI 層に依存しない) |
| 現行ヘルプ文面とテスト | `grep -rn "18巡分" src` | `HelpScreen.tsx:355`、`HelpScreen.test.tsx:126` |
| 要件・ルール文書への波及 | `grep -n "巡目\|残りツモ\|18回\|18巡" docs/requirements.md` | 0 件(要件の改訂は不要) |

外部ライブラリ・外部コマンドのバージョンに依存する新しい前提はない。

---

## 8. 受け入れ条件

### 8.0 共通の前提

- Rust を変えたら、TS のテスト(E・H・U・Q 節)の前に必ず `npm run build:wasm` を実行する(`wasm/engine/pkg` は Git 管理外。古い WASM に対してテストしない)
- テスト名は業務標準05 の規約により `167-<記号>: <説明>` とする(例 `167-E2: …`)。Rust のテスト関数名は `:` を使えないので `i167_r1_…` の形にする
- **red 確認(業務標準05)**: 新しく追加・改訂したテストごとに、下の各項目の「red」に書いた壊し方で実装を一時的に壊し、そのテストが**狙った検査で**落ちることを失敗メッセージで確かめてから元に戻す。手順と結果(落ちたテスト名・落ちた検査)を製造報告に書く。壊した変更はコミットしない
- **旧定義での red(R-1・E-2・E-4)**: これらのテストは「旧定義(前進計算)のままなら落ちる」ことも確かめる。手順は §8.1
- 重い試験(M-1・P-1・B-1・B-2)は、同じマシンで負荷試験がない時間に行う

### 8.1 旧定義の値の記録と、旧定義での red の手順(製造担当)

1. **変更前**(`dp.rs` を変える前、`npm run build:wasm` 済み)に、一時テスト(コミットしない)で R-1・E-2・E-4 に使う各入力について、`remainingDraws=18` の `perTurn[k−1]`(旧定義の値)と、`remainingDraws=k` の要約(= 新定義の期待値。§2.3 により旧コードでも要約は `dp[k]`)を k ごとに記録する。R-1 の入力は Rust の一時テストで同様に記録する。旧定義の値と期待値が誤差(tenpai/win 1e-12・ev 1e-9)を超えて食い違う k が1つもない入力は、旧定義で落ちないので、食い違う入力に替える(替えた入力と理由を製造報告に書く)。E-4 の手順 1 もこの段階で行う
2. 実装し、テストを追加して通し、**実装をコミットする**
3. 旧定義での red: `git show 5d37986:wasm/engine/src/dp.rs > wasm/engine/src/dp.rs` で `dp.rs` だけを旧版に戻し、`cd wasm/engine && cargo test`(R-1 が落ちる)、`npm run build:wasm` の後に `npx vitest run src/engine/engine.test.ts -t '167-E'`(E-2 の各 `it` と E-4 が落ちる)を実行する。旧版の `dp.rs` は新しい `lib.rs` のテストとシグネチャが同じなのでそのまま動く
4. `git restore wasm/engine/src/dp.rs` で戻し、`npm run build:wasm` をやり直して、`git status --porcelain` が空であることを確かめる

### R. Rust(`cd wasm/engine && cargo test`)

- [ ] **R-1 等価性(Rust)**: 新規テスト `i167_r1_per_turn_equals_resolved_summary`(`lib.rs` の `#[cfg(test)]`)。牌姿は既存の Rust テストと同じく**2副露(7枚)の軽い手**に限る(debug ビルドで重くしない。`search.rs` の `a4d_diff_invariant_and_inclusion` のコメントのとおり副露なし13枚は遅い): `34467s12z`(2向聴)と `28p12377s`(1向聴)、`melds_m=2`、`tegawari=true`・`backtrack=true`、M=0 と M=1。`u0` は既存の `lib.rs` のテストと同じ作り方(2m〜8m を除く各牌 4−h0)、抜き北なし。値表は**待ちごとに異なる決定的な正の値**とし、**(聴牌形の手牌, 待ち牌) だけから決まる式**で作る(例: `1000.0 + 100.0 * ((Σ_j j·hand[j] + 3·wait) % 7) as f64`。r=0・1 とも同じ値)。値表の添字は聴牌形・待ちの登録順で決まり、T=18 と T=k で同じ聴牌形の添字が一致するとは限らないため、添字ではなく手牌と待ちから値を決める。値表は各 `search` の結果ごとに、その聴牌形の並び(`SearchResult` の `tempai_hands`・`tempai_wait_counts`・`tempai_wait_tiles`)に沿ってこの式で作る。`max_draws=18` の `solve` の出力 `out[3+3(k−1) .. 3+3k]` が、`max_draws=k` で `search` し直した `solve` の `out[0..3]` と一致する(k=1・2・9・17・18。k=18 は同じ出力の `out[54..57]` と `out[0..3]` の一致。誤差 tenpai/win 1e-12、ev 1e-9)。合格: テストが通る。**red**: (1) `run_solve` で `dp[k]` の代わりに `dp[k−1]` を積む(1つずれ)と落ちる。(2) §8.1 の手順 3 で旧定義のまま落ちる
- [ ] **R-2 単調性(Rust)**: 新規テスト `i167_r2_per_turn_ev_monotone_and_bounded`。R-1 の T=18 の出力で、ev が k について単調非減少(誤差 1e-9)、各 k で `0 ≤ win ≤ tenpai ≤ 1`(誤差 1e-12)。合格: テストが通る。**red**: `run_solve` で perTurn を k の降順(`max_t..=1`)に積むと ev の単調性の検査で落ちる
- [ ] **R-3 既存テスト**: 既存の7件が期待値を変えずに通る(2件は §3.3 のとおり改名)。合格: `cargo test` が全件 ok、かつ `git diff main -- wasm/engine/src/lib.rs` のテスト部で、改名以外に期待値(数値・添字)の変更がない
- [ ] **N-1 issue-138 設計書の注記**: `git diff --numstat main -- docs/design/issue-138-engine.md` が `3	0	…`(追加3行・削除0行)で、`git diff main -- docs/design/issue-138-engine.md` の追加3行が §3.7・§5.3・§9 A-6 の各箇所にあり、いずれも `#167` と `docs/design/issue-167-per-remaining-ev.md` を含む。合格: 目視で確認できる
- [ ] **R-4 前進計算の削除**: `grep -rn "cur_mass\|next_mass\|rinshan_mass\|cum_win\|cum_ev\|前進計算\|forward_keeps" wasm/engine/src` が 0 件(`search.rs` の「前進」は向聴を進める打牌の意味なので対象外)

### E. エンジン(TS。前提: `npm run build:wasm`。`npx vitest run src/engine/engine.test.ts`)

- [ ] **E-1 A-6 の改訂**: `assertPerTurnValid` が §4.3 のとおり(tenpai・win の単調性の検査がなく、ev の単調非減少・`0 ≤ win ≤ tenpai ≤ 1`・`ev ≥ 0`・`perTurn[T−1]` と要約の一致を検査する)。合格: コードの目視と、テストが通ること。**red**(いずれも `compute.ts` の perTurn を詰める箇所を一時的に変える。`draw` は `t + 1` のまま値だけを壊す): (1) 2行目(t=1)の `ev` を「1行目の ev − 1」にすると、F31-A1(T=2・18。聴牌で1行目の ev が 1 点より十分大きい)が **ev の単調性の検査**で落ちる。(2) 最終行以外の `tenpai` を 0 にすると、`win > 0` の行がある F31-A1 が **`win ≤ tenpai` の検査**で落ちる(最終行は要約との一致の検査に当たらないよう残す)
- [ ] **E-2 等価性(TS)**: 新規テスト `167-E2: perTurn[k−1] は remainingDraws=k の要約と一致する(<手>・<構成>)`。**手×構成ごとに `it` を分ける**(重い組は k ごとに分けてもよい。#146 の分割の方針)。重い組には `it` に明示のタイムアウトを付けてよい(付けた値と実測の所要時間を製造報告に書く)。UI の構成をリテラルで書く: 概算 = `{ tegawari: true, backtrack: true, diffSlack: 0, oneShantenSlack: true }`、詳しく = `{ tegawari: true, backtrack: true, diffSlack: 1, oneShantenSlack: true }`(`engineOptionsOf` と同じ値)。入力と構成:
  - (a) F31-A3 の手 `1111m1111224p66s`(13枚1向聴)を概算で。s_ref=1 では `oneShantenSlack: true` により概算も実効 M=1 となり、詳しくと同じ計算になる(`compute.ts` の `options.oneShantenSlack && sRef === 1`)ので、詳しくは省く。実効 M=1 で維持の打牌が起きるので構成A に退化しない
  - (b) `BENCH_HANDS_14` の C-03(14枚1向聴、ポン1つ。候補に2向聴を含み s_ref=2)を概算で(issue-139 製造記録の実測で `Bt_M0_O` 中央値 約 1.3 s/回)
  - (c) `BENCH_HANDS` の S2-07(13枚2向聴、ポン2つ。軽い手)を概算・詳しくの両方で(s_ref=2 なので両者は別の計算。詳しくの検証はこの手で行う)
  - (d) 抜きドラ設定(`rule.north === 'nukidora'`)で見えていない北が1枚以上ある13枚1向聴(例: `BENCH_HANDS` の S1 のうち `nuki ≥ 1` のもの)を概算で
  - 各 `it` で `remainingDraws=18` の各候補の `perTurn[k−1]` が、同じ入力・同じ options で `remainingDraws=k` としたときの同じ打牌(`discard` で対応づける。13枚は1候補)の `tenpai`・`win`・`ev` と一致する(k=1・2・9・17・18、誤差 tenpai/win 1e-12・ev 1e-9)
  - 合格: テストが通る。各 `it` の所要時間を製造報告に書く。**red**: (1) `compute.ts` で perTurn の読み出しを1行ずらす(`tb = base + 3 + t * 3` を一時的に `base + 3 + Math.max(0, t − 1) * 3` にする。WASM の再ビルド不要)と全 `it` が落ちる。(2) §8.1 の手順 3 で旧定義のまま**各 `it` が**落ちる(落ちない `it` があれば、§8.1 の手順 1 に戻って入力を替える)
- [ ] **E-3 厳密解**: F31-A1・F31-A2・F31-A3 が期待値を変えずに通る。合格: テストが通り、`git diff main -- src/engine/engine.test.ts` でこの3つの期待式に変更がない
- [ ] **E-4 候補の順位が入れ替わる例**: 次の手順で見つけた実例をテストに固定する。
  1. (§8.1 の手順 1 の段階)`dp.rs` を変える前に、一時テスト(コミットしない)で `BENCH_HANDS_14`(C-01〜C-09)を概算の構成・`remainingDraws=18` で計算し、巡目 i=1..17(k=18−i)ごとに、各候補の `perTurn[k−1]` の ev・win(旧定義の値)と、`remainingDraws=k` の要約の ev・win(新定義の値)を記録する。一時テストは `src/ui/engine/chart-series.ts` の `rankCandidates` を import してよい(コミットしないため)
  2. 固定する (手, 巡目 i) と候補の組 (A, B) は、**新しい値で A の ev が B より 1 点以上大きく、旧の値で B の ev が A より 1 点以上大きい**組を選ぶ(どちらの側も同値の並べ方や浮動小数の誤差で決まらない)。旧/新の ev・win と並びを製造報告に書く
  3. `engine.test.ts` に `167-E4: 残り回数ごとの最適値で候補の順位が入れ替わる(<手の id>・巡目 i)` を追加する。検査内容: (i) `remainingDraws=18` の結果で `A.perTurn[k−1].ev − B.perTurn[k−1].ev ≥ 1`、(ii) その2候補の `perTurn[k−1]` が `remainingDraws=k` の結果の同じ打牌の要約と一致(E-2 と同じ誤差)。並べ替え関数の比較はしない(同値の扱いの差で落ちないため)。`src/ui/engine/chart-series.ts`(`rankCandidates`)は **import しない**(エンジン層のテストを UI 層に依存させない。§7 の grep のとおり `src/engine` は `src/ui` に依存していない)。旧の ev(A・B)はテストのコメントに実測値として残す
  4. 一時テストは削除する
  - 合格: 追加したテストが通り、製造報告に旧/新の値が書かれている。C-01〜C-09 に条件を満たす組が1つもなかった場合は、不合格とせず、その事実(各手・各巡目で条件を満たす組がなかったこと)を製造報告と PR 本文に書いて受け入れる(H-c で確定。この場合 `167-E4` は追加しない)【実挙動未確認】: 条件を満たす組が bench の手にあるかは未確認
  - **red**: (1) (i) の大小の検査が働くこと: テストの A と B を一時的に入れ替えると (i) で落ちる(この壊し方はテスト側の一時変更で、業務標準05 の「実装を壊す」の代わりに (i) の検査の有効性を確かめるもの。理由: 実装を壊す改変では (ii) が先に落ち、(i) を通らないため)。(2) §8.1 の手順 3 で旧定義のまま落ちる(旧の値では B が 1 点以上上なので (i) で落ちる。(ii) でも落ちうる)
- [ ] **E-5 エンジンのテスト全体**: `npx vitest run src/engine` が通る(`monte-carlo.test.ts` は `ENGINE_MC` 未設定で skip される)

### H. ヘルプ(`npx vitest run src/ui/screen/HelpScreen.test.tsx`)

- [ ] **H-1 文面**: `HelpScreen.tsx` の「確率・期待値」節が §6 の確定文面(§6.1 の差し替え・§6.2 の追加・§6.3 の削除)になっている。新規テスト `167-H1: 「確率・期待値」節に残り回数ごとの方針の説明があり、旧文面がない` が §6.4 の語句(含む・含まない)を検査する。V2-H1 からは `'18巡分のツモを見込んだ期待値最大の方針'` の検査だけを外す(他は残す)。合格: (1) テストが通る。(2) `grep -n "18巡分\|累積値\|方針は期待値が最大" src/ui/screen/HelpScreen.tsx` が 0 件。(3) `grep -rn "方針は期待値が最大" src` が 0 件。(4) `git diff main -- src/ui/screen/HelpScreen.test.tsx` で、V2-H1 などの既存の検査のうち削除した文に依存していたものがない(既存のテストはこの文を参照しておらず、項目数も数えていないので、外した検査は `'18巡分のツモを見込んだ期待値最大の方針'` だけであること)。**red**: (a) `HelpScreen.tsx` の1項目めを一時的に現行文面へ戻すと `167-H1` が落ちる。(b) 削除した項目を一時的に戻すと `167-H1` が「含まない」の検査で落ちる

### U. 画面・並行 Issue との両立(前提: `npm run build:wasm`)

- [ ] **U-1 変更しないテスト**: `git diff --stat main -- src/ui/screen/EngineScreen.test.tsx 'src/ui/engine/*.test.ts' 'src/ui/engine/*.test.tsx'` が空。合格: 出力なし、かつ `npx vitest run src/ui/engine src/ui/screen/EngineScreen.test.tsx` が通る
- [ ] **U-2 `statAt` のロジック不変**: `git diff main -- src/ui/engine/chart-series.ts` がコメント行の変更だけで、§3.3 の (1)〜(3) を含み、「1巡目が最大」が期待値だけに成り立つ書き方になっている。合格: 差分の `+`/`-` 行がすべてコメント(`//`・`*`・`/**`)で、目視で上の内容を確認できる

### Q. 品質ゲート(前提: `npm run build:wasm`)

- [ ] **Q-1**: `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` がすべてエラーなし
- [ ] **Q-2 ホームディレクトリ名**: リポジトリ全体(docs を含む)でホームディレクトリ名を grep し、ヒットを目視して本 Issue の差分に含まれないこと

### M・P・B. 重い試験と計測(負荷試験がない時間に行う)

main と本ブランチを比べる項目(P-1・B-1・B-2・E-4 の追認)は、**実装のコミットの後**、同じ worktree で `git status --porcelain` が空の状態から、次の順に行う。`wasm/engine/pkg` は Git 管理外なので、切り替えるたびに `npm run build:wasm` からやり直す。

1. `git switch --detach 5d37986`(main)→ `npm run build:wasm` → B-1・B-2 → P-1 → E-4 の追認 → 記録
2. `git switch feature/issue-167-per-remaining-ev` → `npm run build:wasm` → B-1・B-2 → P-1 → 記録

出力ファイル(`--out` の JSON 等)はリポジトリの外(作業用の一時ディレクトリ)に置き、計測後に `git status --porcelain` が空であることを確かめる(`dist/`・`dist-engine-bench/` は Git 管理外)。

所要時間の見込み(issue-138・issue-139 の製造記録の実測から積算。【実挙動未確認】): 1ブランチあたり、`build:wasm`・`build`・`build:engine-bench` で数分、P-1 の (4) 約1分・(5) 約1〜2分・(6) 約7分・(7) 約5分。2ブランチで計 30〜40 分程度。M-1 は別に要する。

- [ ] **E-4 の追認(検収担当、main 側)**: main で、一時テスト(コミットしない。実行後に削除)を作り、`167-E4` で固定した手・巡目 i・候補 A・B について、概算の構成・`remainingDraws=18` の `perTurn[k−1].ev` を求め、`B.ev − A.ev ≥ 1`(旧定義で B が上)であることと、その値がテストのコメントの旧の ev と一致することを確かめる。合格: 両方を確認でき、結果を検収記録に書く
- [ ] **M-1 MC 回帰**(本ブランチのみ): `npm run build:wasm` の後に `npm run test:engine-mc` を実行する。合格: `monte-carlo.test.ts` の 4 件が skip なしで passed、かつ `git diff --stat main -- src/engine/monte-carlo.harness.ts src/engine/monte-carlo.test.ts src/engine/monte-carlo.child.ts` が空
- [ ] **P-1 速度**: main と本ブランチのそれぞれで次を実行する。
  1. `npm run build:engine-bench`(`build:wasm` は上の順序で実行済み)
  2. ポートの空きを確かめる: `lsof -nP -iTCP:4317 -sTCP:LISTEN` と `lsof -nP -iTCP:9337 -sTCP:LISTEN` がともに空(9337 は `run-chrome.mjs` の CDP ポートで固定。埋まっていれば他者の計測中なので待つ)。4317 が埋まっているときは空きポート P を選び、以下の 4317 を P に、URL を `http://localhost:P/` に読み替える
  3. preview を自分で起動する: `npx vite preview --config vite.engine-bench.config.ts --port 4317 --strictPort`(バックグラウンドで起動)。`curl -s -o /dev/null -w '%{http_code}' http://localhost:4317/` が 200 になるまで待つ。200 にならない場合(preview が `dist-engine-bench` を配らない等【実挙動未確認】)は、計測を止めて統括へ報告する
  4. 13枚・概算: `node bench/engine/run-chrome.mjs http://localhost:4317/ --configs Bt_M0_O --hands S1,S2,S3 --draws 18 --runs 10 --run-timeout 1200000 --hand-budget 100000000 --out <一時ディレクトリ>/p1-<main|branch>-13-m0o.json`
  5. 14枚・概算(参考): `node bench/engine/run-chrome.mjs http://localhost:4317/ --configs Bt_M0_O --hands C --draws 18 --runs 3 --run-timeout 1200000 --hand-budget 100000000 --out <一時ディレクトリ>/p1-<main|branch>-14-m0o.json`
  6. 13枚・詳しく(参考。issue-138 D-1a に合わせ回数を絞る): `node bench/engine/run-chrome.mjs http://localhost:4317/ --configs Bt_M1 --hands S1,S2,S3 --draws 18 --runs 3 --run-timeout 1200000 --hand-budget 100000000 --out <一時ディレクトリ>/p1-<main|branch>-13-m1.json`
  7. 14枚・詳しく(参考。issue-139 E-1b に合わせ代表4手・1回): `node bench/engine/run-chrome.mjs http://localhost:4317/ --configs Bt_M1 --hands C-01,C-05,C-07,C-09 --draws 18 --runs 1 --run-timeout 1200000 --hand-budget 100000000 --out <一時ディレクトリ>/p1-<main|branch>-14-m1.json`
  8. 自分の preview をポート指定で止める: `kill $(lsof -nP -iTCP:4317 -sTCP:LISTEN -t)`(`--strictPort` により 4317 で待ち受けているのは自分の preview。`pkill` 等の一括終了はしない。業務標準01)。`lsof -nP -iTCP:4317 -sTCP:LISTEN` が空になったことを確かめる
  - 記録: 構成ごと・向聴ごとの `summary` の `medianOfMedians`・`worstSingle`・状態数を、main と本ブランチで並べて製造報告と PR 本文に書く
  - 合格: 上の (4)〜(7) を main・本ブランチの両方で完遂し、記録を並べて書いたこと。**速度の値では合否を付けない**(issue-138 §6・D-1 の扱い)
  - 停止の条件: 本ブランチの (4)(13枚・概算)で、向聴 1・2・3 のどれかの `medianOfMedians` が 1,000 ms を超えたら、マシンに他の負荷がないことを確かめて (4) だけを1回測り直す。それでも超えるなら、既定値・構成を自分で変えずに作業を止め、両方の測定値を添えて統括へ報告する(main の値が超えているかどうかに関係なく)
  - 報告の条件: 停止の条件に当たらないが、本ブランチのどれかの値が main より遅い場合は、記録したうえで原因の見立て(計測の揺れ・想定外の取り込み等)を製造報告・PR 本文に書く。これは合否に関係しない
- [ ] **B-1 初回 JS**: main と本ブランチのそれぞれで `npm run build` の後、業務標準09 の計測方法で測る。`grep -oE '<script type="module"[^>]*src="[^"]+"|<link rel="modulepreload"[^>]*href="[^"]+"' dist/index.html` で指す JS を列挙する。属性値は本番ビルドの base `/mj-3player-calc/` で始まる(例 `/mj-3player-calc/assets/index-<hash>.js`)ので、**先頭の `/mj-3player-calc/` を除いた `dist/assets/…` を** `gzip -9 -c dist/assets/<ファイル名> | wc -c` で測って合計する。基準値(main の実測)・実測値・増分(積算 +0 B の見込みとの差)を製造報告と PR 本文に書く。超過は不合格にしない。数 B の差があれば原因(遅延チャンクのハッシュ変化等)を確かめて書く
- [ ] **B-2 WASM と遅延チャンクのサイズ**: B-1 の各ビルドの直後に、`wc -c < wasm/engine/pkg/engine_bg.wasm` と `gzip -9 -c wasm/engine/pkg/engine_bg.wasm | wc -c`、および `dist/assets/HelpScreen-*.js` の `gzip -9 -c … | wc -c` を測り、main と本ブランチで並べて記録する(業務標準09 の「遅延読み込みのチャンクに影響する変更があるときは別に実測して記録する」による)

---

## 9. 範囲外の事項(申し送り)

- **18 回の値がスライダーに出ない件**: 巡目 1 = 残り 17 回の対応(`statAt`)のため、`remainingDraws=18` の要約(`CandidateStat.tenpai/win/ev` = 残り 18 回の値)は巡目スライダーのどこにも表示されない。**オーナーの判断(2026-11-30): 派生 Issue にせず、申し送りのみとして放置する予定。** 本 Issue でも `statAt` と対応は変えない
- 要約は 14 枚入力の候補の並び(`compute.ts` の `is14` の並べ替え)に引き続き使われる。画面の順位は `rankCandidates` が表示巡目の値で並べ直すので、本 Issue の変更でこの関係は変わらない

## 10. 後続への引き継ぎ

- `docs/design/issue-138-engine.md` §3.7 の「巡目別の表: 決めた方針のもとで状態分布を前進計算し…」、§5.3 の「後退DP(§3.3・3.4)と前進計算(§3.7)」、§9 A-6 の「各列が単調非減少」は本設計で置き換わる。H-d の確定により、製造担当が各箇所に注記を1行ずつ入れる(§3.3・N-1)
- `src/ui/engine/chart-series.test.ts` の U-7 のテスト名・コメントに残る「累積」「累積値」は、#187 との衝突を避けて本 Issue では変えない(§3.3)。#187 のマージ後、`src/ui/engine/` のテストを触る後続の Issue で「残り回数ごとの値」の表記に整理する
  - 追記(2026-11-30): #187(PR #189)のマージ後、本 PR の追加コミットで整理した(テスト名・コメントの表記だけ。expect は変えない。設計承認は省略)。オーナー原文「167の件はできたらPRで片付けてください。設計承認は省略し、テストが通ればそれでいいです。」
- 将来 `perTurn` を別の用途(例: 18 回方針の途中経過の表示)に使う場合は、本設計で前進計算を消したことに注意する。旧定義の値が要るなら、前進計算を復活させる必要がある
- ヘルプ文言は監修後の確定文面が正。以後この節を変える Issue は §6 の確定文面を出発点にする

## 11. 要ヒアリング事項(H-a〜H-d はすべて確定。2026-11-30)

- **H-a(ヘルプ文言の監修)**: **確定(2026-11-30)**。§6.1 は案のとおり、§6.2 は案1(案2は不採用)。原文「案1にします。H-bは重複するので削ってもいいです。」
- **H-b(既存項目の扱い)**: **確定(2026-11-30。設計案の「残す」から変更)**。既存の項目「方針は期待値が最大になる打ち方です。条件を変えると、和了率・聴牌率が下がることがあります。」を削除する(§6.3)。原文は H-a と同じ
- **H-c(入れ替わり例が見つからない場合)**: **確定(2026-11-30)**。(1) 事実を記録して受け入れる(E-4 の合格条件に反映)。オーナー原文「残りは推奨通りでお願いします。」
- **H-d(issue-138 設計書への注記)**: **確定(2026-11-30)**。`docs/design/issue-138-engine.md` の §3.7・§5.3・§9 A-6 に「#167 で置き換え(`docs/design/issue-167-per-remaining-ev.md`)」の注記を1行ずつ入れる。製造の範囲に含める(§3.3・N-1)。オーナー原文「残りは推奨通りでお願いします。」
