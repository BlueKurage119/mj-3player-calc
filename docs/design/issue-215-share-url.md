# Issue #215 設計書: H3. URLによる牌姿の共有と読み込み

- 対象Issue: #215(Epic H #100 関連。関連: #124 QR の指す先、#216 共有画面、#217)
- 基準コミット: main `114b447`
- 状態: 設計承認済み(オーナー承認 2026-12-11。§10 の 5 点は確定済み)。独立レビュー(AGY Neon High)の指摘を反映済み(第 3 版)
- 設計担当: `mj3calc-designer`(Claude Opus 5.5)

## 1. 参照資料と判断の根拠

### 1.1 ヒアリング済みの確定事項(オーナー判断 2026-12-10)

| # | 確定事項 | 本設計での反映 |
| --- | --- | --- |
| 1 | URL に載せるのは牌(手牌・副露・ドラ表示牌・裏ドラ表示牌・抜き北の枚数)と場風・自風。本場・供託・状況役・ルールは載せない | §3 の文法はこの 7 項目だけを持つ |
| 2 | 可読形式 + 版番号、置き場所はハッシュ。圧縮・クエリは採らない | §3 `#v=1&h=…` |
| 3 | 入力が空なら即復元、入力中なら確認してから上書き | §4.3 |
| 4 | ルールは載せず受け手のルールで計算 | §4.2 の検証は受け手の `state.rule` で行う |
| 5 | QR は変えない。牌姿 URL を作る関数だけ用意 | §2 `buildSharedHandUrl` を公開。`share-data.ts`・QR は触らない |
| 6 | 入口は和了カードの既存共有ボタンの行に、リンク系アイコンのボタン。クリップボードへコピー | §5 |
| 7 | 復元したらハッシュを消す。入力ごとの同期はしない | §4.4 |
| 8 | 不正な URL は無視して通常起動し、読み込めなかった旨を知らせる | §4.5 |
| 9 | 載せない項目: 状況役は初期化、本場・供託は受け手の値を残す(追加判断 2026-12-10) | §4.1 |
| 10 | 受け手のルールで入力できない牌姿は読み込まず、通常起動して知らせる。牌は書き換えない(同) | §4.2 |
| 11 | 「空」の定義は手牌・副露・ドラ・裏ドラが空で抜き北 0。風・本場・供託・状況役は含めない。確認はダイアログ(同) | §4.3 |
| 12 | 確認でキャンセルしたときもハッシュを消す(同) | §4.4 |
| 13 | 読み込み失敗の通知は 6 秒で自動的に消す。PWA の更新通知と重なるときは牌姿の通知を先に出し、消えてから更新通知を出す(オーナー判断 2026-12-11) | §4.6 |

### 1.2 実物調査の結果

- `src/core/input.ts` `instantiateMeld(meld, red)`:
  - **ポンは牌の `red` を見る**。5p・5s のポンで `tile.red === true` なら、赤 `min(3, r)` 枚 + 通常 `max(0, 3 - r)` 枚(`r = redCountOf(red, 色)`)。`tile.red === false` なら通常 `min(3, 4 - r)` 枚 + 赤 `max(0, r - 1)` 枚。
  - **`r === 0`(赤なしルール)で赤指定のポンは、黙って通常 5 の 3 枚になる**(赤指定がすり抜ける)。
  - **槓は牌の `red` を見ない**。通常 `4 - r` 枚 + 赤 `r` 枚。
- `src/core/rule.ts` `redCountOf(red, 色)`: p・s は `red`(0〜2)、m・z は 0。赤 5 は 1 色につき最大 2 枚で、**同じ色の赤 5 が 3 枚以上の牌姿はどのルールにも存在しない**。
- `src/core/tile/index.ts`:
  - `isAvailableTiles(red, existing, toUse)` は、次の 3 つを検査する。
    - 三麻牌であること
    - 同種 4 枚以下(赤と通常の 5 を同種として数える)
    - 各色の通常 5 が `4 - r` 枚以下、赤 5 が `r` 枚以下
  - このため、受け手の赤設定が送り手より少ない場合も多い場合も入力不能になりうる(例: 赤0 で作った `5555p` は赤1 では入力不能)。
  - `tilesToMpsz(tiles)` は、同じ色が続く範囲ごとに色文字を付け、赤 5 を `0` で書く。§3 の牌列の生成規則と同一なので、生成に再利用する。逆変換の関数は無い。
- `src/ui/state/hand-rules.ts`:
  - `canSetMeld` は内部で `isAvailableTiles(state.rule.red, …)` を呼ぶ(ルール依存)。そのため、ルールに依存しない検査には使わない。
  - `MAX_MELDS = 4`、`MAX_INDICATORS = 5`(ドラ・裏ドラ各々)、`maxHandLength(melds) = 14 - 3 × 副露数`、`usedTiles`。
- `src/ui/state/app-state.ts`:
  - `set-rule`(Issue #62): 赤設定が変わると入力を全消去し、牌は変換しない。北が役牌になると抜き北を 0 にする。
  - `clear-all`: `input`・`handOptions` を初期化し、`table` は残す。
- `src/ui/App.tsx`:
  - `App` はギャラリーモードを早期 return した後、`TileThemeProvider > AppStateProvider > { AppContent, PwaUpdatePrompt }` を描画する。
  - `AppContent` は画面ごとに早期 return する。
- `src/main.tsx` は `StrictMode` で描画する。そのため、開発時は effect が二重に実行される。
- `src/ui/result/slots.tsx`:
  - `HoraDetail` は `lazy(() => import('./hora/HoraDetail'))` で遅延チャンクになっている。`ShareControls` と `src/ui/share/share-config.ts` もこの遅延側からだけ読まれる。
  - `ShareControls` は `useAppState()` を使わず、props の `context`(`context.share: ShareInput`・`context.table: Table`)で入力を受ける。既存テストは Provider なしで描画している。
- `src/ui/share/support.ts` `detectShareSupport()` は `{ share, copy }` を返す。`src/ui/share/share.test.ts` の 4 件が戻り値を `toEqual` で厳密比較している。
- `md-dialog` は初回 JS に無く、`SettingsScreen` の遅延チャンクにだけある(§8)。
- `src/ui/expressive/Snackbar.tsx` は初回 JS にある(`PwaUpdatePrompt` が使用)。
- PWA の `start_url`・`scope` は `buildConfig.base`(サブパス)である。ハッシュはサーバーに送られない(一般仕様。検収で実物確認)。

## 2. モジュール構成とシグネチャ

### 2.1 解析(初回 JS): `src/ui/share-link/parse-shared-hand.ts`

`SHARE_URL`・`share-config.ts` を import しない(初回 JS に入れないため)。

```ts
export const SHARED_HAND_VERSION = '1';

export interface SharedHand {
  hand: Tile[];      // 入力順を保持
  melds: Meld[];     // tile が null の副露も保持。ポンは red を保持
  dora: Tile[];
  uradora: Tile[];
  nuki: number;      // 0〜4
  round: Wind;
  seat: Wind;
}

export type ParseSharedHandResult =
  | { kind: 'none' }                        // 本機能のハッシュでない(§3.2)
  | { kind: 'ok'; value: SharedHand }
  | { kind: 'invalid' }                     // 文法違反・ルール非依存の枚数違反(§4.5)
  | { kind: 'rule-mismatch' };              // 受け手のルールで入力できない(§4.2)。読み込まないので値は持たない

export function parseSharedHand(hash: string, rule: Rule): ParseSharedHandResult;
export function decodeTiles(s: string): Tile[] | null;   // §3.1 の牌列。不正なら null
```

### 2.2 生成(`ShareControls` と同じ遅延チャンク): `src/ui/share-link/build-shared-hand-url.ts`

```ts
/** 牌姿 URL を作る。baseUrl を resolveShareUrl で検証し、無効なら null。baseUrl の既存ハッシュは捨てる */
export function buildSharedHandUrl(
  value: SharedHand,
  baseUrl: string | null = SHARE_URL
): string | null;

/** ShareControls の props から SharedHand を組み立てる */
export function sharedHandFromContext(share: ShareInput, table: Table): SharedHand;
```

- 牌列は `tilesToMpsz` で書く。生成側の規則は §3.3。
- 生成を遅延チャンクに置いてよい理由: ボタンは遅延チャンクの `ShareControls` の中にあり、ボタンが表示された時点でこのモジュールは読み込み済みである。したがって押下時に `await import()` は発生せず、同期区間内で `writeText` を呼べる。
- QR を作る `share-data.ts` は変更しない(#124 で判断する)。

### 2.3 状態: `src/ui/state/app-state.ts`

```ts
| { type: 'load-shared-hand'; value: SharedHand }
```

reducer は次のように状態を更新する。

- `input` を `{ hand, melds, dora, uradora, nuki }` に置き換える。
- `table.round`・`table.seat` を置き換える。`table.continue`・`table.deposit` は現在値のまま残す。
- `handOptions` は初期値(`createInitialHandOptions()`)に戻す。
- 画面関係は既存の `navigate` で `main` に戻すときと同じ不変条件にそろえる。`screen: 'main'`、`returnScreen: 'main'`、`helpFocus: null`、`helpReturn: 'main'` とする。
- 一時状態も初期化する。`inputFocus: null`、`tenkeyBuffer: ''`、`callPrompt: null` とする。

### 2.4 読み込みの配線(初回 JS)

- `src/ui/share-link/SharedHandLoader.tsx`:
  - 置き場所は `App.tsx` の `AppStateProvider` の直下で、`<AppContent />`・`<PwaUpdatePrompt />` と並べる。`AppContent` の画面分岐の外に置くため、どの画面にいても動く。
  - ギャラリーモードは `App` が先に早期 return するので、ローダーは描画されない。
  - 役割は 3 つ。§4 の流れを実行すること、通知の `Snackbar` を出すこと、確認ダイアログを `lazy` で出すこと。
- `src/ui/share-link/SharedHandConfirmDialog.tsx`: `React.lazy` で読み込み、`md-dialog` を初回 JS に入れない。
- `src/ui/share-link/is-input-empty.ts`: `isInputEmpty(input: AppInput): boolean`(§4.3)。

## 3. 可読形式の文法(版 1)

```
#v=1&h=<牌列>&m=<副露列>&d=<牌列>&u=<牌列>&n=<0-4>&w=<場風><自風>
```

ハッシュの解析は 2 段で行う。

1. 先頭の `#` を 1 つ除き、`new URLSearchParams(本体)` で読む。
2. 値の検証は、パーセントデコード後の文字列に対して正規表現の完全一致で行う。大文字・空白・その他の文字は不一致とする。

### 3.1 各キー

| キー | 値の完全一致の規則 | 省略時 |
| --- | --- | --- |
| `v` | `1` | (§3.2) |
| `h` | 牌列 | 空 |
| `d`・`u` | 牌列。各 5 枚以下 | 空 |
| `m` | `副露(\.副露)*`。副露は `p` / `p[1-9][mpsz]` / `p0[ps]` / `[ka]` / `[ka][1-9][mpsz]` | 無し |
| `n` | `[0-4]`(1 文字。`04` や `+1` は不一致) | 0 |
| `w` | `[esw][esw]`(場風・自風の順。`e`=東 `s`=南 `w`=西) | 東・東 |

- **牌列**は `([0-9]+[mpsz])+` に完全一致する文字列とする。
  - 数字は牌の番号で、`0` は赤 5。
  - `0` を使えるのは `p`・`s` だけ。`0m`・`0z` は不一致とする。
  - 字牌は `1z`〜`7z`(東南西北白發中)。`8z`・`9z` は不一致とする。
  - 萬子の `2m`〜`8m` は文法上は通すが、§4.5 で `invalid` にする。
  - 解析は同じ色をまとめない表記(`1p2p`)も受け付け、数字の並び順のまま入力順とする。
  - 数字の無い色文字(`m`)と色文字の無い数字(`1`)は不一致とする。
- **副露**:
  - `p`=ポン、`k`=明槓、`a`=暗槓。種類文字だけのもの(`p`・`k`・`a`)は牌が未設定の副露を表す。
  - 赤 5 を使えるのはポンだけ(`p0p`・`p0s`)。槓の `0`(`k0p`・`a0s`)は不一致とする。槓は牌の赤を持たず、赤の枚数はルールで決まるため(§1.2)。
  - 空のトークン(`m=p1z..p2z`・`m=.p1z`)は不一致とする。
- **空の値**(`h=` など)は不一致とする。生成側は空の項目を出さない。
- 未知のキーは無視する。既知のキーが重複したら不一致とする。

### 3.2 `none` と `invalid` の境界

- `URLSearchParams` に**キーがちょうど `v` の項目が無い**とき、結果は `none` とする。この場合は何もせず、ハッシュも消さない。
  - 例: `''`・`#`・`#foo`・`#h=1m`・`#nav=1`。
- キー `v` があるとき、本機能のハッシュとして扱う。
  - 値が `1` でなければ `invalid`。例: `#v`・`#v=`・`#v=2`。
  - 値が `1` のとき、§3.1 のどれかに不一致なら `invalid`。

### 3.3 生成側の規則

- キーは表の順に並べる。
- 空の項目と既定値(`n=0`、`w=ee`)は出さない。
- 牌列は `tilesToMpsz` で書く。
- `baseUrl` は `resolveShareUrl` で検証し、`null` なら `null` を返す。検証を通ったら、`#` 以降を除いてからハッシュを付ける。

### 3.4 URL 長の実測

`SHARE_URL`(48 文字)にハッシュを付けた長さを測った(§8)。

| 牌姿 | ハッシュ | 長さ(ハッシュ / URL 全体) |
| --- | --- | --- |
| 手牌のみ 14 枚、東場東家 | `#v=1&h=11199m123p456s777z` | 25 / 73 |
| 門前 14 枚(赤 1)・ドラ表示 1・南場西家 | `#v=1&h=123406p789s111z55p&d=9p&w=sw` | 35 / 83 |
| 副露 3(赤ポン含む)+手牌 3・表示 5+5・北 4 | `#v=1&h=99m5p&m=p0p.k7z.a1z&d=19m11p9s&u=99p234s&n=4&w=ws` | 56 / 104 |
| 色がほぼ 1 枚ごとに替わる 14 枚・表示 5+5・北 4(最悪級) | `#v=1&h=1m1p1s1z9m9p9s23567z1m1p&d=1m1p1s9m9p&u=19s235z&n=4&w=ss` | 63 / 111 |

いずれも赤 1(既定)・北抜きのルールで入力可能な牌姿である。

## 4. 読み込みの流れ

### 4.0 起動と hashchange

- `SharedHandLoader` の effect は 2 つのことをする。
  - マウント時に `handle(location.hash)` を呼ぶ。
  - `window` に `hashchange` のリスナーを登録し、片付け時に外す。
- `handle` は `useRef` で保持した最新の `rule`・`input` を読む(毎描画で ref を更新する)。こうすることで、リスナーは登録し直さずに最新の状態で判定できる。
- StrictMode の二重実行への耐性:
  - `handle` は `none` 以外を処理する際に、まずハッシュを消す(§4.4)。
  - 2 回目の実行は `none` になり、**`none` は状態(通知・保留中の牌姿)を一切変えない**。
  - このため、1 回目に出した通知や読み込みが 2 回目で消えない。

### 4.1 載せない項目(確定事項 9)

`load-shared-hand` で状況役を初期値に戻し、本場・供託は受け手の現在値を残す。立直が「なし」になるので、URL の裏ドラ表示牌は表示されるが、受け手が立直を付けるまで計算に入らない。

### 4.2 受け手のルールで入力できない牌姿(確定事項 10)

§4.5 の `invalid` 検査をすべて通った後に、次のいずれかに当たれば `rule-mismatch` とする。

1. `rule.north === 'yakuhai'` かつ `n > 0`
2. `rule.red === 0` かつ、手牌・表示牌・ポンのどれかに赤 5 がある。ポンは `instantiateMeld` で赤指定がすり抜けるため、明示的に検査する。
3. `!isAvailableTiles(rule.red, [], usedTiles(共有の input, rule.red))`

`rule-mismatch` のときの扱い:

- 読み込まず、入力はそのまま残す。
- Snackbar に「いまのルール設定では読み込めない牌姿です」を出す。
- ハッシュは消す。
- 牌は書き換えない(#62 の `set-rule` と整合)。

ルールに依存する検査はこの節に一本化し、§4.5 では `canSetMeld` を使わない。

### 4.3 入力が空の定義と確認(確定事項 3・11)

- `isInputEmpty` は、`hand`・`melds`・`dora`・`uradora` がすべて長さ 0 で、かつ `nuki === 0` のとき真を返す。
  - 風・本場・供託・状況役は判定に含めない。
  - `tenkeyBuffer` だけがある状態(テンキーの数字入力途中)も「空」とみなす。
- 空なら即座に `load-shared-hand` を dispatch する。
- 空でなければ、牌姿を保留状態 `pending` に入れて確認ダイアログを出す。
  - 見出しは「共有された牌姿を開きますか」、本文は「入力中の内容は置き換わります」、ボタンは「キャンセル」「開く」。
  - 「開く」は `pending` を dispatch して閉じる。ただし dispatch の直前に、最新のルールで §4.2 のルール不一致を判定し直す(`isRuleMismatch`)。不一致なら適用せず、入力を残して §4.2 の通知を出す。確認待ちの間(特に遅延チャンクの読み込み中)にルールが変わりうるため(PR #219 の外部レビュー指摘による追加)。
  - 「キャンセル」・Esc・背景クリックはすべて同じ扱いで、何もせず閉じる。
- 保留中(遅延チャンクの読み込み中を含む)に別の牌姿 URL が来たとき:
  - 結果が `ok` なら `pending` を新しいものに置き換え、ダイアログは開いたままにする。
  - 結果が `invalid`・`rule-mismatch` なら `pending` は変えず、通知を保留する。通知はダイアログが閉じてから出す(§4.6)。
  - どの場合もハッシュは消す。
- シート(`inputFocus` あり)を開いたままダイアログが出た場合:
  - モーダルの `md-dialog` が前面に出るため、牌キー・テンキーは操作できない。
  - 物理キーボードの入力を受ける既存の処理(`keydown` 等)があれば、`pending` がある間は入力に反映しない。
  - 「開く」で `inputFocus: null` になりシートは閉じる。「キャンセル」ではシートの状態を保つ。
- 起動直後は入力を永続化していないので常に空である。確認が出るのは、起動中に別の牌姿 URL を開いたときだけになる。

### 4.4 ハッシュの消去(確定事項 7・12)

- 結果が `none` 以外なら、結果に応じた処理を始める前に `history.replaceState(history.state, '', location.pathname + location.search)` でハッシュを消す。
  - `?theme=` などのクエリは残す。
  - 対象は `ok`・確認待ち・キャンセル・`invalid`・`rule-mismatch` のすべて。
- `replaceState` は `hashchange` を発火しない(検収で実物確認)。
- 入力のたびに URL へ同期することはしない。

### 4.5 不正な URL(確定事項 8)

次のいずれかに当たれば `invalid` とする。どれもルールに依存しない検査である。

1. §3.1・§3.2 の文法違反
2. 三麻に無い牌(`2m`〜`8m`)
3. 同じ色の赤 5 が 3 枚以上。数え方は、手牌・ドラ・裏ドラの `0` の枚数に、赤指定のポン 1 つにつき 1 枚を足す。どのルールでも存在しないため(§1.2)。
4. 同じ牌が 5 枚以上。手牌・ドラ・裏ドラ・副露(ポン 3 枚、槓 4 枚)・抜き北(`n` 枚の北)を合算し、赤 5 と通常 5 は同じ牌として数える。例: `5555p0p` は 5 枚。
5. 枚数の上限違反: 副露 5 つ以上、`d` か `u` が 6 枚以上、手牌が `14 - 3 × 副露数` を超える。
   - 手牌の下限は設けない(入力途中の牌姿も共有できる)。

`invalid` のときの扱い:

- 入力はそのまま残す。
- Snackbar に「共有された牌姿を読み込めませんでした」を出す。
- ハッシュは消す。

### 4.6 通知(Snackbar)(確定事項 13)

- §4.2・§4.5 の通知は、既存の `Snackbar` に「閉じる」アクションを付けて出す。6 秒で自動的に消える。
- 確認ダイアログの表示中(`pending` あり)は通知を開かずに保留し、ダイアログが閉じた時点で表示する。6 秒の計時もそこから始める。保留中に別の通知が来たら最新のもので置き換える。モーダルの背後の通知は操作・読み上げの対象外になり、気づけないため(PR #219 の外部レビュー指摘による変更)。保留中も、下記の `PwaUpdatePrompt` の待機は続ける。
- `PwaUpdatePrompt` と同時になる場合は、牌姿の通知を先に出し、消えた後に更新通知を出す。
  - ローダーは自分の通知を出している間 `PwaUpdatePrompt` に表示を待たせる。そのための真偽値を Context で渡す。

### 4.7 起動経路ごとの挙動

| 経路 | 挙動 | 確認状況 |
| --- | --- | --- |
| ブラウザで新規に開く(GitHub Pages のサブパス) | マウント時に処理 | 実挙動未確認(AC-14) |
| 起動中のタブで、同じパス・別ハッシュの URL をアドレス欄から開く | `hashchange` で処理 | 実挙動未確認(AC-15) |
| インストール済み PWA | 起動時または `hashchange` で処理。OS 側でリンクを PWA に振り分ける挙動は対象外 | 実挙動未確認(AC-19) |

## 5. 共有の入口(確定事項 6)

- `ShareControls` の `share-controls__actions` の末尾にボタンを追加する。
  - 部品は `IconButton variant="standard" label="牌姿のリンクをコピー"`。
  - アイコンは Material Symbols Outlined の `link`。`symbol-paths.ts` に、既存と同じ 960 単位の viewBox で `SYMBOL_LINK` を追加する。
- 入力は props から取る(`useAppState` は使わない)。
  - `sharedHandFromContext(context.share, context.table)` で牌姿を組み立て、`buildSharedHandUrl` で URL を作る。
  - 同期区間内で `navigator.clipboard.writeText(url)` を呼ぶ。
  - 結果の表示には既存の `busy`・`showStatus`・`clearStatus` を共用する。押下時に既存の状態表示を消す。
  - 成功時は「リンクをコピーしました」を 4 秒表示する。
  - 失敗時は「リンクをコピーできませんでした」を出す。既存の失敗文言と同じく自動では消さない。
- 処理は `copySharedHandUrl(share, table): Promise<boolean>` として `createShareHandlers` の外に切り出す。#216 で置き場所を動かしやすくするため。
- ボタンの表示条件:
  - `detectShareSupport()` に `copyText: boolean`(`typeof navigator.clipboard?.writeText === 'function'`)を追加し、真のときだけ出す。
  - `buildSharedHandUrl` が `null` になる(`SHARE_URL` が無効な)ときも出さない。
- 375px 幅で 4 ボタンが 1 行に収まることを確認する(AC-17)。
- 置き場所は仮(#216 で見直す可能性あり)。
- 更新が必要な既存テスト:
  - `src/ui/share/share.test.ts` の `detectShareSupport` の厳密一致 4 件(`copyText` を追加)
  - `src/ui/icons/symbol-paths.test.ts` のアイコン一覧・件数
  - `ShareControls.test.tsx` のボタン数・ボタン順

## 6. 後続 Issue への引き継ぎ

- #124: `buildSharedHandUrl(value, baseUrl)` を QR 用の URL 生成に使える。URL 長は §3.4。
- #216: 入口の置き場所を見直す。`copySharedHandUrl` は `ShareControls` から独立している。
- 版を上げる場合は `v=2` を新設し、`v=1` の解析を残す。

## 7. 初回 JS への影響(09号)

- 基準値は **135,946 B**。main `114b447` を `npm run build` し、`dist/assets/index-BXczaKM6.js`(`modulepreload` なし)を `gzip -9` で測った。
- 初回 JS の増分の積算:
  - `parse-shared-hand.ts`(`decodeTiles`・検証・`isAvailableTiles`/`usedTiles` は既存で初回 JS にある) 約 900 B
  - `SharedHandLoader`・`isInputEmpty`・`App.tsx` の配線・Snackbar 利用・`PwaUpdatePrompt` の待機 約 450 B
  - `load-shared-hand` の reducer 約 150 B
  - 確認ダイアログの `lazy` 呼び出し 約 100 B
  - **合計 約 +1,600 B → 目標値 137,546 B**。超過は不合格にしない。
- 初回 JS に入れないもの:
  - `share-config.ts`(`SHARE_URL`)
  - `build-shared-hand-url.ts`
  - `ShareControls` の変更
  - `md-dialog`

  初回 JS からこれらを静的 import しない。
- 遅延チャンクも記録する。`HoraDetail` のチャンクで約 +600 B(生成・ボタン・アイコン)、確認ダイアログの新チャンクは別に計測する。

## 8. 外部事実・実測の確認記録

| 事実 | 実行したコマンド | 結果 |
| --- | --- | --- |
| 基準の初回 JS | `npm run build` の後 `gzip -9 -c dist/assets/index-BXczaKM6.js \| wc -c` | 135,946 B |
| `md-dialog` の所在 | `grep -c "md-dialog" dist/assets/index-BXczaKM6.js` / `grep -l "md-dialog" dist/assets/*.js` | 0 / `SettingsScreen-CkE_YocN.js` のみ |
| URL 長 | `node -e 'const B="https://bluekurage119.github.io/mj-3player-calc/"; for (const h of [<§3.4 の 4 文字列>]) console.log(h.length, (B+h).length)'` | 25/73, 35/83, 56/104, 63/111(4 本目は製造時の指摘で生成側の正規形に訂正し、再計測) |
| `instantiateMeld`・`canSetMeld`・`tilesToMpsz`・`App.tsx`・`slots.tsx` の実装 | `sed -n` で該当行を確認 | §1.2 のとおり |
| `replaceState` が `hashchange` を発火しない/ハッシュがサーバーに送られない | 未確認 | 未確認(AC-14・AC-15 で実物確認) |
| PWA へのリンクの振り分け | 未確認 | 未確認・対象外 |
| Material Symbols `link` のパス | 未確認 | 未確認(製造担当が取得) |

## 9. 受け入れ条件

### 単体テスト(Vitest)

- [ ] AC-1 `decodeTiles('12p1s3p')` が `[1p,2p,1s,3p]`、`decodeTiles('0p')` が赤 5p を返す。`tilesToMpsz` との往復で一致する。`decodeTiles` は `'1'`・`'m'`・`'1M'`・`'0z'`・`'8z'`・`'0m'`・`''` に対して `null` を返す。
- [ ] AC-2 往復: §3.4 の 4 つのハッシュを `parseSharedHand`(赤1・北抜き)で解析すると `ok` になる。`buildSharedHandUrl(value, 'https://example.test/app/')` の結果は `https://example.test/app/` + 同じハッシュに一致する。特に、赤ポンを含む `m=p0p.k7z.a1z` の 3 番目が往復し、`melds[0].tile.red === true` が保たれる。牌が未設定の副露 `m=p.k.a` も往復する。
- [ ] AC-3 生成の境界:
  - 空の入力・東東なら `…/#v=1` になる。
  - `baseUrl` が `'https://example.test/app/#x'` なら、既存ハッシュは除かれる。
  - `baseUrl` が `null` または `'http://example.test/'` なら `null` を返す。
- [ ] AC-4 `invalid` になる例を表形式のテストで確認する(ルールは赤1・北抜き)。
  - 版: `#v`・`#v=`・`#v=2&h=1m`
  - 牌列: `#v=1&h=`・`#v=1&h=2m`・`#v=1&h=11111p`・`#v=1&h=000p`・`#v=1&h=5555p0p`
  - 抜き北・風: `#v=1&n=5`・`#v=1&n=04`・`#v=1&w=en`・`#v=1&w=e`
  - 副露: `#v=1&m=k0p`・`#v=1&m=a0s`・`#v=1&m=p1z..p2z`
  - 重複キー: `#v=1&h=1m&h=1m`
  - 副露 5 つ: `#v=1&m=p1z.p2z.p3z.p5z.p6z`
  - 表示牌 6 枚: `#v=1&d=19m19p19s`
  - 副露 1 で手牌 12 枚: `#v=1&m=p1z&h=1199m1199p1199s`
- [ ] AC-5 `none`: `''`・`#`・`#foo`・`#h=1m`・`#nav=1`。
- [ ] AC-6 `rule-mismatch`(値を持たない):
  - 赤1: `#v=1&h=00p`・`#v=1&h=5555p`
  - 赤0: `#v=1&h=0p`・`#v=1&m=p0p`
  - 北が役牌のルール: `#v=1&n=1`

  それぞれ、同じ文字列を赤2(`00p`)・赤0(`5555p`)・赤1(`0p`・`p0p`)・北抜きのルールで解析すると `ok` になる。
- [ ] AC-7 reducer `load-shared-hand` を、次の状態に適用する。
  - 適用前: 本場 2・供託 1・立直 `riichi`・一発 true・`inputFocus: {type:'hand'}`・`tenkeyBuffer: '3'`・`screen: 'help'`・`helpFocus: 'engine'`
  - 期待値: input・場風・自風が置き換わる。`handOptions` が初期値になる。`table.continue === 2`・`table.deposit === 1` が残る。`inputFocus === null`・`tenkeyBuffer === ''`・`callPrompt === null` になる。`screen`・`returnScreen`・`helpReturn` が `'main'`、`helpFocus === null` になる。
- [ ] AC-8 `isInputEmpty`: 初期入力なら真。`tenkeyBuffer` のみがある状態でも真。手牌 1 枚・副露 1 つ(牌未設定を含む)・ドラ 1 枚・裏ドラ 1 枚・`nuki 1` のどれか 1 つがあれば偽。
- [ ] AC-9 `SharedHandLoader`(`StrictMode` で描画)の挙動:
  - 不正なハッシュで描画すると通知が 1 回出て残り、ハッシュが消える。
  - `ok` のハッシュで描画すると 1 回だけ読み込まれる。
  - 描画後に `rule` を変えてから `hashchange` を発火すると、新しい `rule` で判定される。
- [ ] AC-10 保留中の遷移を確認する。
  - 入力がある状態で `ok` が来ると `pending` が立つ。
  - その状態で別の `ok` が来ると `pending` が新しい値に置き換わる。
  - その状態で `invalid` が来ると `pending` はそのまま、通知は保留される。キャンセル後に通知が出て、そこから 6 秒で消える。
  - 確認待ちの間にルールが変わり、牌姿が現在のルールで入力できなくなった場合、「開く」で適用されず、通知が出て、入力は残る。
  - キャンセル(Esc・背景クリックに相当する `cancel`)で、入力は変わらない。
- [ ] AC-11 `navigator.clipboard` を `{}` にスタブすると、`detectShareSupport().copyText === false` になり、`ShareControls` にリンクボタンが出ない。`writeText` をスタブすると出る。`detectShareSupport` 自体はモックしない。
- [ ] AC-12 `App` を `?gallery=tiles#v=1&h=1p` 相当で描画(DEV)すると、ローダーが動かず、ハッシュは残る。

### 画面での確認

`npm run build` + `npx vite preview` の本番ビルドで行う。以下、`<P>` は preview の URL(サブパス込み)。

- [ ] AC-13 和了カードを表示する。
  - 新規タブで `<P>?theme=dark#v=1&h=123p456p789s555z11p&d=9p&w=ws` を既定のルールで開く。
  - 期待する表示: 手牌 14 枚(123p 456p 789s 白白白 1p1p。最後の 1p が和了牌)、ドラ表示 9p、場風 西、自風 南、ダークテーマ。役「白」を含む和了カードが出る。
  - アドレス欄は `<P>?theme=dark` になる。再読み込みすると空の画面に戻る。
- [ ] AC-14 不正・不一致の URL を開く。
  - 空の状態で `<P>#v=1&h=2m` を開くと、通常起動して「共有された牌姿を読み込めませんでした」が出て、ハッシュが消える。
  - `<P>#v=1&h=00p` を赤1(既定)で開くと、入力は空のまま「いまのルール設定では読み込めない牌姿です」が出て、ハッシュが消える。
  - どちらの通知も「閉じる」で消え、約 6 秒で自動的に消える。
- [ ] AC-15 入力中に別の URL を開く。
  - AC-13 の後(入力あり)にアドレス欄で `<P>#v=1&h=11199m123p456s777z` を開くと、確認ダイアログが出る。
  - 「キャンセル」で入力が残り、ハッシュが消える。もう一度開いて「開く」を押すと置き換わる。
  - 入力がある状態で `<P>#v=1&h=2m` を開くと、ダイアログは出ず、通知が出て、入力は残る。
  - 「全消去」の後に同じ URL を開くと、ダイアログなしで置き換わる。
- [ ] AC-16 リンクのコピー。
  - AC-13 の和了カードの共有ボタン行の末尾にリンクのボタンがある。押すと「リンクをコピーしました」が出る。
  - クリップボードに書かれた文字列が `https://bluekurage119.github.io/mj-3player-calc/#v=1&h=123456p789s555z11p&d=9p&w=ws` である(既定の `SHARE_URL` の場合。牌列は §3.3 のとおり `tilesToMpsz` の正規形で、同じ色の連続をまとめる)。`navigator.clipboard.readText()` が権限で拒否される環境では、`writeText` をスタブして渡された文字列で確認してよい。
  - そのハッシュ部分を `<P>` に付けて新規タブで開くと、同じ牌姿・風が復元される。
  - `writeText` を失敗させる(DevTools で `navigator.clipboard.writeText = () => Promise.reject()`)と、「リンクをコピーできませんでした」が出る。
- [ ] AC-17 375px 幅で、和了カードの 4 つのボタンが 1 行に収まり、互いに重ならない。各ボタンの `getBoundingClientRect` で確認する。
- [ ] AC-18 `PwaUpdatePrompt` の更新通知と牌姿の通知が同時に重ならない(§4.6。単体テストで可)。
- [ ] AC-19 インストール済み PWA でハッシュ付き URL を開いた場合を確認する。内蔵ブラウザで確認できなければ「実機確認待ち」としてオーナーに回す(04号 §6)。

### 品質

- [ ] AC-20 `npm run lint` / `npm run typecheck` / `npm run format:check` / `npm test` がエラーなしで通る。Node v26 で既知の localStorage 由来の失敗は、main と同数であることを示す。
- [ ] AC-21 初回 JS を 09号の方法で実測し、基準 135,946 B・目標 137,546 B・実測値・増分・積算との差を記録する。あわせて次も確認する。
  - 初回 JS に `md-dialog` と `SHARE_URL` の文字列(`bluekurage119.github.io`)が含まれない(`grep -c` が 0)。
  - 遅延チャンクの増分を記録する。
- [ ] AC-22 `git diff main -- src/ui/share/share-data.ts src/ui/share/qr.ts` が空である。

## 10. オーナー判断の記録

2026-12-10 の確定(確定事項 9〜12): 次の 4 点。

1. 載せない項目: 状況役は初期化、本場・供託は残す。
2. ルールで入力できない牌姿: 読み込まずに知らせる。
3. 「空」の定義: 手牌・副露・ドラ・裏ドラが空で抜き北 0。確認はダイアログ。
4. キャンセル時もハッシュを消す。

2026-12-11 の確定(確定事項 13。独立レビューの反映で生じた判断事項):

5. §4.6 通知の Snackbar: 6 秒で自動的に消す。更新通知と同時のときは牌姿の通知を先に出し、消えてから更新通知を出す。
