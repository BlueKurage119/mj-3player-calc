# Issue #188 設計書: engine.test の F31-A5d-ref-28p12377s を子プロセスで計算する

- 対象Issue: #188「engine.test の F31-A5d-ref-28p12377s が3並列で上限30秒に近い」
- 状態: 設計完了(設計承認待ち)
- 改訂: 第4版(第4版で AC5 の合格基準をオーナー判断(2026-12-03)により改訂。第2版で Q1〜Q3 のオーナー回答を §1.2 に反映。第3版で独立レビュー(AGY Neon)の指摘 #1〜#12 を反映)
- 設計担当モデル: Claude Opus 5.5

## 1. 参照資料と確定事項

### 1.1 参照資料

- `gh issue view 188`(事象: #146 検収 AC7 の3並列で 28.5 s、外部負荷が重なった回は 54.2 s で vitest worker の `onTaskUpdate` がタイムアウト)
- [issue-146-flaky-tests.md](issue-146-flaky-tests.md) §3.3(F31-A5d の分割)・§3.4(`monte-carlo.*` の子プロセス方式)・§4 I146-AC6〜AC8・§6
- `src/engine/engine.test.ts`(`assertPerTurnValid` 96 行付近、`twoMeldInput` 464〜472 行、`expectMatchesReference` 474〜495 行、`a5dCases` のループ 530〜579 行)
- `src/engine/monte-carlo.test.ts`(`runInChild`)・`src/engine/monte-carlo.child.ts`・`src/engine/monte-carlo.harness.ts`
- `src/engine/reference.test-util.ts`(`computeReference`)・`src/engine/types.ts`(`EngineResponse`)
- `vitest.config.ts`・`tsconfig.app.json`・`package.json`

### 1.2 ヒアリング済み確定事項(オーナー承認 2026-12-03。再検討しない)

1. 方式: #146 §3.4 と同じく、vite-node の子プロセスで重い同期計算を行い、vitest 側は結果を受けて検証する。
2. 範囲: `F31-A5d-ref-28p12377s` の1本だけ。`F31-A5d-ref-34467s12z`・`F31-A5d-reach-*`・F31-A4 系・F31-A5 は変更しない。
3. 検証内容(`expectMatchesReference` の 1e-9 比較3つと `assertPerTurnValid`)は足さず消さない。入力・`T`・オプションは変えない。エンジン本体(`src/engine/` の本体・`wasm/`)は変更しない。
4. (Q1 回答)共通化は案A: 子プロセス起動の部品を新設し、`monte-carlo.test.ts` は変更しない。
5. (Q2 回答)3並列の判定は、`F31-A5d-ref-28p12377s` を除く他テストの duration 最大が 30 秒以内で、`Timeout calling`・`Unhandled Error` がないこと。当該テストの時間は記録のみ。
6. (Q3 回答)子から受け取った `res` の全数値が有限であることを前提検査(`Error` を投げる。`expect` は足さない)として入れる。
7. (AC5 基準変更)オーナー判断 2026-12-03: AC5 の合格基準を「変更前(origin/main)より悪化しない」かつ「当該テストが worker を塞がない(それを除く他テストの duration 最大が 30000 ms 以下)」に改める。3並列の `onTaskUpdate` Timeout は変更前からある問題で本Issueでは根絶しないため、「Timeout なし」は合格基準から外し、有無は記録する(根絶は別Issue)。

### 1.3 設計判断と根拠

| # | 判断 | 根拠 |
| --- | --- | --- |
| D1 | 子へは「計算の依頼」(table・input・rule・T・options)を JSON で渡し、子は `computeEngine` と `computeReference` を実行して `{ res, ref }` を返す。**比較(`assertPerTurnValid` と 1e-9 の3つ)はすべて vitest 側で行う** | 入力の定義を `engine.test.ts` だけに残せる(子側に `twoMeldInput`・`parseHand` を複製しない=入力が変わる危険がない)。検証の `expect` が vitest 側に残り、件数・内容が変わらないことを差分で確かめやすい |
| D2 | `expectMatchesReference` を「計算」と「検証」に分け、検証部 `checkAgainstReference(res, ref, T)` を同期版と子プロセス版の両方から呼ぶ | 検証の本体を1か所に保ち、子プロセス版で検証が欠けたり重複したりしない |
| D3 | 子プロセスの起動処理は新しい共通部品 `src/engine/child-process.test-util.ts` に置く。**`monte-carlo.test.ts` は本Issueでは書き換えない**(確定事項4。§3.5 の比較) | 確定事項4。`monte-carlo` を変えると `test:engine-mc`(約9分・重い)の再検収と I146-AC8 のハッシュ確認が必要になる |
| D4 | JSON の数値は往復で値が変わらない。ただし `NaN`・`±Infinity` は `null` になるため、受け取った `ref` の3値が有限の数であることを vitest 側で確かめ、違えば `Error` を投げる。`res` についても全数値が有限であることを同様に確かめる(確定事項6。`expect` は足さない) | ECMAScript の `Number.prototype.toString` は元の倍精度値に戻る最短表記を出し、`JSON.parse` はそれを同じ値に戻す(§2 E3 で統括が実行確認。`NaN`・`±Infinity` が `null` になることも E3 で確認)。`null` が 1e-9 比較に入ると `Math.abs(null - x)` が `|x|` になり誤って通り得るため、受信時に弾く |
| D5 | 依頼の JSON 往復で値が変わらないことを、送る前に `util.isDeepStrictEqual(req, JSON.parse(JSON.stringify(req)))` で確かめ、違えば `Error` を投げる | `Rule` 等に `undefined` の項目や関数があると JSON で落ち、子が別の入力で計算してしまう。`expect` ではなく前提検査とし、検証の数は変えない |

## 2. 外部事実の確認記録

| # | 事実 | 実行したコマンドと結果 | 状態 |
| --- | --- | --- | --- |
| E1 | 版 | `node -v` → `v24.20.0`。`node -e "console.log(require('vite-node/package.json').version, require('vitest/package.json').version)"` → `3.2.4 3.2.7`。`ls node_modules/.bin/vite-node` → 存在。第3版で統括が同じ値を再確認 | 確認済み |
| E2 | vitest の既定 include が `*.test-util.ts`・`*.child.ts` を拾わない | `vitest.config.ts` は `exclude` のみ上書きし、include は既定(`**/*.{test,spec}.?(c|m)[jt]s?(x)`)。統括の実測: origin/main 相当の作業ツリーで `npx vitest list` は 1690 行で、`monte-carlo.child`・`monte-carlo.harness`・`reference.test-util` を grep して 0 件 | 確認済み(既存の同種ファイルで)。新規2ファイルは I188-AC2 で確認 |
| E3 | 倍精度の JSON 往復 | 統括が実行(Node v24.20.0): `node -e` で乱数の倍精度 200 万個を `JSON.stringify` → `JSON.parse` し、元の値との不一致 0 件。`node -e "console.log(JSON.stringify([NaN,Infinity,-0]))"` → `[null,null,0]` | 確認済み |
| E4 | 子プロセスの起動費用(vite-node の起動+WASM 読込) | このworktreeは `wasm/engine/pkg` が未ビルド(`ls -la node_modules/engine` → `../wasm/engine/pkg` へのリンク、`ls wasm/engine/pkg` → 存在しない)のため実行していない。#146 の monte-carlo 子プロセスは動作実績がある | 実挙動未確認(AC で記録) |
| E5 | `engine.test.ts` の当該テストの現状時間 | #146 §1.4 の実測(単独 5.5 s)、#146 検収の3並列 28.5 s / 54.2 s(Issue本文) | 他者の実測の引用 |

## 3. 変更対象と仕様

### 3.1 変更ファイル

| ファイル | 種別 | 内容 |
| --- | --- | --- |
| `src/engine/child-process.test-util.ts` | 新規 | vite-node 子プロセスを起動して JSON を受け渡す汎用関数 |
| `src/engine/reference-match.child.ts` | 新規 | 子プロセスの入口。依頼 JSON を読み、`computeEngine`・`computeReference` を実行して結果 JSON を書く |
| `src/engine/engine.test.ts` | 修正 | `expectMatchesReference` を計算部と検証部に分け、`F31-A5d-ref-28p12377s` だけ子プロセス版で実行する |

上記以外(`monte-carlo.*`・エンジン本体・`wasm/`・設定ファイル・`package.json`)は変更しない。

### 3.2 `src/engine/child-process.test-util.ts`(新規)

`vitest` を import しない(子からも親からも読めるように)。内容は `monte-carlo.test.ts` の `runInChild` と同じ扱い(下表)を、子のパスと引数を受け取る形にしたもの。

```ts
// vite-node の子プロセスで重い同期計算を行い、結果の JSON を受け取る(Issue #188。#146 §3.4 と同じ方式)
export const REPO_ROOT: string; // path.resolve(import.meta.dirname, '../..')

/**
 * childPath を vite-node で起動する。引数は [inFile, outFile]。
 * request を inFile に JSON で書き、子が outFile に書いた JSON を parse して返す。
 */
export async function runViteNodeChild<Res>(
  childPath: string,
  request: unknown,
  tmpPrefix: string // 例: 'eng188-'
): Promise<Res>;
```

| 場合 | 扱い |
| --- | --- |
| 準備 | `fs.mkdtempSync(path.join(os.tmpdir(), tmpPrefix))` の直後から `try { … } finally { 後始末 }` で囲む。`in.json` への `JSON.stringify(request)` の書き込みも `try` の中で行う。`spawn(process.execPath, [VITE_NODE, '--options.transformMode.ssr=\\.wasm$', childPath, inFile, outFile], { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] })`。`VITE_NODE` は `monte-carlo.test.ts` と同じ求め方。stdout・stderr の両方に `'data'` リスナを付けて文字列にため(パイプを詰まらせない)、`settled` フラグで二重の resolve・reject を防ぐ(`monte-carlo.test.ts` 22〜41・66〜74 行に倣う) |
| 起動失敗(`'error'`) | `reject(new Error(`子プロセスを起動できない: ${err.message}`))` |
| シグナル終了 | `reject(new Error(`子プロセスがシグナル ${signal} で終了した\n${stderr の末尾 4000 文字}`))` |
| 終了コード 0 以外 | `reject(new Error(`子プロセスが終了コード ${code} で終了した\n${stderr の末尾 4000 文字}`))` |
| 0 で終了し `out.json` がない・読めない | `reject(new Error(`子プロセスの結果を読めない: ${理由}`))` |
| 正常 | parse した値で `resolve` |
| 後始末 | どの場合も `finally` で一時ディレクトリを `fs.rmSync(dir, { recursive: true, force: true })` |

文言は `monte-carlo.test.ts` と同じにする(検収者が同じ grep で確かめられる)。

### 3.3 `src/engine/reference-match.child.ts`(新規)

```ts
// engine.test の参照実装との一致(F31-A5d-ref-28p12377s)の重い同期計算を、vitest のワーカーとは別のプロセスで行う入口(Issue #188)
// 使い方: vite-node --options.transformMode.ssr='\.wasm$' src/engine/reference-match.child.ts <inFile> <outFile>
export interface RefMatchRequest {
  table: Table;
  input: Input;
  rule: Rule;
  remainingDraws: number;
  options: EngineOptions;
}
export interface RefMatchResult {
  res: EngineResponse;
  ref: { tenpai: number; win: number; ev: number };
}
```

- 引数は `const [inFile, outFile] = process.argv.slice(2);` で受ける。
- `inFile`・`outFile` が `undefined` か空文字列のとき `throw new Error('inFile と outFile を指定する')`。例外は捕まえない(終了コード 1)。
- 処理は現行 `expectMatchesReference` の計算部と同じ順・同じ値: `computeEngine({ id: 500, table, input, rule, remainingDraws, options })` → `computeReference(table, input, rule, remainingDraws, options)`。`res` と `ref` を `{ res, ref }` として `fs.writeFileSync(outFile, JSON.stringify(...))`。標準出力には書かない。
- `res.type` が `'ok'` でなくても、そのまま書く(判定は vitest 側の `assertPerTurnValid` が行う)。
- 型 `RefMatchRequest`・`RefMatchResult` はこのファイルから export し、`engine.test.ts` は **`import type` だけ**にする。

### 3.4 `src/engine/engine.test.ts`(修正)

1. `expectMatchesReference` を次の2つに分ける。既存の呼び出し(F31-A5 の3か所、`F31-A5d-ref-34467s12z`、694 行付近)は `expectMatchesReference` のまま使い、挙動は変えない。

```ts
// 検証部: 現行 expectMatchesReference の assertPerTurnValid 以降と同じ expect を同じ順で行う
const checkAgainstReference = (
  res: EngineResponse,
  ref: { tenpai: number; win: number; ev: number },
  T: number
) => { /* assertPerTurnValid(res, T); 非 ok なら throw; cand = must(...); 1e-9 の expect 3つ; return cand; */ };

const expectMatchesReference = (input: Input, T: number, opts: EngineOptions) => {
  const res = computeEngine({ id: 500, table: southTable, input, rule: yakuhaiRule, remainingDraws: T, options: opts });
  const ref = computeReference(southTable, input, yakuhaiRule, T, opts);
  return checkAgainstReference(res, ref, T);
};
```

   注意: 現行は `assertPerTurnValid` が `computeReference` より先に走る。順序を入れ替えても `expect` の内容・数は同じで、失敗時に参照実装の計算時間が先にかかるだけである(検証結果は変わらない)。製造担当は現行順序を保ちたければ、計算部を関数に分けずに `checkAgainstReference` だけ切り出してもよい(どちらでも可)。

2. 子プロセス版を追加する。

```ts
const expectMatchesReferenceInChild = async (input: Input, T: number, opts: EngineOptions) => {
  const req: RefMatchRequest = { table: southTable, input, rule: yakuhaiRule, remainingDraws: T, options: opts };
  if (!isDeepStrictEqual(req, JSON.parse(JSON.stringify(req))))
    throw new Error('依頼が JSON で往復しない'); // D5
  const { res, ref } = await runViteNodeChild<RefMatchResult>(REF_MATCH_CHILD, req, 'eng188-');
  for (const k of ['tenpai', 'win', 'ev'] as const)
    if (typeof ref[k] !== 'number' || !Number.isFinite(ref[k]))
      throw new Error(`参照実装の ${k} が有限の数でない: ${String(ref[k])}`); // D4
  assertEngineResponseFinite(res); // 確定事項6
  return checkAgainstReference(res, ref, T);
};
```

   `REF_MATCH_CHILD = path.join(REPO_ROOT, 'src/engine/reference-match.child.ts')`。子プロセス版の呼び出しは **`await` 必須**(`it` の本体を `async` にし `await expectMatchesReferenceInChild(...)`。`await` を落とすと検証前にテストが通ってしまう)。

   `assertEngineResponseFinite(res: EngineResponse): void`(`engine.test.ts` 内に置く。前提検査であり `expect` は使わない)。項目は `src/engine/types.ts` 47〜81 行と `src/core/tile/index.ts` の `TileAvailability { tile: Tile; count: number }` に基づく。`isFin = (x: unknown) => typeof x === 'number' && Number.isFinite(x)` とし、偽なら `throw new Error(`エンジン結果の ${パス} が有限の数でない: ${String(x)}`)`。

   | 対象 | 検査する項目 |
   | --- | --- |
   | すべての `res` | `res.id` |
   | `res.type === 'ok'` のときだけ | `elapsedMs`。各 `candidates[i]` の `shanten`・`tenpai`・`win`・`ev`。`discard !== null` のとき `discard.n`。各 `perTurn[j]` の `draw`・`tenpai`・`win`・`ev`。各 `acceptance[j]` の `count`・`tile.n` |

   `res.type` が `'ok'` 以外のときは `id` の検査だけ行い、判定は `checkAgainstReference` の中の `assertPerTurnValid`(`expect(res.type).toBe('ok')`)に任せる(§3.3 の「非 ok でもそのまま書く」と対応)。

3. `a5dCases` のループの `ref` の `it` で、`handStr === '28p12377s'` のときだけ `async` 版を使う。**テスト名・期限(600000)・`a5dCases` の値は変えない**。分岐の書き方は製造担当に任せるが、例えば `a5dCases` の要素に `inChild: boolean` を足し、`28p12377s` を `true`・`34467s12z` を `false` にする。

### 3.5 共通化の比較(D3 の根拠)

| 案 | 内容 | 得るもの | 失うもの・リスク |
| --- | --- | --- | --- |
| A(推奨) | 共通部品を新設し、新しいテストだけが使う。`monte-carlo.test.ts` は触らない | `test:engine-mc` の挙動・所要・I146-AC8 のハッシュに影響しない。検収に `test:engine-mc` は回帰確認1回だけで足りる | `runInChild` と処理が二重になる(約60行)。後で移行する手間 |
| B | 共通部品を新設し、`monte-carlo.test.ts` もそれに移す | 重複がなくなる | 確定事項「monte-carlo の挙動は変えない」の確認に、I146-AC8 の 1〜5(red・異常系の改変を含む、約9分×数回)が要る |
| C | `engine.test.ts` の中に専用の起動関数を書く | ファイルが増えない | 重複は A と同じで、再利用もできない |

### 3.6 バンドル・型検査・lint への影響

- 新規2ファイルは `src/engine/` にあり、アプリ(`src/ui/` 等)から import されない。`engine.test.ts` からのみ参照される(`child` は `import type` のみ)。本番バンドルには入らない(I188-AC6 で確認)。
- `tsconfig.app.json` の include `./src` により型検査の対象になる。`node:*` の import は既存の `monte-carlo.*` と同じく通る想定(実挙動未確認。AC で確認)。
- Biome の対象になる。設定変更は不要。

## 4. 受け入れ条件

前提: `npm run build:wasm` 済みであること。`$TMPDIR` を使い、終了後に作った一時ファイルを削除する。**負荷試験(I188-AC5)と red 確認(I188-AC3)は同時に実行しない**。重い試験(AC5・AC7)は統括担当がマシン共有の許可を得てから行う。

- **I188-AC1(静的検査)**: `npm run lint`・`npm run typecheck`・`npm run format:check` がすべて終了コード 0。
- **I188-AC2(件数と名前)**:
  1. 変更前(`origin/main`)と変更後で、`npx vitest list 2>/dev/null | LC_ALL=C sort | shasum -a 256` が一致すること(テストの件数・名前が変わらない)。両方の値と件数(`| wc -l`)を記録する。origin/main 側は、一時 worktree(例: `git worktree add "$TMPDIR/i188-main" origin/main`。`npm run build:wasm` 済みの `node_modules` が必要)で同じコマンドを実行して得て、終了後に `git worktree remove` で除去する。
  2. 変更後の `npx vitest list 2>/dev/null | grep -E "child-process|reference-match"` の出力が空であること(新規ファイルがテストとして拾われない)。
- **I188-AC3(検証の同一性と red)**:
  1. 差分の目視: `git diff origin/main...HEAD -- src/engine/engine.test.ts` で、`expect(` の行の増減が `checkAgainstReference` への移動だけであること、`a5dCases` の `handStr`・`m`・`T`、`opBt`・`southTable`・`yakuhaiRule`・`twoMeldInput` が変わっていないこと。`grep -c "expect(" src/engine/engine.test.ts` が変更前(`git show origin/main:src/engine/engine.test.ts | grep -c "expect("`)と一致し、`grep -c "expect(" src/engine/child-process.test-util.ts src/engine/reference-match.child.ts` がどちらも 0 であること。`git diff --name-only origin/main...HEAD` が §3.1 の3ファイルと本設計書に収まること。
  1a. 対照実験: `src/engine/reference-match.child.ts` の先頭に `// 対照実験` を挿入し、2 のコマンドが `1 passed` で通ること。戻す。
  2. 正常: `npx vitest run src/engine/engine.test.ts -t "F31-A5d-ref-28p12377s:"` が `1 passed` で通ること。所要時間を記録する。
  3. red(子の結果を壊す。各改変は戻す): `reference-match.child.ts` で書き出す前に (a) `ref.ev` に `+ 1e-6`、(b) `ref.tenpai` に `+ 1e-6`、(b2) `ref.win` に `+ 1e-6`、(c) `res.candidates[0].perTurn[0].draw` を `0` にする、の各改変で、2 と同じコマンドが失敗すること((a)(b)(b2) は `toBeLessThan`、(c) は `assertPerTurnValid` の `toBe` の失敗)。
  4. red(前提検査): (d) `ref.ev` を `NaN` にする改変で `参照実装の ev が有限の数でない` で失敗すること。(d2) `res.candidates[0].perTurn[0].ev` を `NaN` にする改変で `エンジン結果の` を含む文言で失敗すること。各改変は戻す。
  5. 異常系: (e) `reference-match.child.ts` の先頭に `process.exit(3);` を入れて `終了コード 3`、(f) `process.kill(process.pid, 'SIGKILL');` を入れて `シグナル SIGKILL` を含んで失敗すること。(e2) 子の最後の書き込みを `fs.writeFileSync(outFile, '{')` に置き換えて `子プロセスの結果を読めない` を含んで失敗すること。(任意)`spawn` の第1引数を存在しないパスにして `子プロセスを起動できない`。(g) 子を直接 `node node_modules/vite-node/vite-node.mjs --options.transformMode.ssr='\.wasm$' src/engine/reference-match.child.ts` で起動し、終了コード 1 と標準エラーに `inFile と outFile を指定する` が出ること。各改変を戻し、`git status --porcelain` が空であること。
  6. 一時ディレクトリが残らないこと: 2 の前後、および異常系 (e)(f)(e2) の後で `ls -d "${TMPDIR:-/tmp}"/eng188-* 2>/dev/null | wc -l` が 0 であること。
- **I188-AC4(全体)**: `npm test` が終了コード 0 で、`Unhandled Error`・`Timeout calling`・`FAIL` を含まないこと。
- **I188-AC5(3並列。#146 I146-AC7 を踏襲)**: `r` を 1〜3 として、次を3回行う(計9本)。

  ```sh
  for j in 1 2 3; do
    ( npx vitest run --reporter=default --reporter=json --outputFile="$TMPDIR/i188-par-$r-$j.json" \
        > "$TMPDIR/i188-par-$r-$j.log" 2>&1; echo "rc=$?" >> "$TMPDIR/i188-par-$r-$j.log" ) &
  done; wait; uptime
  ```

  合格条件(確定事項7):
  1. 9本それぞれの終了コード(`rc=`)と、`Unhandled Error`・`Timeout calling`・`FAIL` の有無を記録する(合否には使わない)。
  2. 9本の JSON の `testResults[]` のうち `name` が `src/engine/engine.test.ts` で終わるものについて、`assertionResults[]` の `duration` を集計する。`title.startsWith('F31-A5d-ref-28p12377s:')` のものを除いた最大が 30000 ms 以下であること(当該テストが worker を塞がない)。最大値とテスト名、および除いたテスト自体の duration の最大値を記録する。
  3. 変更前より悪化しないこと: 失敗本数(Timeout 等で `rc≠0` の本数)の割合が、変更前(origin/main)の対照測定以下であること。
  4. 各回のロードアベレージ(`uptime`)を記録する。

  判定記録(2026-12-03。既存の3測定で判定し、追加測定はしない。生ログは共有ノートの `issue-188-logs/`・`issue-188-logs-retake/`・`issue-188-logs-baseline/`):

  | 測定 | 失敗本数 | 他テスト最大 | 当該テスト |
  | --- | --- | --- | --- |
  | 変更後・初回(19:14〜19:22) | 3/9(回1の3本が `Timeout calling "onTaskUpdate"`。うち1本は D1-11a も失敗) | 26.4 s | 44〜53 s |
  | 変更後・取り直し(19:38〜19:45。回1開始前 load 12.9) | 3/9(回1の3本が Timeout) | 23.8 s | 44〜48 s |
  | 変更前 origin/main 4a5d113(19:49〜19:57) | 5/9(回1の2本・回2の3本が Timeout。回1は #112 のビルドが重なり、開始前 load 1分平均28・5分平均98) | 24.0 s | — |

  変更後 6/18 ≦ 変更前 5/9、他テスト最大 26.4 s ≦ 30 s で、2・3 を満たす。件数が少なく有意差は言えない。3並列の全スイート自体が load 130〜200 を作り親プロセスの応答が遅れることが Timeout の原因と読まれ、子プロセス化では消えない(#207)。
- **I188-AC6(バンドル)**: `npm run build` が成功し、`grep -rl -E "reference-match|child-process|computeReference" dist/` の出力が空であること。
- **I188-AC7(`test:engine-mc` の回帰)**: `npm run test:engine-mc > "$TMPDIR/i188-mc.log" 2>&1` が終了コード 0 で、`Tests  4 passed (4)` を含み、`Errors`・`Timeout calling` を含まないこと。`sed 's/\x1b\[[0-9;]*m//g' "$TMPDIR/i188-mc.log" | grep -E "^MC " | LC_ALL=C sort | shasum -a 256` と行数(36)、`grep -E "^\| C-0"` で同じ処理をした値を記録する。#146 当時(main 8b0c83e)の値は前者 `3a5fba76970e14f7a89be5cd6cf68f3896f942b2e5e5d8632e404ff8839d38d5`・後者 `71d136080da703f7f481d33cf8534a4e92debf076e46b30739568dcb111fc98b` だが、現在の origin/main では検収で取り直した値と比べる(一時 worktree 等で origin/main を用意して同じコマンドを実行)。一致しないときは違う行を報告する。あわせて `git diff --name-only origin/main...HEAD -- 'src/engine/monte-carlo*'` が空であること。
- **I188-AC8(後始末)**: `rm -rf "$TMPDIR"/i188-* "${TMPDIR:-/tmp}"/eng188-*` で一時ファイルを削除し(AC2-1 で作った一時 worktree も `git worktree remove` で除去)、製造のコミット後に `git status --porcelain` が空であること。

## 5. 後続Issueへの引き継ぎ

- 3並列のテスト実行で vitest の `onTaskUpdate` タイムアウトが出る問題は #207 で扱う(確定事項7・I188-AC5 の判定記録)。
- `monte-carlo.test.ts` の `runInChild` を `child-process.test-util.ts` に寄せるかは、必要になれば別Issueとする(本Issueは案A)。
- 他の重い同期テスト(`F31-A5d-ref-34467s12z` 等)が同じ症状を出したら、`a5dCases` の `inChild` を `true` にするだけで移せる(本Issueでは変えない)。

## 6. 残留リスク・実挙動未確認

- **子プロセスの起動費用**: vite-node の起動・変換・WASM 読込で数秒かかる見込み(未計測、E4)。単独実行では現行(5.5 s)より遅くなり得る。AC3-2 で記録する。
- **3並列での子の時間**: 計算自体は CPU を使うので、負荷が重なれば子の実行時間は伸びる。子プロセス化で防げるのは「vitest worker のイベントループが塞がれて `onTaskUpdate` がタイムアウトする」ことであり、テストの壁時計時間ではない(判定は確定事項5)。
- **JSON 往復**: 依頼側は D5、結果側は D4 と確定事項6(`res`・`ref` の全数値の有限性検査)で守る。
- **`node:*` の import と型**: `engine.test.ts` に `node:util`(`isDeepStrictEqual`)・`node:path` を足す。既存の `monte-carlo.test.ts` も通常の `node:*` の import で型検査を通っているため同じく通る想定(実挙動未確認)。型エラーが出たら `tsconfig` の `types` を確認して報告し、設計に戻す。
- **3並列の `onTaskUpdate` Timeout**: 変更前から存在し、本Issueでは根絶していない(#207 で扱う。確定事項7)。
- **子プロセスのタイムアウト・孤児**: 既存の `runInChild` と同じく対応しない。子がハングした場合は vitest の期限(600000 ms)で失敗し、子プロセスが残り得る。
- **red の改変箇所**: AC3 の改変は子側に入れる。`checkAgainstReference` 自体を壊す red は、同期版のテストも巻き込むため行わない。

## 7. 要ヒアリング事項

なし(第1版の Q1〜Q3 はオーナー回答により解消。§1.2 の4〜6)。
