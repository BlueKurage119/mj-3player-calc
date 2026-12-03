# Issue #113 利用者プリセットの名前付き保存 設計書

- 対象 Issue: #113(v2.1)
- 基準: `main` da28ce8(#196〜#198 マージ済み)
- 作業ブランチ: `claude/issue-113-user-presets-77ec3c`
- 状態: 第3版(第2版への独立レビュー15件の真偽判定結果と、オーナー回答 Q8〜Q10 を反映。設計承認待ち)
- 設計担当モデル: Claude Opus 5.5(`claude-opus-5-5`)

## 1. 目的と範囲

現在のルール(`Rule`。15項目)に名前を付けて端末に保存し、設定画面のプリセット行のメニューから適用・削除できるようにする。

- 範囲内:
  - 保存(新規・同名上書き)・削除・適用、プリセット行の状態表示への反映、保存形式と移行
  - `docs/requirements.md` §3.5 の【設計案】を【確定】に改める(§9.1)
  - 組み込みプリセット「ホロじゃんルール」のローカル役を「なし」に変える(§6A)
  - 削除アイコンの追加(§5.5)
- 範囲外: 名称変更、並べ替え、エクスポート・共有、計算画面のピルの基準の見直し(§7。案A で確定)

## 2. 参照資料と設計判断の根拠

| 資料 | 導いた判断 |
| --- | --- |
| 統括から渡された確定事項(2.1・2.1a) | 採否・上限・操作・保存キー・UI の骨格・各論点の決定 |
| `docs/requirements.md` §3.5 | 「名前付きのプリセット」は【設計案】(採否は #113 着手時)だった。オーナー判断で採用となり、【確定】への改訂を製造範囲に含める(Q6) |
| `docs/design/issue-31-rule-preset.md`・`src/core/rule-preset.ts` | 組み込みは `RULE_PRESETS`(ranked・holojan)と `findRulePreset`(`compareRules` で一致判定、なければ `'custom'`) |
| `docs/design/issue-196-rule-reduction.md` §8 | 「14項目・保存版を前提に」。ただしその後 **#198 で `tenhoDoubleYakuman` が加わり 15項目・`RULE_STORAGE_VERSION = 3`** になった(`src/core/rule-storage.ts:14`、`rule-preset.test.ts:89` の `toHaveLength(15)`)。本設計は現行の 15項目・版 3 を前提にする |
| `docs/design/issue-197-holojan-set.md`・`issue-50-settings-screen.md` | プリセット行の構成(左に状態、右に「プリセット」メニューボタン)、設定の保存は `use-rule-settings.ts` 経由 |
| `src/core/rule-storage.ts` | `restoreRule(raw)` が JSON 解析 → 版の判定(1・2・3)→ 移行(`migrateV1Rule`・`migrateV2Rule`)→ `validateRule` で項目単位の補完、を行う。プリセットの Rule もこの経路を通す |
| `node_modules/@material/web` 2.5.0(menu・menuitem・iconbutton) | §5.4 の構造の根拠。確認記録は §13 |
| `src/ui/md/Dialog.tsx`・`src/ui/md/MdGallery.tsx:151-170` | `Dialog` の `actions` の使い方の手本 |
| `docs/design/issue-190-engine-acceptance.md` §6 | ツモ損・共通役牌ピルの基準を #113 で決め直す申し送り。案A で確定(§7) |

### 2.1 確定事項(ヒアリング済み。再検討しない)

1. 採用する。
2. 上限 10 件。操作は「保存」と「削除」のみ。名称変更は範囲外(拡張点のみ §9)。
3. 別キー `mj3calc.userPresets` に版付き配列(版は 1 開始)。各プリセットの Rule は `rule-storage.ts` の移行・検証を再利用し、壊れた 1 件だけを捨てる。Rule 版が上がったときの移行方針を定める。
4. UI は既存のプリセット行のメニューを拡張する。組み込みと利用者プリセットを区切って並べ、利用者プリセット各行に削除ボタン、末尾に「現在のルールを保存…」(名前入力ダイアログ)を置く。状態表示は一致したプリセット名(利用者プリセット名も)、一致なしは「カスタム」。
5. #190 のピル基準は本 Issue で扱うか否かの案と推奨を出す。`findRulePreset` との統合を設計する。

### 2.1a 第2版・第3版で確定した事項(オーナー回答・追加依頼。再検討しない)

- Q1: 名前は 1〜20 文字(前後の空白を除く)。表示しきれないときは末尾を「…」で省略する(メニュー項目・左の状態表示とも)。
- Q2: 同名の利用者プリセットへの保存は、確認の上で差し替える。
- Q3: 現在のルールが既存プリセットと一致するとき・10 件保存済みのときは「現在のルールを保存…」を押せない。
- Q4: ピルの基準は案A(`DEFAULT_RULE` =組み込み「雀魂・一番街ルール」との比較のまま。本 Issue では扱わない)。
- Q5: 利用者プリセットが壊れて捨てられても通知しない。
- Q6: `docs/requirements.md` §3.5 の【設計案】を【確定】に改める作業を製造範囲に含める。
- Q7: 削除は確認ダイアログを挟む。
- Q8: `HOLOJAN_RULE.tenhoDoubleYakuman: 'by-winning-tile'` は残す。
- Q9: `docs/design/issue-197-holojan-set.md` は改訂せず、本書 §6A を正とする。
- Q10: 移行で保存済みのルールの値を書き換えない(旧ホロじゃんを適用していた利用者は「カスタム」表示になる)。
- 追加依頼(1): 削除ボタン(タップ領域 48dp)の左に、押しても何も起きないセーフゾーン(8dp)を設ける(§5.4)。
- 追加依頼(2): `HOLOJAN_RULE.localYakuSet` を `'none'` にする(オーナー判断 2026-12-03)(§6A)。

### 2.2 設計担当が決め、オーナー回答で確定した細目

| 論点 | 決定 |
| --- | --- |
| 名前の正規化 | 前後の空白(`String.prototype.trim`)を除いたものを名前とする |
| 空名 | 不可(保存ボタンを無効)。空・空白のみのときはエラー文を出さない |
| 長さ | 最大 20 文字(コードポイント数。`[...name].length`)。`<input maxlength>` は UTF-16 単位なので使わない。21 文字以上は保存ボタンを無効にし、エラー文を出す |
| 組み込みと同名 | 不可(「雀魂・一番街ルール」「ホロじゃんルール」)。エラー文を出し、保存ボタンを無効にする |
| 利用者プリセットと同名 | 上書き確認ダイアログを経て、同じ位置の Rule を差し替える |
| 現在のルールが既存プリセットと一致 | 「現在のルールを保存…」を無効にする |
| 10 件保存済み | 「現在のルールを保存…」を無効にする(上書きも、先に削除してから行う) |
| 削除 | 確認ダイアログを経て削除する |
| 並び順 | 保存した順(新規は末尾)。上書きは位置を保つ |
| 一致判定の優先 | 組み込み → 利用者(保存順)。最初に一致したものを状態表示に使う |

## 3. 後続Issueが参照する命名(固定)

- 保存キー: `USER_PRESETS_STORAGE_KEY = 'mj3calc.userPresets'`
- 保存形式の版: `USER_PRESETS_STORAGE_VERSION = 1`
- 上限: `USER_PRESET_LIMIT = 10`、名前の最大長: `USER_PRESET_NAME_MAX = 20`
- モジュール: `src/core/user-presets.ts`、フック: `src/ui/settings/use-user-presets.ts`

## 4. 保存形式と移行

### 4.1 保存される JSON

```json
{
  "version": 1,
  "presets": [
    { "name": "家ルール", "stored": { "version": 3, "rule": { "...15項目": "" } } }
  ]
}
```

- `stored` は `mj3calc.rule` に保存するものと同じ形(`StoredRule`)。Rule の版(`stored.version`)はプリセットごとに持つ。
- 外側の `version` は配列の構造(`name`・`stored` の組)の版。Rule の項目構成を変えても上げない。

### 4.2 `rule-storage.ts` の小改修(再利用のため)

- `restoreRule(raw)` の JSON 解析より後の処理を、解析済みの値を受け取る `export const restoreStoredRule = (parsed: unknown): LoadedRule` に切り出す。`restoreRule` に残すのは `raw === null` と `JSON.parse` 失敗の扱いだけで、その後 `restoreStoredRule` を呼ぶ。挙動は変えない。
- `export const toStoredRule = (rule: Rule): StoredRule` を足す(`{ version: RULE_STORAGE_VERSION, rule: pickRule(rule) }`)。`serializeRule` はその `JSON.stringify` にする。

### 4.3 読み込み(`loadUserPresets`)

1. `getItem` が例外を投げたら、空配列・`status: 'unavailable'`。`null` なら空配列・`status: 'none'`。
2. JSON 解析に失敗した、オブジェクトでない、`version !== 1`、`presets` が配列でない、のいずれかなら空配列・`status: 'reset'`。保存データは書き換えない。
3. `presets` の要素のうち、次のどれかに当たるものは**その 1 件だけ捨てる**:
   - オブジェクトでない、`name` が文字列でない
   - 正規化後の名前が §2.2 に反する、または先に採用した要素と同名
   - `restoreStoredRule(element.stored).reset === true`
4. `issues` が出た(項目単位で補完した)要素は、捨てずに補完後の Rule で採用する。
5. 先頭から 10 件を採用する。
6. 1 件でも捨てた・補完したら `status: 'repaired'`、それ以外は `'ok'`。通知は出さない(Q5)。

読み込み時に書き戻しはしない。

### 4.4 保存(`saveUserPresets`)

全件を `{ version: 1, presets: presets.map(p => ({ name: p.name, stored: toStoredRule(p.rule) })) }` で書く。`setItem` の例外は握りつぶして `false` を返す(`saveRule` と同じ)。

### 4.5 Rule 版が上がったときの方針

- `RULE_STORAGE_VERSION` を上げる Issue は、`restoreStoredRule` に旧版の移行を足せばよい。プリセットも読み込み時に同じ経路で移行される。
- 移行が無い旧版(`reset` が返る版)のプリセットは捨てられる。そのため、版を上げる設計ではプリセットにも効く移行を必ず用意する(§9)。
- 項目の追加で移行を書き忘れても、`validateRule` の補完で既定値が入り、プリセットは捨てられない。
- 書き戻しは、利用者が次に保存・削除したときに全件を現在版で書くことで行う。

## 5. 型・API・UI

### 5.1 `src/core/user-presets.ts`(新規)

```ts
export interface UserPreset { name: string; rule: Rule; }
export type UserPresetsLoadStatus = 'none' | 'ok' | 'repaired' | 'reset' | 'unavailable';
export interface LoadedUserPresets { presets: UserPreset[]; status: UserPresetsLoadStatus; }

export const normalizePresetName: (raw: string) => string;              // trim
export type PresetNameError = 'empty' | 'too-long' | 'builtin';
export const validatePresetName: (name: string) => PresetNameError | null; // 正規化済みの名前を検査

export const loadUserPresets: (storage: RuleStorage | null | undefined) => LoadedUserPresets;
export const saveUserPresets: (storage: RuleStorage | null | undefined, presets: readonly UserPreset[]) => boolean;
/** 同名があれば同じ位置で差し替え、無ければ末尾に追加。追加で上限を超えるときは元の配列の複製を返す */
export const upsertUserPreset: (presets: readonly UserPreset[], preset: UserPreset) => UserPreset[];
export const removeUserPreset: (presets: readonly UserPreset[], name: string) => UserPreset[];
```

### 5.2 `src/core/rule-preset.ts` との統合

`findRulePreset` の関数と `RULE_PRESETS` の構造は変えない。ただし §6A により、`HOLOJAN_RULE`(`RULE_PRESETS[1].rule`)の値と、それを検査する既存テストは改訂する。次を追加する。

```ts
export type PresetMatch =
  | { kind: 'builtin'; id: RulePresetId; name: string }
  | { kind: 'user'; name: string }
  | { kind: 'custom' };
/** 組み込み → 利用者(配列順)の順に compareRules で照合する */
export const matchPreset: (rule: Readonly<Rule>, userPresets: readonly { name: string; rule: Readonly<Rule> }[]) => PresetMatch;
```

`rule-preset.ts` は `user-presets.ts` に依存しない(引数は構造的な型で受ける)。

### 5.3 `src/ui/settings/use-user-presets.ts`(新規)

```ts
export function useUserPresets(): {
  presets: UserPreset[];
  save: (name: string, rule: Rule) => boolean; // 正規化・upsert・保存。保存に失敗しても状態は更新し false を返す
  remove: (name: string) => boolean;
};
```

- 初期値は `useState(() => loadUserPresets(safeLocalStorage()).presets)`。
- アプリ全体の状態(`src/ui/state`)には載せない。

### 5.4 UI

#### props の流れ

- `PresetRowProps` に次の 3 つを足す。いずれも**省略可能**で、未指定のときは利用者プリセット 0 件・保存と削除は何もしない(no-op)として描画する。
  - `userPresets?: readonly UserPreset[]`(既定は空配列)
  - `onSaveUserPreset?: (name: string) => void`
  - `onRemoveUserPreset?: (name: string) => void`
- `RuleSectionProps` と `RuleSectionView` にも同名の 3 つを省略可能で足す。
- `RuleSection.tsx` の制御版の分岐(`props.rule && props.onApplyPreset && props.onRuleValueChange` のとき `RuleSectionView` を直接返す。22〜34行)では、props にあればそのまま渡し、無ければ未指定のまま渡す。既存の `RuleSection.test.tsx` は改修なしで通る。
- `RuleSectionConnected` は `useUserPresets()` を呼び、その値を渡す。

#### 状態表示

`matchPreset(rule, userPresets)` の `name` を出す。`custom` なら「カスタム」。`.settings-preset-row__label` には次を足し、1 行で末尾を「…」で省略する。

```css
flex: 1 1 auto;
min-width: 0;
overflow: hidden;
text-overflow: ellipsis;
white-space: nowrap;
```

#### メニューの構成(上から)

1. 組み込み 2 件
2. 利用者プリセットが 1 件以上あるとき: `<Divider />` → 利用者プリセット(保存順)
3. `<Divider />` → 「現在のルールを保存…」(§2.2 の条件で `disabled`)

- 区切りは `AppHeader.tsx:92` と同じく `<Divider />` をそのまま使い、`role` は付けない。`DividerProps` に `role` は無く、`md-divider` も自動では付けない。`md-menu` は `md-menu-item` 属性の無い要素を移動の対象にしないので、矢印キーでは飛ばされる(`menu.js:248-250`)。
- 見出しは付けない(AGENTS 3.2)。

#### 利用者プリセットの行(残留リスクの本体)

**実物で確かめた事実(§13)**:

- (a) `md-menu-item` は Shadow DOM 内の `<li id="item">` にネイティブの `@click`・`@keydown` を登録している(`menu-item.js:121-122`)。`click`、および `Space`・`Enter` の keydown で `close-menu` を出す(`menuItemController.js:23-57`、`shared.js:61-81`)。slot に入れた子のイベントは、合成パスの上でこの `<li>` を通ってから host に届く。React 19 の合成イベントは root で処理されるので、`onClick` での `stopPropagation()` では間に合わない。
- (b) `md-menu` が矢印キーで移動する対象は、既定スロットに**直接**割り当てられた要素のうち `md-menu-item` 属性を持つものだけ(`queryAssignedElements({flatten:true})` と `isItem`。`menu.js:248-251,909`)。そのため、`md-menu-item` を `div` で包んで横にボタンを並べる構成は取れない(包んだ項目が移動の対象から外れる)。
- (c) `md-icon-button`(standard)のホストの大きさは `--md-icon-button-state-layer-width/height`(既定 40px)。タップ領域の `.touch` は `max(48px, 100%)` で、既定ではホストから 4px ずつはみ出す(`standard-styles.css`・`shared-styles.css`)。

**採る構成(推奨)**: 確定事項 2.1-4(各行に削除ボタン)を保つため、`md-menu-item` の end slot を使う。そのうえで (a)〜(c) に次のように対処する。

1. `MenuItem` に `end?: ReactNode` を足し、`<div slot="end" className="settings-preset-menu__end">` に入れる。中身は左から次の 2 つ。
   - セーフゾーン: `<span className="settings-preset-menu__safe" aria-hidden="true" />`。幅 `0.5rem`(8dp)・高さは項目いっぱい・透明。
   - 削除ボタン: `IconButton`(standard、`label={`${name}を削除`}`、`SYMBOL_DELETE`)。
2. **ネイティブのリスナーで止める**(指摘 2)。`MenuItem` の中で end slot の div に `ref` を付け、`useEffect` で `addEventListener('click' | 'pointerdown' | 'keydown', e => e.stopPropagation())` を登録する。div は light DOM で slot より手前にあるので、ここで止めれば `<li>` に届かない。削除ボタンの処理は IconButton の `onClick` で行う。React の合成イベントは root に委譲されるが、ネイティブの伝播を止めるとそれも届かない可能性がある。そのため削除の処理も、end の div へのネイティブ `click` リスナーの中で `event.target` が削除ボタン内かどうかを判定して呼ぶ。セーフゾーン内のクリックは止めるだけで何もしない。
3. **48dp 化とはみ出しの解消**(指摘 1)。削除ボタンに `--md-icon-button-state-layer-width: 48px; --md-icon-button-state-layer-height: 48px;` を指定し、ホスト自体を 48×48px にする。これで `.touch` は 48px でホストと一致し、セーフゾーンに食い込まない。アイコンは 24px のまま。
4. **キーボードでの削除**(指摘 2 の後段)。矢印キーで利用者プリセットの項目にフォーカスがあるとき、`Delete`(または `Backspace`)キーで削除確認ダイアログを開く。`md-menu-item` に `aria-keyshortcuts="Delete"` を付ける。`Delete`・`Backspace` は close-menu の対象キーでないので、適用は起きない。実装は `MenuItem` に `onKeyAction?: (code: string) => void` を足し、host へのネイティブ keydown リスナーで受ける。削除ボタン自体は `tabindex` を既定のままにする(Tab で到達するかは実挙動未確認。A16 で記録のみ)。
5. 削除ボタンを押した後(または Delete キーの後)は、メニューを閉じて削除確認ダイアログを開く。

**代案(不採用。統括への参考)**: メニュー末尾に「保存したルールを削除…」を置き、ダイアログで一覧と削除ボタンを出す。ネストや伝播の問題が一切なく、キーボードも素直に扱える。ただし確定事項 2.1-4「各行に削除ボタン」と異なるので採らない。製造担当が手順 2 の伝播止めで適用を防げなかったときは、この代案への切り替えを統括に提案する(設計の差し戻し)。

#### 長い名前とメニューの幅

- 項目の名前(`slot="headline"` の div)には `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap`。
- メニューには `max-width: min(20rem, calc(100vw - 2rem))` を指定する(実測値ではない。A13 で確かめる)。

#### 保存ダイアログ(`src/ui/settings/SavePresetDialog.tsx` 新規)

- 構成:
  - `Dialog` の `headline` は「現在のルールを保存」。
  - 本文は名前の入力欄。`PointField.tsx` と同じ素の `<input type="text">` で、`aria-label="名前"`・`enterkeyhint="done"`、開いたら focus する。
  - エラー文は、21 文字以上のとき「20文字以内」、組み込みと同名のとき「組み込みのプリセットと同じ名前です」。空・空白のみのときは出さない。
  - `actions` は「キャンセル」(`text`)と「保存」(`filled`。検査に反するときは disabled)。
- 動作:
  - Enter は「保存」と同じ。
  - 同名の利用者プリセットがあるときは、「保存」で上書き確認ダイアログへ進む。

#### 確認ダイアログ

| 種類 | headline | actions |
| --- | --- | --- |
| 上書き | 「名前」を上書きしますか | 「キャンセル」(`text`)・「上書き」(`filled`) |
| 削除 | 「名前」を削除しますか | 「キャンセル」(`text`)・「削除」(`filled`) |

`actions` の書き方は `MdGallery.tsx:151-170` に合わせる。

#### 色・タップ領域

- 色はすべて `--md-sys-color-*` トークン(エラー文は `--md-sys-color-error`)。
- タップ領域(06号・requirements §4):
  - メニュー項目は `md-menu-item` の既定(高さ 48px 以上)
  - 削除ボタンはホスト 48×48px(上記 3)
  - 入力欄は高さ 48px 以上

### 5.5 削除アイコンの追加(指摘 10)

`src/ui/icons` にゴミ箱アイコンは無い(`symbol-paths.ts` の定数は 17 個)。次の 4 ファイルを改める。

| ファイル | 変更 |
| --- | --- |
| `src/ui/icons/symbol-paths.ts` | `SYMBOL_DELETE` を足す。出典は既存と同じ Material Symbols(`CREDITS.md` のコミット `26e127ba…`)の `delete` Outlined 24px の path を無改変で書き写す |
| `src/ui/icons/index.ts` | `SYMBOL_DELETE` を再エクスポートする |
| `src/ui/icons/symbol-paths.test.ts` | 総数を 17 → 18 にする。既存の各アイコンと同じ方式で `delete` の path 一致テストを足す |
| `CREDITS.md` 35行 | 「17 アイコン分」→「18 アイコン分」 |

path の文字列は設計担当は取得していない(§13 で未確認)。製造担当は、既存アイコンの書き写しと同じ手順で取得する。

## 6. 変更対象ファイルと #112(牌画像のダークテーマ)との重なり

- 本 Issue の変更対象:
  - docs: `docs/requirements.md`・`docs/mahjong-rules.md`・`CREDITS.md`
  - core: `src/core/rule-storage.ts`・`src/core/rule-preset.ts`・`src/core/user-presets.ts`(新規)と各テスト
  - md: `src/ui/md/Menu.tsx`
  - settings: `src/ui/settings/`(`PresetRow.tsx`・`RuleSection.tsx`・`SavePresetDialog.tsx`・`use-user-presets.ts`・`index.ts`・`settings.css`)と各テスト
  - icons: `src/ui/icons/`(`symbol-paths.ts`・`index.ts`・`symbol-paths.test.ts`)
- #112 は牌画像とテーマが対象で、重なる見込みは低い。
- ただし #112 が設定画面に項目を足したりアイコンを足したりする場合は、`src/ui/settings/settings.css`・`src/ui/icons/*`・`CREDITS.md`(アイコン数の記述)で衝突しうる。後からマージする側が rebase で解消する。

## 6A. 組み込みプリセット「ホロじゃんルール」のローカル役を「なし」にする

### 6A.1 改訂内容と根拠

- 変更: `src/core/rule-preset.ts` の `HOLOJAN_RULE` から `localYakuSet: 'holojan'` を除く(`DEFAULT_RULE` の `'none'` になる)。
  - 20行目の JSDoc(差分の説明)を「段位戦との差分: 切り上げ満貫あり・天和時のダブル役満は和了牌」に改める。
  - 6行目付近の出典コメントに「ローカル役は Issue #113 のオーナー判断 2026-12-03 でなしに改訂」を追記する。
- 根拠: オーナー判断 2026-12-03(Issue #113)。Issue #197 の確定事項「プリセットのローカル役はホロじゃんセット」を覆す。ローカル役の選択肢「ホロじゃん」(`rule-items.ts:170`・`LocalYakuSet`)と、ホロじゃんセットの役の判定は残す。
- 変更後の段位戦ルールとの差分は `roundedMangan: true` と `tenhoDoubleYakuman: 'by-winning-tile'` の 2 項目(Q8 で天和の項目は残すと確定)。
- `issue-197-holojan-set.md` は改訂しない。本節を正とする(Q9)。

### 6A.2 影響の洗い出し

`grep -rn "HOLOJAN_RULE\|ホロじゃんルール\|'holojan'" src docs/mahjong-rules.md docs/requirements.md` の結果による。

| 対象 | 影響 | 対応 |
| --- | --- | --- |
| `src/core/rule-preset.test.ts` I197-P01(103〜129行) | `toEqual` の期待値に `localYakuSet: 'holojan'` がある。104行の出典コメントと、116行のコメント(「既定(always)のままのホロじゃんセットも custom」)が旧仕様 | 期待値から `localYakuSet` を除き、`expect(HOLOJAN_RULE.localYakuSet).toBe('none')` と `findRulePreset({...HOLOJAN_RULE, localYakuSet: 'holojan'})` が `'custom'` になるケースを足す。104行は「Issue #113 のオーナー判断 2026-12-03(#197 の差分を改訂)」に、116行は「天和の項目だけ変えると custom」に改める |
| `rule-preset.test.ts` 99〜101行 | `{...createDefaultRule(), localYakuSet:'holojan'}` は変更後も custom | 変更不要 |
| `src/ui/settings/PresetRow.test.tsx`・`RuleSection.test.tsx` | `HOLOJAN_RULE` を参照するだけで、値には依存しない | §6A としての変更は不要(PresetRow.test.tsx は §8 の別理由で改める) |
| `src/core/rule.ts:47,53`、`rule.test.ts`・`result.test.ts`・`situation-rules.test.ts`・`premise-rules.test.ts`・`local-yaku.test.ts`・`rule-storage.test.ts` の `'holojan'` | ローカル役の選択肢としての値で、プリセットではない | 変更不要 |
| `src/ui/screen/HelpScreen.tsx:323` | ローカル役の選択肢の説明で、プリセットに触れていない | 変更不要 |
| `docs/mahjong-rules.md` 10行 | 差分の句に「ローカル役ホロじゃんセット」がある | 差分の句だけを「切り上げ満貫あり・天和時のダブル役満は和了牌。ローカル役はなし(ホロじゃんセットはローカル役の選択肢として選べる)」に改める。**「ダブル役満あり・役満の複合ありの固定値とする」「ノーテン罰符は扱わない」と、出典(オーナー提供の情報・公式資料との照合は未実施・オーナー判断 2026-12-02)の注記は残す**。末尾に「Issue #113 でローカル役をホロじゃんセットからなしに改訂(オーナー判断 2026-12-03)」を足し、3行目の更新日にも追記する |
| 保存済みのルール | 旧ホロじゃんを適用していた利用者は、値はそのままで状態表示が「カスタム」になる | 移行しない(Q10)。`RULE_STORAGE_VERSION` も上げない |

## 7. #190 のピル基準の扱い(確定: 案A)

| 案 | 内容 |
| --- | --- |
| **A(確定)** | 本 Issue では扱わない。基準は `DEFAULT_RULE`(組み込み「雀魂・一番街ルール」)との比較のまま |
| B | 基準を「現在一致しているプリセットの Rule」にする |
| C | 別 Issue に切り出す |

案A の理由: ピルは「計算結果の前提が標準と違う」ことを示すもので、どのプリセットから来たかとは関係がないため。

## 8. テスト

- `src/core/user-presets.test.ts`(新規):
  - 読み込みの各分岐(§4.3): none・unavailable・解析失敗・version 不一致・配列でない
  - 1 件だけ捨てる: name 非文字列・空名・21文字・組み込み同名・重複名・`stored.version` 未知・`stored.rule` 非オブジェクト
  - `stored.version` 1・2 の移行(v1 の `localYaku: true` が `localYakuSet: 'ichibangai'` になる等)
  - 項目単位の補完では捨てずに採用する
  - 11 件以上は 10 件に切る
  - 保存→読み込みの往復
  - `upsertUserPreset` の上書きで位置を保つ、`removeUserPreset`
  - `validatePresetName`: `'\u{1F004}'.repeat(20)` は可(`[...s].length === 20`・`s.length === 40`)、21 個は `'too-long'`
- `src/core/rule-storage.test.ts`: 既存のケースはそのまま通す。`restoreStoredRule`・`toStoredRule` の単体テストを足す。
- `src/core/rule-preset.test.ts`: `matchPreset`(組み込み優先・利用者一致・custom)を足す。I197-P01 を §6A.2 のとおり改める。
- `src/ui/settings/PresetRow.test.tsx`(**既存ファイル**):
  - I197-preset-menu は新しい props を渡さずに呼んだまま残す(新 props は省略可能なので型エラーにならない)。項目数の期待値を `2` → `3`(組み込み 2 件 +「現在のルールを保存…」)に改め、コメントもそれに合わせる。
  - 新規ケースを足す: 利用者プリセット名の状態表示、利用者 0 件では区切りが 1 つ・1 件以上では 2 つ、保存項目の disabled 条件(一致時・10 件時)、削除ボタンのクリックで `onApplyPreset` が呼ばれないこと(DOM テストで end の div のネイティブ伝播止めを確かめる)。
- `src/ui/icons/symbol-paths.test.ts`: §5.5。

## 9. 後続Issueへの引き継ぎ

- `RULE_STORAGE_VERSION` を上げる Issue は、`restoreStoredRule` に旧版の移行を足すこと。`mj3calc.rule` と利用者プリセットの両方に効く。
- 名称変更を足す場合:
  - `renameUserPreset(presets, from, to)` を足す。
  - end slot の削除ボタンの左に編集ボタンを並べる。その間にもセーフゾーンを置く。
  - `SavePresetDialog` を初期値付きで再利用する。
  - 保存形式は変わらない。
- #190 の申し送りは「#113 で検討し、`DEFAULT_RULE` 比較のままと決めた」として閉じる(統括)。
- `docs/design/issue-197-holojan-set.md` の `HOLOJAN_RULE` の記述は旧仕様。本書 §6A を正とする。

### 9.1 `docs/requirements.md` §3.5 の改訂(製造範囲)

- 改める行: 「- 【設計案】よく使う組み合わせを名前付きのプリセットとして保存できる(v2 以降。採否を含めて Issue #113 の着手時に決める)」
- 改めた後: 「- 【確定】よく使う組み合わせを名前付きのプリセットとして端末に保存できる(上限 10 件。保存・削除。Issue #113)」
- 冒頭の更新日の行に、Issue #113 の改訂を追記する。

## 10. 統括への確認事項

なし(Q1〜Q10 はすべてオーナー回答で確定)。§5.4 の代案への切り替えは、製造担当が伝播止めで適用を防げなかった場合にだけ生じる。

## 11. 受け入れ条件

前提:
- `npm run build:wasm` 済み。
- UI は `npm run build` → `npx vite preview --port <空きポート> --strictPort`(dev サーバーでなく本番ビルド)で、幅 375px で確かめる。
- localStorage はブラウザのペインの `javascript_tool` で読み書きする。
- 最後に、起動したサーバーを PID で止める。

| # | 手順 | 合格 |
| --- | --- | --- |
| A1 | `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` | すべてエラーなし |
| A2 | `npx vitest run src/core/user-presets.test.ts src/core/rule-storage.test.ts src/core/rule-preset.test.ts src/ui/settings/PresetRow.test.tsx src/ui/icons/symbol-paths.test.ts` と `git diff main -- src/core/rule-storage.test.ts` | 合格し、§8 の各ケースがある。rule-storage.test.ts の差分は import の追記(Biome による行の組み替えを含む)と新規ケースの追加だけで、既存の `test`/`it` ブロックの中身に変更・削除がない |
| A3 | `localStorage.clear()` → 再読込 → 設定画面のプリセットメニューを開く | 組み込み 2 件・区切り 1 つ・「現在のルールを保存…」(disabled)だけ |
| A4 | 赤ドラを「赤なし」に変える → 状態表示「カスタム」→「現在のルールを保存…」→ 名前「 テスト1 」で保存 | 状態表示が「テスト1」。`JSON.parse(localStorage.getItem('mj3calc.userPresets'))` が `{version:1, presets:[{name:'テスト1', stored:{version:3, rule:{…15項目, red:0}}}]}` |
| A5 | ダイアログで名前を空・空白のみ・`'\u{1F004}'.repeat(21)`・「ホロじゃんルール」にする。続けて `'\u{1F004}'.repeat(20)` を入れる | 前の 4 つはいずれも「保存」disabled。空・空白のみではエラー文が出ず、21 個と組み込み同名ではエラー文が出る。20 個は保存できる |
| A6 | 雀魂・一番街ルールを適用 → メニューで「テスト1」を選ぶ | ルールが赤なしになり、状態表示「テスト1」 |
| A7 | ツモ損を変えて、名前「テスト1」で保存 | 上書き確認ダイアログが出る。「キャンセル」で何も変わらない。「上書き」で件数は 1 のまま、`rule.tsumoLoss` が新しい値 |
| A8 | 先に雀魂・一番街ルールを適用(「テスト1」と異なるルールにする)→ メニューで「テスト1」の削除ボタンを押す | `mj3calc.rule` が変わらない(適用されない)。確認ダイアログ→「キャンセル」で何も変わらない。もう一度押して「削除」で一覧から消え、`presets` が空配列 |
| A9 | セーフゾーン: 利用者プリセットを 1 件保存し、雀魂・一番街ルールを適用した状態でメニューを開く。`.settings-preset-menu__safe` の `getBoundingClientRect()` を取り、その中心と、削除ボタンの左端から 2px 左を、それぞれ `computer` の left_click で押す | セーフゾーンは幅 8px(±0.5px)で、右端が削除ボタンの左端と一致する。どちらを押しても `mj3calc.rule`・利用者プリセットが変わらず、確認ダイアログが出ず、メニューは開いたまま |
| A10 | 削除ボタンのホスト要素の `getBoundingClientRect()` | 幅・高さとも 48px 以上 |
| A11 | `localStorage.setItem` で、すべて異なる Rule の利用者プリセットを 10 件入れて再読込 → どれとも一致しないルールにしてメニューを開く | 10 件が保存順に並び、「現在のルールを保存…」が disabled |
| A12 | `presets` に、正常 1 件・`stored.version: 99` 1 件・`name: 5` 1 件・`stored.version: 1`(v1 形式で `localYaku: true`)1 件を入れて再読込 | 正常と v1 の 2 件だけ表示される。v1 のものを適用するとローカル役が一番街。例外・白画面なし |
| A13 | `mj3calc.userPresets` に `"{"` を入れて再読込。続けて、幅 375px で名前 20 文字(「あ」×20)のプリセットを保存し、プリセット行とメニューを表示 | 前半: 0 件で表示され、設定画面が通常どおり動き、`mj3calc.rule` は影響を受けない。後半: 状態表示とメニュー項目が 1 行で末尾「…」になり、`document.documentElement.scrollWidth <= 375`、メニューの `getBoundingClientRect().right <= 375` |
| A14 | 各メニュー項目と入力欄の `getBoundingClientRect()` | 高さ 48px 以上 |
| A15 | ライト・ダーク両方で、保存ダイアログ・確認ダイアログ・メニューを screenshot。`git diff main -- src \| grep -E '^\+[^+]' \| grep -E '#[0-9a-fA-F]{3,8}\b'` | 文字・エラー文が読める。grep のヒットが Issue 番号(`#113` 等)とテストの文字列だけで、色の HEX が無い(ヒットは目視で判定) |
| A16 | キーボード: 雀魂・一番街ルールを適用した状態でメニューを開き、矢印で利用者プリセットへ移動して `Delete` を押す。次に同じ項目で `Enter` を押す。保存ダイアログでは `Enter`、メニュー・ダイアログでは `Escape` を押す。参考として、メニュー内で `Tab` を押したときに削除ボタンへ届くかを記録する | `Delete` で削除確認ダイアログが開き、適用は起きない。`Enter` で適用される。保存ダイアログの `Enter` で保存される。`Escape` で閉じ、何も変わらない。`Tab` の結果は記録だけで、合否に使わない |
| A17 | `npx vitest run src/core/rule-preset.test.ts` と `grep -n "localYakuSet" src/core/rule-preset.ts` | テスト合格。`HOLOJAN_RULE` の定義に `localYakuSet` が無い。改訂後の I197-P01 で、`DEFAULT_RULE` との差分が `roundedMangan`・`tenhoDoubleYakuman` の 2 項目だけ |
| A18 | 画面: 設定画面で「ホロじゃんルール」を適用 | 状態表示「ホロじゃんルール」、ローカル役「なし」、切り上げ満貫あり、天和時のダブル役満は和了牌。ローカル役をホロじゃんに変えると「カスタム」になる。選択肢に「ホロじゃん」が残っている |
| A19 | `git diff main -- docs/mahjong-rules.md docs/requirements.md CREDITS.md` | mahjong-rules.md 10行の差分の句がローカル役なしに改まり、固定値・ノーテン罰符・公式未照合の注記が残り、#113 の改訂注記と更新日の追記がある。requirements.md §3.5 の該当行が【確定】になり、更新日の追記がある。CREDITS.md が 18 アイコン |
| A20 | `git diff main -- src docs CREDITS.md \| grep -E '^\+[^+]' \| grep -nE '/Users/\|/home/'` | ヒットが本設計書の A20 の行(検査コマンド自身)だけ。設計書を差分に含まない場合は 0 件(grep の終了コード 1 を合格とする) |

## 12. 実挙動未確認の箇所

- §5.4 の手順 2: end slot の div でのネイティブ `stopPropagation` で、セーフゾーン・削除ボタンとも `close-menu`(適用)が起きないこと。あわせて、`md-ripple`・フォーカスへの副作用(A8・A9・A16)。コード上の伝播経路は §13 で確認済みで、実ブラウザでは未確認。
- §5.4 の手順 4: `Delete` キーで適用が起きずに削除確認が開くこと(A16)。
- メニュー内での削除ボタンへの `Tab` 到達(A16 で記録のみ)。
- メニューの `max-width` の値と、375px での表示(A13)。
- `md-divider` をメニュー内に置いたときの見た目。

## 13. 外部事実の確認記録

| 事実 | 実行したコマンド | 結果 |
| --- | --- | --- |
| Material Web の版 | `grep '"version"' node_modules/@material/web/package.json` | `"version": "2.5.0"` |
| 現行の Rule の項目数・保存版 | `grep -n "toHaveLength(15)" src/core/rule-preset.test.ts`、`src/core/rule-storage.ts` を読んだ | 89・90行に `toHaveLength(15)`。`RULE_STORAGE_VERSION = 3` で、版 1・2 の移行がある |
| `md-menu-item` のリスナー | `sed -n 115,125p node_modules/@material/web/menu/internal/menuitem/menu-item.js` | Shadow 内の `<li>` に `@click=${…onClick}`・`@keydown=${…onKeydown}` |
| close-menu を出す条件 | `sed -n 20,60p …/menu/internal/controllers/menuItemController.js`、`grep -n "KeydownCloseKey = " -A5 …/controllers/shared.js` | click で常に出す(`keepOpen` を除く)。keydown は `Escape`・`Space`・`Enter` だけ。`Delete`・`Backspace` では出さない |
| メニューの移動対象 | `sed -n 240,252p …/menu/internal/menu.js`、`sed -n 905,911p` 同 | `isItem` は `hasAttribute('md-menu-item')`。`getPossibleItems` は `slotItems`(`queryAssignedElements({flatten:true})`。既定スロットに直接割り当てられた要素) |
| `md-icon-button` の大きさ | `head -c 600 …/iconbutton/internal/standard-styles.css`、`grep -o "touch{[^}]*}" …/shared-styles.css`、`grep -o "state-layer-width[^;]*" …/standard-styles.css` | ホストの大きさは `--md-icon-button-state-layer-width/height`(既定 40px)。`.touch{position:absolute;height:max(48px,100%);width:max(48px,100%)}` |
| `Divider` の props | `sed -n 9,14p src/ui/md/Divider.tsx` | `ref`・`inset`・`className` だけ(`role` は無い) |
| `RuleSection` の制御版分岐 | `sed -n 20,36p src/ui/settings/RuleSection.tsx` | 3 つの props があると `RuleSectionView` を直接返す |
| アイコンの数 | `grep -c "export const SYMBOL" src/ui/icons/symbol-paths.ts`、`grep -n toHaveLength src/ui/icons/symbol-paths.test.ts`、`grep -n 17 CREDITS.md` | 17 個。テスト 63 行 `toHaveLength(17)`。CREDITS.md 35 行「17 アイコン分」 |
| `ButtonVariant` | `grep -n "ButtonVariant =" src/ui/md/Button.tsx` | `'filled' \| 'tonal' \| 'outlined' \| 'text'` |
| 赤なしの値 | `sed -n 1,3p src/core/rule.ts` | `0=赤なし` |
| Material Symbols `delete` Outlined 24px の path | 未実行 | 未確認(製造担当が既存アイコンと同じ出典から取得) |
| end slot からのネイティブ `stopPropagation` の実ブラウザ挙動 | 未実行(コードの読みだけ) | 未確認 |
