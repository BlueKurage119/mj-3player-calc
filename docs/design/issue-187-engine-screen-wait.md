# Issue #187 設計書: 計算画面のテスト(F32-U4a〜c ほか)の `waitFor` の期限の明示

- 状態: 設計完了(設計承認: オーナー、2026-11-30。製造は mj3calc-builder(Sonnet))
- 改訂: 第3版(第2版で §7 Q-A のオーナー回答(2026-11-30、A案)を反映。第3版で独立レビューの指摘 P1-1〜P1-3・P2-1〜P2-7・P3-1・P3-2 を反映)
- 設計担当モデル: Claude Opus 5.5
- 対象ブランチ: `fix/issue-187-engine-screen-wait`(起点 `origin/main` 5d37986)
- Issue記号: `I187`。既存テストの名前(`F32-U4a` など)は変えない

## 1. 参照資料と確定事項

### 1.1 参照資料

| 資料 | 読み取ったこと |
| --- | --- |
| Issue #187 | 高負荷時に F32-U4a〜c が `mountScreen` の既定 1000 ms の `waitFor` で失敗する。PR #186 の AC7 で発生(ロードアベレージ 141〜240)。**製造時の1回目の `npm test`(ロードアベレージ 67)でも F32-U4a が1回失敗**。単独 20 回では失敗なし |
| PR #186 本文(AC7 の注記・申し送り) | 2回目(ロードアベレージ 141〜167)で F32-U4a が 4/9 本失敗(`expected null not to be null`)。172-T5 と同じく期限を明示する対策が考えられる |
| `docs/design/issue-146-flaky-tests.md` §1.4 M6・M8、§3.6、§4、§6 | 172-T5 は期限を 30 秒にしても通らず、原因は `Suspense` の再利用だった。負荷の手順(`yes` をコア数の3倍)と AC の書き方 |
| `src/ui/screen/EngineScreen.test.tsx` | `waitFor(` が 13 か所(203・483・528・573・685・703・753・770・805・853・868・880・909 行)。`it(` が 12 件。どれも期限を指定していない(`waitFor` 既定 1000 ms、テスト既定 5000 ms)。`expect(` は 93。`mountScreen` の `waitFor` は `.engine-screen__run` が DOM に出るのを待つ |
| `src/ui/screen/EngineScreen.tsx` 35・47 行、`src/ui/engine/EngineView.tsx` 169 行、`src/ui/calc/use-result.ts` 18〜34 行 | `.engine-screen__run` は `EngineView` の `props.available` が true のときだけ描画される。`available` は `useResult()` の結果が `ok` になって向聴数が決まってから true になる。`useResult` は `useEffect` の中で `import('./compute')` を動的に読み込み、読み込みが終わるまで結果を出さない(モジュールは一度読めば以後は再利用される) |
| `src/ui/app-scroll.test.tsx` | 期限の明示の既存の形: 定数 `LAZY_TIMEOUT_MS = 10_000`(直前に理由のコメント)を `{ timeout: 定数 }` で渡し、`it` の第3引数に `30_000`。整形後の `waitFor` は 89〜94 行の複数行の形 |
| `src/ui/app-suspense-key.test.tsx` | 定数 `WAIT_TIMEOUT_MS = 10_000`(直前のコメントなし)を `{ timeout: 定数 }` で渡し、`it` の第3引数に `30_000` |
| `vite.config.ts` の `test`、`src/test/yield-after-each.ts` | `setupFiles` は各テスト後に 20 ms 待つだけ。期限の設定はない |
| `docs/rules/05-verification-protocol.md` | red の確認と対照実験を先に行う |
| `docs/rules/01-dev-workflow-protocol.md` 83〜84 行 | 一括終了(`pkill` 等)は禁止し、自分が起動したものだけを止める |

### 1.2 ヒアリング済み確定事項(前提。再検討しない)

オーナー回答 2026-11-30「#187はすべて推奨通りでお願いします。」:

1. **Q1=A**: 対象は `EngineScreen.test.tsx` の `waitFor` 13 か所すべて(`mountScreen` 内の1か所と本体の12か所)。ほかのファイルと製品コードは変えない。
2. **Q2=A**: 172-T5 と同じ形。ファイル内に定数を置き、直前に理由(Issue #187)をコメントで書く。全 `waitFor` に `{ timeout: 定数 }` を渡す。`waitFor` を含むテスト(12 件すべて)の `it` の第3引数に期限を付ける。共通の補助関数は作らない。値は負荷下の実測で決める。
3. **Q3=A**: 設計の段階で負荷下の所要を測り、期限を延ばせば通ることを確かめてから値を決める。
4. **Q4=A**: 受け入れ条件は、対象ファイルだけをコア数の3倍の負荷で N 回流して全部通ること、対照実験として期限を既定に戻すと同じ負荷で落ちること(05 号の red)、負荷なしの `npm test` 1回。各回の開始時・終了時に `uptime` を記録する。負荷をかける前の1分平均が 30 を超えていたら 30 以下まで待つ。負荷をかける前に首席に知らせる。

統括の追加要件(2026-11-30):

5. **検収の並列運用**: 各 AC に「担当: 測定 / 検収」を付ける。測定担当の項目にはログの出力先と、確かめ直すための grep の要点を書く。コードを一時的に書き換える実験は測定と同時に行わない。長い出力はファイルに書き、grep した要点だけを読む。

オーナー回答 2026-11-30「#187のQ-AはA案で結構です。」:

6. **Q-A=A(red の形)**: red は「定数を 100 ms にすると負荷なしで F32-U4a が落ちる」(AC6-2)とする。既定の期限に戻した負荷下の実行(AC6-3)は記録だけにし、合否に入れない。追加の負荷(3倍を超えるもの)はかけない。

統括の決定(独立レビュー P1-2 への対応、2026-11-30):

7. **首席への連絡の方式**: 統括が測定担当を呼ぶ直前に、首席に「#187 の測定(負荷なしの `npm test` → `yes` 36 本で約 11 分 → 一時改変の実験)を始める」と知らせて了承を得る。測定担当は自分では連絡しない(連絡の手段を持たず、途中で止めて再開すると文脈を失うため)。測定担当は各負荷の前に、ロードアベレージの条件(§4.1)だけを守る。

### 1.3 実測(設計担当が実行。すべて終了後に戻した)

環境: macOS、12 コア(`sysctl -n hw.ncpu` → 12)、Node v24.20.0、vitest 3.2.7、`origin/main` 5d37986。

方法: `EngineScreen.test.tsx` の写し(同じディレクトリの一時ファイル)で、`render` と `waitFor` を包む関数に差し替え、各呼び出しの所要(ms)・成否・テスト名を `$TMPDIR` の JSONL に記録した。環境変数で全 `waitFor` の期限を上書きできるようにした(未指定なら元のまま)。写しは測定後に削除した。負荷は `yes > /dev/null` を 36 本(コア数の3倍)。測定前の `uptime` の1分平均は 2.33(30 以下)。

**M1. 最初のテストだけが重い(原因の確認)**

| 条件 | ロードアベレージ(1分) | 先頭テストの `render` / `mountScreen` の `waitFor`(ms) | 2件目以降の `mountScreen` の `waitFor`(ms) | 結果 |
| --- | --- | --- | --- | --- |
| 負荷なし、既定の期限 ×3 | 1.6〜2.9 | 69 / 190、69 / 186、55 / 152(1〜3回目) | 7〜20 | 3/3 通過 |
| 3倍負荷、既定の期限 ×5 | 38〜47 | 189〜244 / 322〜458 | 6〜125 | **5/5 通過** |
| 3倍負荷、`waitFor` 30000 ms・テスト 120000 ms ×5 | 47〜52 | 260〜410 / 323〜614 | 5〜123 | 5/5 通過 |
| 3倍負荷、`-t "F32-U4b:"` だけ ×3 | 52〜54 | F32-U4b が 233〜285 / 340〜480 | — | 3/3 通過 |
| 3倍負荷、`-t "F32-U10e:"` だけ ×3 | 54 | F32-U10e が 243〜328 / 312〜361 | — | 3/3 通過 |
| 3倍負荷 + `npx vitest run`(全ファイル)×2 | 45〜68 | 338〜478 / 553〜665 | 7〜174 | 2/2 通過 |

- **先頭のテストだけが、`render` と `mountScreen` の `waitFor` に数百 ms を要する。** 2件目以降は 1 桁〜百数十 ms。`-t` で F32-U4b・F32-U10e を単独で流すと、そのテストが同じだけ重くなる。したがって費用はテストの中身ではなく、**ファイル内で最初の描画にかかる初期化**である。統括の推測と一致する。
- `mountScreen` の `waitFor` が待つ `.engine-screen__run` は、`useResult` の `import('./compute')` が終わって `available` が true になってから描画される(§1.1)。この動的 import はファイル内で最初の1回だけ実際に読み込まれる。したがって先頭テストの `waitFor` には、`EngineScreen`(と Material Web の要素)の最初の描画に加えて、`compute` の読み込みの費用が入る。**両者の内訳は測っていない**。
- 本体の 12 か所の `waitFor` は、最大 193 ms(F32-U4b、3倍負荷)。期限に近づいたものはない。
- 所要の2つの物差し(混同しない):
  - **テスト・ファイルの所要**(vitest が報告する `(12 tests) NNNNms` とテストごとの ms): 先頭テストは最大 1908 ms、ファイル全体は 3.4〜5.1 秒(3倍負荷)。
  - **1回の実行の経過時間**(`npx vitest run` の起動・変換・環境の準備を含む壁時計の時間): 負荷なしで約 3〜4 秒(`Duration 2.93s〜3.68s`)、3倍負荷で 1回あたり約 20〜40 秒(`uptime` の時刻の差から推定)。AC の所要の目安はこちらで書く。

**M2. 3倍の負荷では、既定の期限でも落ちない**

- 3倍負荷(ロードアベレージ 38〜68)では、既定の期限のままでも計 7 本すべて通った(M1 の表)。
- 所要は負荷とともに伸びる(負荷なし 152〜190 ms → 3倍負荷 322〜458 ms → 3倍負荷 + 全ファイル 553〜665 ms)。
- 一方、Issue の記録では、ロードアベレージ 67 の `npm test` で F32-U4a が 1000 ms を超えて失敗している。同じ程度の負荷で、設計中の最大 665 ms と 1000 ms 超の両方が出ており、**同じロードアベレージでも所要のばらつきが大きい**(負荷の中身・同時に走るテストファイルによる)。
- 失敗が出る負荷(5倍・10倍の `yes`)での測定は、実行の許可が下りず行っていない。**期限を延ばすと「発生時の負荷で」通ることは実挙動未確認**である。3倍負荷で延ばした期限が通ること(5/5)は確かめた。

**M3. 期限の上書きが効くこと(red の材料)**

- 負荷なしで全 `waitFor` の期限を 100 ms にすると、F32-U4a だけが `mountScreen` の `waitFor`(所要 109 ms で打ち切り)で失敗した。表示は `AssertionError: expected null not to be null`、`Tests  1 failed | 11 passed (12)`。発生時と同じ失敗の形である。

### 1.4 設計判断と根拠

| 判断 | 根拠 |
| --- | --- |
| `waitFor` の期限は `10_000` ms | M1・M2: 先頭の `waitFor` は負荷なしで 152〜190 ms、ロードアベレージ 68 まで最大 665 ms。ただし Issue の記録ではロードアベレージ 67 で 1000 ms を超えており、同じ負荷で 1.5 倍以上の上振れがありうる。発生時の 141〜240 で何 ms かかるかは測れていない。設計中の最大値を負荷に比例させると負荷 240 で約 2.3 秒、上振れ(1000 ms 超 / 665 ms ≒ 1.5 倍以上)を掛けると約 3.5 秒以上になる(どちらも推定)。10 秒はこの推定に対して約 3 倍の余裕であり、上振れがこれより大きければ足りなくなりうる(§6)。172-T5・I146-K1 の既存の値と揃う |
| `it` の期限は `30_000` ms(全 12 件) | M1: 先頭テストの所要は最大 1908 ms(ロードアベレージ 68)。発生時の負荷では既定の 5000 ms に近づきうる。`waitFor` の期限(10 秒)より長くないと、`waitFor` が待ち切る前にテストが打ち切られる。172-T5・I146-K1 と揃う |
| 13 か所すべてに同じ定数を渡す | 確定事項 1・2。本体の 12 か所は実測では余裕があるが(最大 193 ms)、どのテストが先頭に来ても初期化の費用を負う(M1 の `-t` の結果) |
| 原因(初期化の費用)を断つ対策は採らない | 確定事項 1(製品コード・ほかのファイルは変えない)。初期化を `beforeAll` で先に済ませる案は範囲外とし、§5 に申し送る |

## 2. 外部事実の確認記録

| # | 事実 | 実行したコマンドと結果 | 状態 |
| --- | --- | --- | --- |
| E1 | コア数 12、Node・vitest の版 | `sysctl -n hw.ncpu` → 12。`node -v` → v24.20.0。`npx vitest --version` → vitest/3.2.7 | 確認済み |
| E2 | `@testing-library/react` の `waitFor(cb, { timeout })` で期限を上書きできる | M3(100 ms で 109 ms 時点で失敗)。M1 の 30000 ms の5回が通過 | 確認済み |
| E3 | vitest の `it(name, fn, timeout)` の第3引数 | 既存の `app-scroll.test.tsx` 143 行・`app-suspense-key.test.tsx` 170 行が `}, 30_000);`(PR #186 でマージ済み・通過)。本 Issue の設計中には直接は試していない(M1 では `--testTimeout` で代用) | 既存コードで確認 |
| E4 | `sysctl -n vm.loadavg` の2番目の値が1分平均 | 設計中に `sysctl -n vm.loadavg \| awk '{print $2}'` で 26.63 を得て、同時刻の `uptime` の1分平均 26.63 と一致 | 確認済み |
| E5 | AC3-6 の正規化の比較と、AC6-3 の一時改変のコマンド | `origin/main` のファイルに §3 の変更を模した写し(`$TMPDIR` に作成、削除済み)で、AC3-6 の `norm` の比較が一致し、写しの `expect(view` を書き換えると不一致になった。AC6-3 の `perl` で `timeout: WAIT_TIMEOUT_MS` が 0 件、`WAIT_TIMEOUT_MS` が 1 件(定数の行)になった。AC3-2 の `awk` が `OK` を出した。Biome の整形後の実物では未実行 | 模擬で確認 |

## 3. 変更対象と仕様

### 3.1 変更ファイル

| ファイル | 種別 | 内容 |
| --- | --- | --- |
| `src/ui/screen/EngineScreen.test.tsx` | 修正 | 定数の追加、13 か所の `waitFor` に期限、12 件の `it` に期限 |

ほかのファイル(製品コード・設定・ほかのテスト)は変えない。

### 3.2 定数

`mountScreen` の定義より前(`mustQuery` の後など、トップレベル)に置く。

```ts
// 負荷時はファイル内で最初の描画の初期化に 1 秒以上かかることがある(Issue #187)ため、waitFor の期限を明示する
const WAIT_TIMEOUT_MS = 10_000;
```

コメントは定数の直前の、行頭が `//` の連続した行とし、そのどこかに `Issue #187` を含める。文言は製造担当が整えてよい。

### 3.3 `waitFor` と `it`

- 13 か所の `waitFor(コールバック)` を `waitFor(コールバック, { timeout: WAIT_TIMEOUT_MS })` にする。コールバックの中身は変えない。改行は Biome の整形に従う(`app-scroll.test.tsx` 89〜94 行の形になる)。
- 12 件の `it(名前, async () => { … });` の閉じを `}, 30_000);` にする。
- テスト名・手順・期待値・`act` の書き方・補助関数(`createFakeClientHarness`・`TestEngineHost`・`mountScreen` の引数と戻り値)は変えない。

## 4. 受け入れ条件

### 4.1 共通の前提

- コマンドは worktree のルートで実行する。比較の基準は `origin/main`(5d37986。`git fetch origin` の後)。`P=src/ui/screen/EngineScreen.test.tsx` とする。
- **ログの置き場所**: `LOGDIR="${TMPDIR:-/tmp}/i187"` に固定する(`mkdir -p "$LOGDIR"`)。ファイル名は `$LOGDIR/AC<番号>-<n>.log`。測定担当は、実際に使った `LOGDIR` の値を報告に書く。ロードアベレージを待ったときの時刻と値、自分が起動した `yes` の PID の停止の確認、各手順の後の `git diff --stat` も、`$LOGDIR/AC<番号>-env.log` に書き出す。
- 長い出力は画面に出さず、ファイルに書いてから grep した要点だけを読む。**grep の前に ANSI の色を除く**。テストは `NO_COLOR=1` を付けて実行し、念のため確かめ直しの grep は `sed 's/\x1b\[[0-9;]*m//g' <ログ> | grep …` の形で行う。
- **担当と実行の順序**:
  - 「測定」は測定担当(負荷試験・繰り返しの実行・ログの保存。合否は判断しない)、「検収」は検収担当(差分の確認・すぐ終わる条件・測定ログの確かめ直し・全項目の合否)。
  - 測定担当は **AC4 → AC5 → AC6** の順に、前の項目が終わってから次を始める。AC4 と AC5 の負荷を重ねない。AC6 の一時改変は AC5 の負荷を止めてから行う。AC6 の最後に作業ツリーを戻し、`git diff --stat` が空であることを確かめてから、完了を報告する(以下「測定担当の完了報告」)。
  - 検収担当の項目は、次の2つに分ける。
    - **(a) 測定と並行してよい項目(読み取り専用)**: AC1、AC3-1〜AC3-4・AC3-6。`git show`・`git diff origin/main...HEAD` だけを使い、作業ツリーのファイルを読まない。テスト・lint を実行しない。
    - **(b) 測定担当の完了報告を受けてから行う項目**: AC2、AC3-5、AC4〜AC6 の確かめ直し、AC7。作業ツリーを読む・テストを実行する・CPU を使う項目であり、AC6 の一時改変や AC4・AC5 の測定とぶつかるため。
- **首席への連絡**(確定事項 7): 統括が、測定担当を呼ぶ直前に首席へ知らせて了承を得る。測定担当・検収担当は自分では連絡しない。所要の目安: AC4 は負荷なしの `npm test` 1回(数分)、AC5 は約 6 分(待機 60 秒 + 10 回 × 約 30 秒)、AC6-3 は約 4 分(待機 60 秒 + 5 回 × 約 30 秒)。負荷をかけるのは AC5 と AC6-3 の計約 10〜11 分、全体で約 15 分。
- **負荷の前の確認**(AC4・AC5・AC6-3 の前に毎回): `uptime` を `$LOGDIR/AC<番号>-env.log` に書き、1分平均(`sysctl -n vm.loadavg | awk '{print $2}'`)が 30 以下であることを確かめる。30 を超えていたら 15 秒ごとに確かめて(各時刻と値を同じログに書く)、30 以下になるまで待つ。**待つのは最大 30 分**とし、超えたら負荷をかけずにその項目以降を中断し、ログとともに統括に報告する(不合格ではなく保留)。
- **負荷のかけ方と止め方**(自分が起動したものだけを止める。01 号): 同じシェルの中で、サブシェルを使わずに起動して PID を控える。`pkill` は使わない。

  ```sh
  PIDS=()
  trap 'kill "${PIDS[@]}" 2>/dev/null' EXIT
  N=$(( $(sysctl -n hw.ncpu) * 3 ))
  for i in $(seq 1 $N); do yes </dev/null >/dev/null 2>&1 & PIDS+=($!); done
  echo "started ${#PIDS[@]}: ${PIDS[*]}" >> "$LOGDIR/AC<番号>-env.log"
  sleep 60
  # … 実行 …
  kill "${PIDS[@]}"; sleep 1
  if ps -p "$(IFS=,; echo "${PIDS[*]}")" > /dev/null; then echo "alive"; else echo "all stopped"; fi >> "$LOGDIR/AC<番号>-env.log"
  ```

  停止の確認は、`ps -p <控えた PID の一覧>` が何も返さない(終了コード 1)ことで行い、`all stopped` を `env.log` に残す。生きている PID があれば、その PID だけを再度 `kill` する。
- 1回の実行の記録の形(AC4〜AC6 で共通):

  ```sh
  { echo "start $(uptime)"; NO_COLOR=1 <コマンド>; echo "rc=$?"; echo "end $(uptime)"; } > "$LOGDIR/AC<番号>-<n>.log" 2>&1
  ```

### 4.2 項目

- **I187-AC1(変更範囲)** 担当: 検収(a)
  1. `git diff --name-only origin/main...HEAD` が `src/ui/screen/EngineScreen.test.tsx` と `docs/design/issue-187-engine-screen-wait.md` だけであること。
  2. `git diff origin/main...HEAD -- $P` を目視し、変更が §3.2 の定数とコメント、§3.3 の期限の追加と、それに伴う整形(改行)だけであること。テスト名・期待値・手順に変更がないこと。
- **I187-AC2(静的検査)** 担当: 検収(b)。`npm run lint`・`npm run typecheck`・`npm run format:check` がすべて終了コード 0。
- **I187-AC3(期限の網羅と、ほかに変更がないこと)** 担当: 検収。3-1〜3-4・3-6 は(a)、3-5 は(b)。3-1〜3-4 は `git show HEAD:$P` の出力に対して数える。
  1. `grep -c "waitFor("` が 13 で、`grep -c "timeout: WAIT_TIMEOUT_MS"` が 13。
  2. `grep -c "^const WAIT_TIMEOUT_MS = 10_000;"` が 1。定数の直前の連続したコメント行のどこかに `Issue #187` があること:

     ```sh
     git show HEAD:$P | awk '/^const WAIT_TIMEOUT_MS = /{for(i=NR-1;i>0&&l[i]~/^\/\//;i--) if(l[i]~/Issue #187/) f=1} {l[NR]=$0} END{print f?"OK":"NG"}'
     ```

     が `OK` を出すこと。
  3. `grep -cE "^  it\("` が 12 で、`grep -c "^  }, 30_000);"` が 12。
  4. `grep -c "expect("` が 93(`origin/main` と同じ)。
  5. `NO_COLOR=1 npx vitest run $P > "$LOGDIR/AC3-5.log" 2>&1` が終了コード 0 で、ログに `Tests  12 passed (12)` を含むこと。
  6. 追加した要素と空白・改行を除くと `origin/main` と完全に一致すること:

     ```sh
     norm() { awk '/^\/\//{buf=buf $0 "\n"; next} /^const WAIT_TIMEOUT_MS = /{buf=""; next} {printf "%s", buf; buf=""; print} END{printf "%s", buf}' \
       | tr -d ' \t\n' | sed -e 's/,{timeout:WAIT_TIMEOUT_MS}//g' -e 's/},30_000);/});/g'; }
     cmp <(git show origin/main:$P | norm) <(git show HEAD:$P | norm) && echo SAME
     ```

     が `SAME` を出すこと(`norm` は、定数の行とその直前の行頭 `//` のコメント、`,{timeout:WAIT_TIMEOUT_MS}`、`it` の `,30_000` を取り除き、空白・タブ・改行を消す)。
- **I187-AC4(負荷なしの `npm test`)** 担当: 測定。確かめ直しは検収(b)
  - 実行: 負荷をかける前に、§4.1 の負荷の前の確認(1分平均 30 以下)をしてから、§4.1 の記録の形で `npm test` を1回(`$LOGDIR/AC4-1.log`)。実行中は、測定担当・検収担当ともにほかのテスト・lint・ビルドを実行しない。
  - 確かめ直し: `sed 's/\x1b\[[0-9;]*m//g' "$LOGDIR/AC4-1.log"` に対して、`grep -c "^rc=0$"` が 1、`grep -c "Test Files"` が 2(前段・後段)、`grep -cE "FAIL|Unhandled Error|Timeout calling"` が 0。`start`・`end` の行の `uptime` を記録に写す。
  - `Timeout calling` だけが出た場合(`FAIL`・`Unhandled Error` はない)は、同じ条件でもう1回だけ実行する(`$LOGDIR/AC4-2.log`)。再実行が上の条件を満たせば合格とし、両方のログの要点を報告に残す。再実行でも `Timeout calling` が出たら、保留として統括へ上げる。`FAIL` または `Unhandled Error` が出た場合は不合格。
- **I187-AC5(3倍負荷で 10 回)** 担当: 測定。確かめ直しは検収(b)
  - 実行: §4.1 の負荷の前の確認をしてから負荷をかけ、`npx vitest run $P` を 10 回続けて実行する(`$LOGDIR/AC5-1.log`〜`AC5-10.log`)。10 回の後に負荷を止め、停止の確認を `AC5-env.log` に残す。
  - 確かめ直し:

    ```sh
    for n in $(seq 1 10); do f="$LOGDIR/AC5-$n.log"; c=$(sed 's/\x1b\[[0-9;]*m//g' "$f"); \
      echo "$n $(grep -c '^rc=0$' <<<"$c") $(grep -c 'Tests  12 passed (12)' <<<"$c")"; done
    ```

    が 10 行とも `<n> 1 1` であること。`grep -h "^start\|^end" "$LOGDIR"/AC5-*.log` から1分平均の最小・最大を報告に書く。`grep -c "all stopped" "$LOGDIR/AC5-env.log"` が 1 であること(自分が起動した PID がすべて終わっている)。
  - 1回でも失敗した場合は不合格とし、失敗したテスト名と、`waitFor` の失敗か `Test timed out` かを報告に書く。
- **I187-AC6(対照実験と red)** 担当: 測定。確かめ直しは検収(b)。**AC5 の負荷を止めてから**始める。1→2→3 の順に1つずつ行い、各改変は次へ進む前に `git checkout -- $P` で戻し、`git diff --stat` の出力(空であること)を `AC6-env.log` に書く。
  1. 対照: 定数の行の直前に `// 対照実験` を1行挿入し、負荷なしで `npx vitest run $P` を1回(`$LOGDIR/AC6-1.log`)。
     - 確かめ直し: 色を除いたログで `grep -c "^rc=0$"` が 1、`grep -c "Tests  12 passed (12)"` が 1。
  2. red(期限の配線。確定事項 6): `const WAIT_TIMEOUT_MS = 10_000;` を一時的に `const WAIT_TIMEOUT_MS = 100;` にし(`grep -c "^const WAIT_TIMEOUT_MS = 100;" $P` が 1 を確かめる)、負荷なしで同じコマンドを1回(`$LOGDIR/AC6-2.log`)。
     - 確かめ直し: 色を除いたログで `grep -c "^rc=1$"` が 1、`grep -E "FAIL .*F32-U4a:"` が1行以上、`grep -c "expected null not to be null"` が 1 以上、`grep -c "Tests  1 failed | 11 passed (12)"` が 1(設計中の実測 M3 と同じ)。
  3. 既定の期限に戻した負荷下の記録(確定事項 6。合否に入れない): `waitFor` の 13 か所の第2引数 `{ timeout: WAIT_TIMEOUT_MS }` を、前の `,` と改行ごと一時的に削る。整形後の複数行の形(`app-scroll.test.tsx` 89〜94 行と同じ)を前提に、次で行う。`it` の `30_000` は残す。

     ```sh
     perl -0pi -e 's/,\s*\{ timeout: WAIT_TIMEOUT_MS \}//g' $P
     grep -c "timeout: WAIT_TIMEOUT_MS" $P   # 0 であること
     grep -c "WAIT_TIMEOUT_MS" $P            # 1 であること(定数の行だけが残る)
     ```

     §4.1 の負荷の前の確認をしてから3倍負荷をかけ、同じコマンドを 5 回(`$LOGDIR/AC6-3-1.log`〜`AC6-3-5.log`)。負荷を止め、停止の確認を `AC6-env.log` に残す。
     - 確かめ直し: 各回の `grep -c "^rc=0$"`(1 か 0)と、失敗した回の `grep -E "FAIL "` の行のテスト名を記録する。**設計中の実測(M2)では3倍の負荷で既定の期限でも通ったため、この項目は記録のみとし、合否に入れない**(確定事項 6)。
  4. 最後に `git checkout -- $P` で戻し、`git diff --stat` が空であることを `AC6-env.log` に書いてから、測定担当の完了報告とする。
- **I187-AC7(後始末)** 担当: 検収(b)。`grep -c "all stopped"` が `AC5-env.log` で 1、`AC6-env.log` で 1(測定担当が起動した PID がすべて終わっている)。`git diff --stat` が空。`git status --porcelain` が空(製造のコミット後の状態)。`$LOGDIR` は報告の後に検収担当が削除してよい(要点は PR 本文に残す)。

## 5. 後続Issueへの引き継ぎ

- **ファイル内で最初の描画の費用**: `EngineScreen.test.tsx` では、先頭のテストだけが `render` と最初の `waitFor` に数百 ms を要する(負荷なし約 210〜260 ms、3倍負荷で最大 1.1 秒)。中身は最初の描画と `compute` の動的 import(内訳は未測定)。`useResult` を使うほかの happy-dom の画面テストでも同じ構造がありうる。新しい画面テストで描画を待つ `waitFor` には、期限を明示する(172-T5・I146-K1・本 Issue の形)。
- 根本の対策(`beforeAll` で一度描画する、`compute` を先に読み込む等)は本 Issue の範囲外(確定事項 1)。必要なら別 Issue とする。

## 6. 残留リスク・実挙動未確認

- **発生時の負荷(ロードアベレージ 141〜240)での通過は実挙動未確認**(M2)。期限の値は、ロードアベレージ 68 までの実測と、負荷 67 で 1000 ms を超えた Issue の記録から見積もった(§1.4)。同じ負荷でのばらつきが見積もりより大きければ、10 秒でも足りなくなりうる。AC5 の3倍負荷は、修正前でも通る強さである(M2)。したがって AC5 は「期限を延ばしたことで壊れていない」ことの確認にとどまり、「発生時の負荷で直った」ことの証明にはならない。
- AC6-3 は3倍負荷では落ちない見込みで、05 号の red(修正を外すと落ちる)を負荷で示すことはできない。この形で red を AC6-2 とすることは確定事項 6(Q-A=A)で決まった。
- **AC6-2 の red で確かめられるのは、先頭テストの `mountScreen` の `waitFor` の1か所だけ**である(期限 100 ms で落ちるのはそこだけ。M3)。本体の 12 か所の `{ timeout: WAIT_TIMEOUT_MS }` と、`it` の 12 件の `30_000` が渡っていることは、静的な確認(AC1・AC3-1・AC3-3・AC3-6)に頼る。
- 本体の 12 か所の `waitFor` に期限を付けても、実測では効果のある場面がない(最大 193 ms)。確定事項 1 に従って付ける。
- AC4 は負荷なしの単独実行で、PR #186 の申し送り(3並列で `onTaskUpdate` のタイムアウトが再発しうる)の条件とは違う。それでも `Timeout calling` が出た場合は、AC4 の定めに従い1回だけ再実行し、再実行でも出たら保留として統括へ上げる(本 Issue の変更が原因かどうかは、その時点で統括が判断する)。
- AC3-6 の `norm` と AC6-3 の `perl` は、模擬の写しで確かめた(E5)。Biome の整形後の実物では未実行。実物で `SAME` が出ない、または `grep -c "timeout: WAIT_TIMEOUT_MS"` が 0 にならない場合は、差分を目視して原因(整形の形の違い)を報告する。

## 7. 要ヒアリング事項

なし(Q-A は 2026-11-30 のオーナー回答で確定。§1.2 の確定事項 6)。
