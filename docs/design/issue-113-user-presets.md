# Issue #113 利用者プリセットの名前付き保存 設計書

- 対象 Issue: #113(v2.1)
- 基準: `main` da28ce8(#196〜#198 マージ済み)
- 作業ブランチ: `claude/issue-113-user-presets-77ec3c`
- 状態: 第9版(UI監修2回目 2026-12-03 オーナー判断を反映。特例の高さを 32dp から 40dp(2.5rem)に改める。第8版: 削除用ダイアログの行とプリセットメニューの項目を詰める特例と、「削除する」を左に置く赤字の text ボタンにする。設計承認待ち)
- 第7版: 第6版へのレビュー13件の真偽判定結果を反映(ダイアログの開閉規則・削除用ダイアログの行間隔・テスト方針・バンドル混入時の扱い)
- 設計担当モデル: Claude Opus 5.5(`claude-opus-5-5`)

## 1. 目的と範囲

現在のルール(`Rule`。15項目)に名前を付けて端末に保存し、設定画面のプリセット行のメニューから適用・削除できるようにする。

- 範囲内:
  - 保存(新規・同名上書き)・削除・適用、プリセット行の状態表示への反映、保存形式と移行
  - `docs/requirements.md` §3.5 の【設計案】を【確定】に改める(§9.1)
  - 組み込みプリセット「ホロじゃんルール」のローカル役を「なし」に変える(§6A)
  - `Checkbox` ラッパーと `Dialog` の `onClosed` の追加(§5.4)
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
| `node_modules/@material/web` 2.5.0(menu・menuitem・dialog・checkbox・divider) | §5.4 の構造の根拠。確認記録は §13 |
| `src/ui/md/Dialog.tsx`・`src/ui/md/MdGallery.tsx:151-170` | `Dialog` の `actions` の使い方の手本 |
| `docs/design/issue-190-engine-acceptance.md` §6 | ツモ損・共通役牌ピルの基準を #113 で決め直す申し送り。案A で確定(§7) |

### 2.1 確定事項(ヒアリング済み。再検討しない)

1. 採用する。
2. 上限 10 件。操作は「保存」と「削除」のみ。名称変更は範囲外(拡張点のみ §9)。
3. 別キー `mj3calc.userPresets` に版付き配列(版は 1 開始)。各プリセットの Rule は `rule-storage.ts` の移行・検証を再利用し、壊れた 1 件だけを捨てる。Rule 版が上がったときの移行方針を定める。
4. UI は既存のプリセット行のメニューを拡張する。組み込みと利用者プリセットを区切って並べ、利用者プリセット各行に削除ボタン、末尾に「現在のルールを保存…」(名前入力ダイアログ)を置く。状態表示は一致したプリセット名(利用者プリセット名も)、一致なしは「カスタム」。(削除の部分は、2026-12-03 のオーナー判断で §2.1a の方式B と第6版の削除用ダイアログに置き換え済み)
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
- 追加依頼(1)(第2版〜第4版): 削除ボタンの左にセーフゾーン(8dp)を設ける。第4版では、削除ボタンのタップ領域を 48dp 未満(最低 40dp)としてよい例外も加えた。**第5版で方式B に切り替えたため、セーフゾーンと例外はどちらも外した**(オーナー判断 2026-12-03。§5.4)。
- UI監修(第8版。2026-12-03 オーナー指示): (1)「間隔が広すぎます。幅が取れるので、高さは特例対象にしてください」→ 削除用ダイアログの行の高さ・タップ領域の高さは 48dp を下回ってよく、行間隔も 8dp を下回ってよい(06号・requirements §4 の原則の特例)。詰めるのは削除用ダイアログの行と、プリセットメニューの項目(`.settings-preset-menu` に限る。共用 `Menu.tsx`・他のメニューは変えない。統括判断の追加)。(2)「ダイアログの削除するは赤字にし、左に持ってきてください。文字だけでいいです」→ 「削除する」を error 色の text ボタンにして「キャンセル」の左に置く。
- UI監修2回目(第9版。2026-12-03 オーナー判断): 削除用ダイアログの行とプリセットメニューの項目の高さを 32px(2rem)から **40px(40dp・2.5rem)** に改める。行間は 0 のまま。チェックボックスの state layer は実物の既定(40px)が行高と一致するため、上書きをやめる。
- 方式B(2026-12-03 オーナー判断): メニュー末尾の「プリセットを削除…」から削除用ダイアログを開く。メニューの行は押すと適用されるだけ。第6版のオーナー新指示(2026-12-03)で、ダイアログはチェックボックス付きの一覧と「削除する」「キャンセル」だけにした(複数を一度に削除できる。0 件選択では押せない。このダイアログが削除の確認を兼ねる)。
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
- `export const toStoredRule = (rule: Rule): StoredRule` を足す(`{ version: RULE_STORAGE_VERSION, rule: pickRule(rule) }`)。`serializeRule` はその `JSON.stringify` にする。型を合わせるため、`pickRule` の戻り値型を `Record<string, unknown>` から `Rule` に改める(`DEFAULT_RULE` のキーで写した値を `Rule` として返す。中身は変えない)。

### 4.3 読み込み(`loadUserPresets`)

1. `storage` が `null`・`undefined`、または `getItem` が例外を投げたら、空配列・`status: 'unavailable'`。`getItem` の戻り値が `null` なら空配列・`status: 'none'`。
2. JSON 解析に失敗した、オブジェクトでない、`version !== 1`、`presets` が配列でない、のいずれかなら空配列・`status: 'reset'`。保存データは書き換えない。
3. `presets` の要素のうち、次のどれかに当たるものは**その 1 件だけ捨てる**:
   - オブジェクトでない、`name` が文字列でない
   - 正規化後の名前が §2.2 に反する、または先に採用した要素と同名
   - `restoreStoredRule(element.stored).reset === true`
4. `issues` が出た(項目単位で補完した)要素は、捨てずに補完後の Rule で採用する。
5. 先頭から 10 件を採用する。
6. 採用する `name` は正規化後(前後の空白を除いた)文字列とする。元の値と違ったときは「補完した」に数える。
7. 1 件でも捨てた・補完したら `status: 'repaired'`、それ以外は `'ok'`。通知は出さない(Q5)。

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
/** names に含まれるものをすべて除く(順序は保つ) */
export const removeUserPresets: (presets: readonly UserPreset[], names: readonly string[]) => UserPreset[];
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
  remove: (names: readonly string[]) => boolean; // 複数を一度に削除して保存
};
```

- 初期値は `useState(() => loadUserPresets(safeLocalStorage()).presets)`。
- アプリ全体の状態(`src/ui/state`)には載せない。

### 5.4 UI

#### props の流れ

- `PresetRowProps` に次の 3 つを足す。いずれも**省略可能**で、未指定のときは利用者プリセット 0 件・保存と削除は何もしない(no-op)として描画する。
  - `userPresets?: readonly UserPreset[]`(既定は空配列)
  - `onSaveUserPreset?: (name: string) => void`
  - `onRemoveUserPresets?: (names: readonly string[]) => void`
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
line-height: var(--md-sys-typescale-body-large-line-height); /* 24px。A17 の 1 行判定に使う */
```

#### メニューの構成(上から)

1. 組み込み 2 件
2. 利用者プリセットが 1 件以上あるとき: `<Divider />` → 利用者プリセット(保存順)
3. `<Divider />` → 「現在のルールを保存…」(§2.2 の条件で `disabled`)→「プリセットを削除…」(利用者プリセット 0 件のとき `disabled`)

- メニューの行はすべて既存の `MenuItem` のまま使う。押すと、プリセットの行なら適用、末尾 2 つならそれぞれのダイアログを開く。`Menu.tsx` は変更しない。
- 項目は最大で 2 + 10 + 2 = 14 件、区切りは 2 本。`md-menu` は、画面に収まらないときは中でスクロールする想定(実挙動未確認。A16 で 10 件の状態を確かめる)。
- 区切りは `AppHeader.tsx:92` と同じく `<Divider />` をそのまま使い、`role` は付けない。`md-divider` は role を付けず、`md-menu` は `md-menu-item` 属性の無い要素を移動の対象にしないので、矢印キーでは飛ばされる(`menu.js:248-250`)。
- 見出しは付けない(AGENTS 3.2)。

**メニューの幅と 1 行省略(第5版レビュー指摘 2)**

- 実物の既定では 1 行省略にならない。
  - `item-styles.css` にあるのは `overflow:hidden; text-overflow:ellipsis` だけで、`white-space: nowrap` が無い。
  - `menu-styles.css` には `min-width: 112px` だけがあり、上限幅が無い。
- `Menu` に `className="settings-preset-menu"` を渡す(`MenuProps.className` は既存)。`settings.css` に次を書く。

```css
.settings-preset-menu {
  max-width: min(20rem, calc(100vw - 2rem));
}
.settings-preset-menu md-menu-item > [slot='headline'] {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

- `max-width` を `md-menu` のホストに当てると、`.menu{max-width:inherit}` で面に引き継がれる。
- **項目の高さの特例(第8版。統括判断 2026-12-03)**: 削除用ダイアログの行と同程度に詰める。理由は削除用ダイアログと同じ(横幅が十分あり、適用は押し誤っても別プリセットを選び直せば戻せる)。範囲は `.settings-preset-menu` の子孫に限り、共用の `Menu.tsx`・ヘッダーメニュー等の他のメニューは変えない。プリセット項目・「現在のルールを保存…」・「プリセットを削除…」はすべて同じ高さ(40px。第9版)にそろえる。区切り(`<Divider />`)は項目ではないので既定のまま。次を `settings.css` に足す(トークンは `menu-item-styles.css` の実物で確認。既定 container 56px・top/bottom 12px)。

  ```css
  .settings-preset-menu md-menu-item {
    --md-menu-item-one-line-container-height: 2.5rem;   /* 40px(第9版) */
    --md-menu-item-top-space: 4px;
    --md-menu-item-bottom-space: 4px;
  }
  ```
  - 総高の根拠(実物確認 第9版): `menu-item-styles.css` の項目は `box-sizing:border-box` で `min-height:var(--md-menu-item-one-line-container-height)`・`padding-top/bottom` が top/bottom-space。内容は headline 1 行(24px)なので 4+24+4=32px < 40px となり、総高は min-height の 40px で決まる。top/bottom-space を既定の 12px のままにすると 12+24+12=48px となり 40px に縮まないため、4px の上書きは必要(8px でもちょうど 40px だが、第8版の値を維持する)。
- 1 行省略(headline)と面の `max-width` は変えない。最大 14 項目(組み込み 2・利用者 10・保存・削除)で、面が画面内に収まるか、収まらなければ面の中でスクロールして最後の項目まで届くこと(A16)。
- A17 で、`[slot='headline']` の要素の `scrollWidth > clientWidth` と、面(`menu.getBoundingClientRect()`。`menu.js:518-523` が面の矩形を返す)が画面内にあることを確かめる。

#### 方式B(オーナー判断 2026-12-03)

- 第4版の方式A(メニューの行の end slot に削除ボタン)は採らない。理由は §13 の「方式A を採らない根拠」。
  - `md-menu` のタイプアヘッドが `Tab` でも動く。
  - end slot で click を止めると、ripple が押された状態のまま残る。
  - `@material/web` 2.5.0 に、メニューの行の中に副操作を置く部品が無い。
- 削除は、メニューの「プリセットを削除…」から開く削除用ダイアログで行う。
- 第6版で、ダイアログの中身をオーナーの新指示(2026-12-03)に合わせた。
  - チェックボックス付きの一覧と「削除する」「キャンセル」だけにする。
  - 第5版の「一覧/確認」の 2 表示・各行の削除 `IconButton`・48px 化の CSS・削除アイコンの追加は、すべて外した。
- セーフゾーンと、タップ領域 48dp 未満の例外も置かない。

#### 削除用ダイアログ(`src/ui/settings/DeletePresetDialog.tsx` 新規)

```ts
export interface DeletePresetDialogProps {
  open: boolean;
  presets: readonly UserPreset[];
  /** 「削除する」で、選んだ名前(保存順)を渡す。閉じるのは呼び出し側(open=false) */
  onDelete: (names: string[]) => void;
  /** 「キャンセル」で呼ぶ。閉じるのは呼び出し側(open=false) */
  onCancel: () => void;
  /** md-dialog の close イベント(Escape・背景クリックを含む)。§5.4「開閉」を参照 */
  onClose: () => void;
  /** closed イベント */
  onClosed: () => void;
}
```

**構成**

- `Dialog` の `headline` は「プリセットを削除」。
- 本文は `<div className="settings-dialog-options settings-preset-delete__list">`。
- 利用者プリセットごとに、次の行を保存順に並べる(`ChoiceDialogRow.tsx` の Radio と同じ組み方)。

  ```tsx
  <label htmlFor={id} className="settings-dialog-option">
    <Checkbox id={id} label={name} … />
    <span className="settings-dialog-option__label settings-preset-delete__name">{name}</span>
  </label>
  ```

  - `id` は `useId()` に添字を付けて作る。
  - `<label>` で包むので、名前の文字の上を押してもチェックが切り替わる。実物で確かめた仕組み:
    - `md-checkbox` は form-associated で、ホストへの click を `isActivationClick` で判定し、内側の `<input>` へ `dispatchActivationClick` する(`checkbox.js:13,62-67`)。
    - ブラウザは、label のクリックを labelable 要素(form-associated のカスタム要素を含む)への click として転送する。
    - **`<label>` に `onClick` を足さない**。足すと、ネイティブの転送と二重にトグルされる。
  - 開くたびに、全件を未選択から始める(選択は `DeletePresetDialog` の state。`open` が true になったときに空にする)。
- `actions` は「削除する」(`text`。`className="settings-preset-delete__confirm"`。1 件も選んでいないとき `disabled`)と「キャンセル」(`text`)(第8版。UI監修)。
  - ボタンの並びは「削除する」→「キャンセル」(左が「削除する」)。DOM 順も同じにする。
  - 「削除する」の文字色は error。`src/ui/md/Button.tsx` は変更しない(`className` は既に host へ渡る。`Button.tsx` の `md-text-button` 分岐)。色は次の CSS で host のトークンを上書きする。
    ```css
    .settings-preset-delete__confirm {
      --md-text-button-label-text-color: var(--md-sys-color-error);
      --md-text-button-hover-label-text-color: var(--md-sys-color-error);
      --md-text-button-focus-label-text-color: var(--md-sys-color-error);
      --md-text-button-pressed-label-text-color: var(--md-sys-color-error);
      --md-text-button-hover-state-layer-color: var(--md-sys-color-error);
      --md-text-button-pressed-state-layer-color: var(--md-sys-color-error);
    }
    ```
  - 無効時は `--md-text-button-disabled-label-text-color`(既定 on-surface)と `disabled-label-text-opacity`(0.38)が別トークンで効くため、上書きしなければ MD3 の無効表現(on-surface 38%)になる。**`disabled-*` のトークンは上書きしない**。`color` プロパティを直接当てない(無効時も赤になる)。
  - 「削除する」で、選んだものを一度に削除して閉じる。
- **このダイアログ自体が削除の確認を兼ねる**(Q7 を満たす)。二段目の確認は置かない。「キャンセル」・Escape・背景クリックでは何も削除せずに閉じる。
- 名前の行はチェックの切り替えだけで、適用はしない(第5版レビュー指摘 4 は、オーナー新指示で解消)。

**フォーカス**

- `Checkbox` は `delegatesFocus: true`(`checkbox.js:166`)。そのため `md-dialog` を開いた直後は、ネイティブ `<dialog>` の既定で 1 行目のチェックボックスにフォーカスが入る見込み(A15 で確かめる)。

**CSS(`settings.css`)**

- `.settings-dialog-options`(`settings.css:142-145`)と `.settings-dialog-option`(147-154)は既存のものを使う。
  - `.settings-dialog-option` は `min-height: 3rem; padding: 0.5rem 0; gap: 0.75rem; cursor: pointer`。
- 名前の文字は、既存の `.settings-dialog-option__label`(167-171。body-large・`--md-sys-color-on-surface`)を使う。
- 次を追加する。

  ```css
  .settings-preset-delete__list { gap: 0; }   /* 第8版: 行間 0(特例) */
  .settings-preset-delete__list > .settings-dialog-option {
    min-height: 2.5rem;   /* 行高 40px(特例。第9版) */
    padding: 0;
  }
  .settings-preset-delete__name {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ```

**タップ領域**

- 行全体(`<label>`)が 1 つのターゲット。第8版で特例とし(オーナー判断 2026-12-03)、**高さ 40px(40dp。第9版)・行間 0**・幅は行全体(ダイアログ内幅いっぱい)。
- 上書きは削除用ダイアログ専用の `.settings-preset-delete__list` の子孫セレクタで行う。共有の `.settings-dialog-option`(`ChoiceDialogRow` の Radio でも使う)そのものは変えない。既存の `ChoiceDialogRow` は本 Issue では触らない。
- チェックボックスの host は 18px(`--md-checkbox-container-size` 既定)で 40px の行に収まる。state layer は既定 40px で行高と一致し隣の行に重ならないので、`--md-checkbox-state-layer-size` は上書きしない(第9版で第8版の 32px 上書きを削除)。`touch-target` 属性は付けない(付けると `wrapper` 時に 48px の margin が入る)。
- 変更の経緯(第9版): UI監修前の当初案の実測は、プリセットメニューの項目が 56px(`md-menu-item` の既定。上下 padding 12px・行高下限 56px)、削除用ダイアログの行が約 64px(共有 `.settings-dialog-option` の `min-height: 3rem` + 上下 padding 0.5rem 由来)に行間 gap 8px が加わって 72px 刻みだった(設計書は「48px 以上・行間 8px」としていたが、実際はそれを超過していた)。第8版で 32px・行間 0 に詰め、UI監修2回目でオーナーがこの実測を伝えられたうえで「40px のまま」と確定した(2026-12-03)。
- 根拠と限界: 高さ 40px は WCAG 2.2 AA(24px)を満たし AAA(44px)は満たさない。行全体が `<label>` なので名前の文字の上も押せ、横幅が広いので押し誤りは縦方向に限られる。誤って隣の行を押してもチェックが切り替わるだけで、削除は「削除する」を押すまで起きない(取り消せる)。保存ダイアログの入力欄・ボタン・他のメニューには広げない(プリセットメニューの項目は同じ特例の対象)。
- requirements §4 の例外の表に 1 行足す(§9.1)。

#### `Checkbox` ラッパー(`src/ui/md/Checkbox.tsx` 新規)

`src/ui/md` には checkbox のラッパーが無い(`ls src/ui/md`)。`Radio.tsx` と同じ形で作る。

```ts
import { MdCheckbox } from '@material/web/checkbox/checkbox.js';
const REGISTERED = [MdCheckbox] as const;
export const __registered = REGISTERED;

export interface CheckboxProps {
  ref?: React.Ref<HTMLElement> | undefined;
  id?: string | undefined;
  checked: boolean;
  disabled?: boolean | undefined;
  /** aria-label として md-checkbox に渡す(ChoiceDialogRow の Radio と同じく、label で包む場合も付ける) */
  label?: string | undefined;
  onCheckedChange: (checked: boolean) => void;
  className?: string | undefined;
}
```

- `checked` は `useLayoutEffect` でプロパティとして入れる(`Radio.tsx` と同じ)。
- `change` イベントで `onCheckedChange(el.checked)` を呼ぶ。`md-checkbox` は内側の input の `change` を host へ再発火する(`checkbox.js:136-137`)。
- `'md-checkbox'` の JSX 型は、`Radio.tsx:10-26` の `'md-radio'` と同じく **`Checkbox.tsx` の中で `declare module 'react'` でインラインに定義する**。`jsx.d.ts` は変更しない(第6版レビュー指摘 7)。
- `src/ui/md/index.ts` に `Checkbox`・`CheckboxProps` を足す。利用側は 06号 3 のとおり、バレル(`../md`)から import する。
- `<md-checkbox>` の生タグは `src/ui/md/Checkbox.tsx` の中だけに置く(C2-S01。`md-static.test.ts:26`)。

**バンドル(09号)**

- 基準値:
  - 09号の現在の基準値は **131,391 B**(main 5ed4937)。
  - 本 worktree では実測できなかった。`wasm/*/pkg` が無く、`npm run build` を実行できないため。製造担当が `main` で実測して基準値とする(A23)。
- 増分の見込み:
  - `DeletePresetDialog`・`Checkbox` は設定画面だけで使う。設定画面は遅延読み込み(`App.tsx:18`)なので、**初回 JS の増分は 0 B** と見込む。
  - `package.json` の `sideEffects` は `["*.css"]` だけで、バレルの未使用の再エクスポートは初回 JS から落ちる想定。
  - 設定画面のチャンクは、`md-checkbox` の分が約 +1,300 B。根拠は esbuild の積算で、33,649 B → 34,916 B(+1,267 B)。
  - ほかのコードの分は、+2,000 B 程度とみる(根拠の弱い見込み)。
- 目標値: 初回 JS は 131,391 B(+0 B)。設定画面のチャンクは基準 + 約 3,300 B。
- **初回 JS に `md-checkbox` が入った場合の扱い**(第6版レビュー指摘 5):
  - **製造担当**: A23 と同じ手順で実測する。入っていたら、09号 6 に従い原因を調べる。
    - 06号 3(バレル経由の import)を守ったまま除けるなら、除く。例: 初回 JS の側でバレルからの import を見直す。
    - 除けないとき、バレルを迂回する直接 import は 06号の例外になる。製造担当は自分で決めず、統括へ報告する(統括からオーナーへ相談)。
  - **検収担当**: コードを修正しない。A23 で記録し、混入があれば 09号 7 に従って PR と統括への報告に書く。

#### 保存ダイアログ(`src/ui/settings/SavePresetDialog.tsx` 新規)

```ts
export interface SavePresetDialogProps {
  open: boolean;
  value: string;                       // 入力値(PresetRow が持つ)
  onValueChange: (value: string) => void;
  onSubmit: () => void;                // 「保存」・Enter(検査に反するときは呼ばない)。閉じるのは呼び出し側
  onCancel: () => void;                // 「キャンセル」。閉じるのは呼び出し側
  onClose: () => void;                 // close イベント
  onClosed: () => void;                // closed イベント
}
```

- 構成:
  - `headline` は「現在のルールを保存」。
  - 本文は名前の入力欄 `<input type="text" className="settings-preset-save__input">`。`aria-label="名前"`・`enterKeyHint="done"`。
  - エラー文(`<p className="settings-preset-save__error">`。`--md-sys-color-error`、body-small)は、21 文字以上なら「20文字以内」、組み込みと同名なら「組み込みのプリセットと同じ名前です」。空・空白のみのときは出さない。
  - `actions` は「キャンセル」(`text`)と「保存」(`filled`。検査に反するときは disabled)。
- Enter:
  - `onKeyDown` で `e.key === 'Enter'` かつ **`!e.nativeEvent.isComposing`** のときだけ `onSubmit` を呼ぶ。IME の変換確定の Enter では保存しない。
- 入力欄の CSS:

  ```css
  .settings-preset-save__input {
    box-sizing: border-box;
    width: 100%;
    height: 48px;
    padding: 0 0.75rem;
    border: 1px solid var(--md-sys-color-outline-variant);
    border-radius: var(--md-sys-shape-corner-small);
    background: transparent;
    color: var(--md-sys-color-on-surface);
    font: inherit;
  }
  .settings-preset-save__input:focus {
    outline: 2px solid var(--md-sys-color-primary);
  }
  ```

  - 枠線・角丸のトークンは `settings-point-field__input`(`settings.css:328-329`)と同じにする。幅と寄せが違う(5 桁の右寄せ用)ので、クラス自体は流用しない。
- フォーカス:
  - React 19 は `autoFocus` を DOM の属性にしない(`react-dom-client.development.js:21870`)。
  - そこで、`<input>` の ref コールバックで `el?.setAttribute('autofocus', '')` を付け、`md-dialog` の `showModal()` 後の `querySelector('[autofocus]')?.focus()`(`dialog.js:150-159`)に任せる。

**上書き確認ダイアログ**: `PresetRow.tsx` の中に `Dialog` で置く。

| 項目 | 内容 |
| --- | --- |
| headline | 「名前」を上書きしますか |
| actions | 「キャンセル」(`text`)・「上書き」(`filled`) |
| 「キャンセル」・Escape・背景クリック | 入力値を保ったまま保存ダイアログへ戻る |
| 「上書き」 | 差し替えて、すべて閉じる |

#### ダイアログの開閉とフォーカスの戻し

**実物の挙動**(`dialog.js:36-49,174-199,286-293,307-321`):

- `close()` は次の順に進む。
  1. `close` イベントを出す(190行。この時点では `isOpen` はまだ true)
  2. 閉じるアニメーションを待つ(195行)
  3. `dialog.close()`(196行)
  4. `this.open = false`(197行)
  5. `closed` イベントを出す(198行)
- Escape・背景クリックは、`open` を介さずに `close()` を直接呼ぶ。
- `set open(false)` は、`isOpen` が true のときだけ `close()` を呼ぶ。
- そのため、**Escape・背景クリックの `close` の後、アニメーション中に React から `open={false}` を渡すと、`close()` が 2 回目に走る**。その結果、`close`・`closed` が二重に出て、アニメーションが中断される(第6版レビュー指摘 1)。

**規則**(`PresetRow` が守る):

1. 開いているダイアログは `const [dialog, setDialog] = useState<'none' | 'save' | 'overwrite' | 'delete'>('none')`。閉じた後の行き先は **`const nextRef = useRef<'none' | 'save' | 'overwrite' | 'anchor'>('none')`**(イベントリスナーから読むので ref で持つ)。
2. **ボタンで閉じるとき**(保存・キャンセル・上書き・削除する):
   - 先に `nextRef.current` を下表の値にし、その後 `setDialog('none')` にする。
   - React が `open={false}` を渡し、`set open(false)` が `isOpen = false` にしてから `close()` を 1 回呼ぶ。
3. **`onClose`(`close` イベント)では `dialog` を変えない**。`nextRef.current === 'none'` なら、Escape・背景クリックによる閉じなので、下表の Escape の行の値を入れる。
4. **`onClosed`(`closed` イベント)で後始末する**。
   - `setDialog('none')`。Escape の経路ではここで初めて `open={false}` になるが、`isOpen` はすでに false なので setter は何もしない。
   - そのうえで、`nextRef.current` に応じて次のどれかを行う。
     - `'save'`・`'overwrite'`: `setDialog(そのダイアログ)`。前のダイアログが閉じ切った後なので、2 枚が同時にモーダルにならない。
     - `'anchor'`: `anchorRef.current?.focus()`。保存系なら入力値を消す。
   - 最後に `nextRef.current = 'none'`。

| 閉じる契機 | `nextRef` |
| --- | --- |
| 保存ダイアログで「保存」を押し、同名あり | `'overwrite'` |
| 保存ダイアログで「保存」を押し、同名なし(保存してから) | `'anchor'` |
| 保存ダイアログで「キャンセル」・Escape・背景クリック | `'anchor'`(入力値を消す) |
| 上書き確認で「キャンセル」・Escape・背景クリック | `'save'`(入力値を保つ) |
| 上書き確認で「上書き」(差し替えてから) | `'anchor'` |
| 削除用ダイアログで「削除する」(削除してから)・「キャンセル」・Escape・背景クリック | `'anchor'` |

`Dialog.tsx` の変更:

- `onClosed?: () => void` を足す。`closed` イベントを購読し、`onClose` と同じ書き方にする。
- `open` の渡し方(`useLayoutEffect` で `el.open = open` と JSX の `open={open}`)は変えない。上の規則 2〜4 で、二重の `close()` は起きない。
- 変更対象に `src/ui/md/Dialog.tsx` を加える(§6)。

#### 色・タップ領域

- 色はすべて `--md-sys-color-*` トークン(エラー文は `--md-sys-color-error`)。
- タップ領域(06号・requirements §4 の原則 48dp。例外は削除用ダイアログの行だけ。第8版):
  - メニュー項目は `.settings-preset-menu` に限り高さ 40px(特例。上記「メニューの構成」)。
  - 削除用ダイアログの行は高さ 40px・行間 0(特例。上記「タップ領域」)。入力欄は高さ 48px 以上。
  - ダイアログのボタンは `md-*-button` の既定。

### 5.5 削除アイコン

第6版で、削除用ダイアログから各行の削除ボタンを外したため、削除アイコンは追加しない。`src/ui/icons`・`CREDITS.md` は変更しない(第5版の §5.5 は廃止)。

## 6. 変更対象ファイルと #112(牌画像のダークテーマ)との重なり

- 本 Issue の変更対象:
  - docs: `docs/requirements.md`・`docs/mahjong-rules.md`
  - core: `src/core/rule-storage.ts`・`src/core/rule-preset.ts`・`src/core/user-presets.ts`(新規)と各テスト
  - settings: `src/ui/settings/`(`PresetRow.tsx`・`RuleSection.tsx`・`SavePresetDialog.tsx`・`DeletePresetDialog.tsx`(新規)・`use-user-presets.ts`・`index.ts`・`settings.css`)と各テスト
  - md: `src/ui/md/Checkbox.tsx`(新規)・`src/ui/md/Checkbox.test.tsx`(新規)・`src/ui/md/Dialog.tsx`(`onClosed` の追加)・`src/ui/md/index.ts`
- #112 は牌画像とテーマが対象で、重なる見込みは低い。
- ただし #112 が設定画面や md の共用部品に手を入れる場合は、`src/ui/settings/settings.css`・`src/ui/md/index.ts`・`src/ui/md/Dialog.tsx` で衝突しうる。後からマージする側が rebase で解消する。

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
| `rule-preset.test.ts` 98〜100行(テスト全体は 96〜101行) | `{...createDefaultRule(), localYakuSet:'holojan'}` は変更後も custom | 変更不要 |
| `src/ui/settings/PresetRow.test.tsx`・`RuleSection.test.tsx` | `HOLOJAN_RULE` を参照するだけで、値には依存しない | §6A としての変更は不要(PresetRow.test.tsx は §8 の別理由で改める) |
| `src/core/rule.ts:47,53`、`rule.test.ts`・`result.test.ts`・`situation-rules.test.ts`・`premise-rules.test.ts`・`local-yaku.test.ts`・`rule-storage.test.ts` の `'holojan'` | ローカル役の選択肢としての値で、プリセットではない | 変更不要 |
| `src/core/rule-items.ts:170` | ローカル役の選択肢「ホロじゃん」 | 変更不要 |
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
  - 名前 `" 家ルール "` は「家ルール」として採用し、`repaired` になる
  - 11 件以上は 10 件に切る
  - 保存→読み込みの往復
  - `upsertUserPreset` の上書きで位置を保つ、`removeUserPresets`(複数削除・存在しない名前は無視)
  - `validatePresetName`: `'\u{1F004}'.repeat(20)` は可(`[...s].length === 20`・`s.length === 40`)、21 個は `'too-long'`
- `src/core/rule-storage.test.ts`: 既存のケースはそのまま通す。`restoreStoredRule`・`toStoredRule` の単体テストを足す。
- `src/core/rule-preset.test.ts`: `matchPreset`(組み込み優先・利用者一致・custom)を足す。I197-P01 を §6A.2 のとおり改める。
- `src/ui/settings/PresetRow.test.tsx`(**既存ファイル**):
  - I197-preset-menu は新しい props を渡さずに呼んだまま残す(新 props は省略可能なので型エラーにならない)。項目数の期待値とコメントを下記のとおり改める。
  - 新規ケースを足す: 利用者プリセット名の状態表示、利用者 0 件では区切りが 1 つ・1 件以上では 2 つ、「現在のルールを保存…」の disabled 条件(一致時・10 件時)、「プリセットを削除…」の disabled 条件(0 件時)。
  - I197-preset-menu の項目数は `2` → `4`(組み込み 2 件 +「現在のルールを保存…」+「プリセットを削除…」)。
- `src/ui/settings/DeletePresetDialog.test.tsx`(新規。`// @vitest-environment happy-dom`。`md-checkbox` は `attachInternals` を使うので、`PresetRow.test.tsx:8-27` と同じシムを置く):
  - 行数と順。各行が `<label htmlFor>` で `md-checkbox`(同じ `id`)と名前を包んでいること。
  - 開いたとき全件未選択で、「削除する」が disabled。
  - actions の並び: 1 つ目が「削除する」で `md-text-button` かつ class `settings-preset-delete__confirm`、2 つ目が「キャンセル」。
  - **`md-checkbox` に `checked = true` を入れて `change` を dispatch する**と選択状態が変わり、「削除する」で、選んだ名前が保存順で `onDelete` に 1 回渡ること。
  - 「キャンセル」で `onCancel` が呼ばれ、`onDelete` が呼ばれないこと。
  - happy-dom 21.0.4 の `HTMLLabelElement.control` は `INPUT`・`BUTTON` 等だけを対象とし、`md-checkbox` を返さない。そのため **label のクリックによるトグルは単体テストで検証しない**(A9 の実ブラウザに委ねる)。テストを通すために `<label onClick>` を足してはならない(§5.4)。
  - `md-dialog` の開閉・フォーカス・`closed` の順序も happy-dom では再現しきれないので、A4・A7・A10〜A15 に委ねる。
- `src/ui/md/Checkbox.test.tsx`(新規。happy-dom・同じシム): `checked` の反映、host の `change` で `onCheckedChange(el.checked)` が呼ばれる、`label` が `aria-label` になる。
- `src/ui/md/Dialog` の `onClosed`: `PresetRow.test.tsx` に、`md-dialog` へ `closed` を dispatch すると `onClosed` が呼ばれ、`nextRef` に応じて次のダイアログが開く・ボタンへフォーカスが戻るケースを足す(`close` イベントでは `dialog` の state が変わらないことも確かめる)。
- `src/ui/md/md-static.test.ts`: 既存の C2-S01〜S04 が通る(`<md-checkbox>` は `Checkbox.tsx` の中だけ)。

## 9. 後続Issueへの引き継ぎ

- `RULE_STORAGE_VERSION` を上げる Issue は、`restoreStoredRule` に旧版の移行を足すこと。`mj3calc.rule` と利用者プリセットの両方に効く。
- 名称変更を足す場合:
  - `renameUserPreset(presets, from, to)` を足す。
  - 削除用ダイアログを「プリセットを管理」に広げ、各行に編集の `IconButton` を兄弟として並べる。行の `<label>` との間隔は 8dp 以上にする。
  - `SavePresetDialog` を初期値付きで再利用する。
  - 保存形式は変わらない。
- #190 の申し送りは「#113 で検討し、`DEFAULT_RULE` 比較のままと決めた」として閉じる(統括)。
- `docs/design/issue-197-holojan-set.md` の `HOLOJAN_RULE` の記述は旧仕様。本書 §6A を正とする。

### 9.1 `docs/requirements.md` §3.5 の改訂(製造範囲)

- 改める行: 「- 【設計案】よく使う組み合わせを名前付きのプリセットとして保存できる(v2 以降。採否を含めて Issue #113 の着手時に決める)」
- 改めた後: 「- 【確定】よく使う組み合わせを名前付きのプリセットとして端末に保存できる(上限 10 件。保存・削除。Issue #113)」
- 冒頭の更新日の行に、Issue #113 の改訂を追記する。

§4 のタップ領域の例外の表(83〜88行。#165 の行の後)に次の 1 行を足す(第8版。第9版で高さを 40dp に改訂):

「| 設定画面のプリセットメニューの項目と、プリセット削除ダイアログの一覧の行(チェックボックスと名前。行全体が 1 つのターゲット) | 高さ 40dp(2.5rem)・幅は項目・行の全体 | 例外(0dp) | 横幅が十分にあるため縦 40dp でも押しやすさを確保でき(2026-12-03 オーナー判断)、WCAG 2.2 AA(24px)を満たし AAA(44px)は満たさない。誤って押しても、メニューは別のプリセットを選び直せば戻り、ダイアログはチェックが切り替わるだけで削除は「削除する」で確定する。この 2 か所のみに適用し、他のメニュー・ダイアログには広げない | #113 |」

## 10. 統括への確認事項

- なし。Q1〜Q10・方式B・削除用ダイアログの形は、オーナー判断で確定している(第5版レビュー指摘 4 の「主の行ボタン」の論点は、第6版の新指示で解消した)。

## 11. 受け入れ条件

前提:
- `npm run build:wasm` 済み。
- UI は `npm run build` → `npx vite preview --port <空きポート> --strictPort`(dev サーバーでなく本番ビルド)で、幅 375px で確かめる。
- localStorage はブラウザのペインの `javascript_tool` で読み書きする。
- 「別のルールにする」は、そのつど赤ドラ・ツモ損などを変えて、どのプリセットとも一致しない状態(状態表示「カスタム」)にすることを指す。
- 「ボタンにフォーカス」は `document.activeElement?.matches('.settings-preset-row__menu-btn')` が true であることを指す。
- 項目は番号順に実行する。最後に、起動したサーバーを PID で止める。

| # | 手順 | 合格 |
| --- | --- | --- |
| A1 | `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` | すべてエラーなし |
| A2 | `npx vitest run src/core/user-presets.test.ts src/core/rule-storage.test.ts src/core/rule-preset.test.ts src/ui/settings/PresetRow.test.tsx src/ui/settings/DeletePresetDialog.test.tsx src/ui/md/Checkbox.test.tsx src/ui/md/md-static.test.ts` と `git diff main -- src/core/rule-storage.test.ts src/ui/md/Menu.tsx` | 合格し、§8 の各ケースがある。rule-storage.test.ts の差分は import の追記(Biome による組み替えを含む)と新規ケースの追加だけで、既存の `test`/`it` ブロックの中身に変更・削除がない。`Menu.tsx` の差分が空 |
| A3 | `localStorage.clear()` → 再読込 → 設定画面のプリセットメニューを開く | 組み込み 2 件・区切り 1 つ・「現在のルールを保存…」(disabled)・「プリセットを削除…」(disabled)だけ |
| A4 | 赤ドラを「赤なし」に変える(状態表示「カスタム」)→「現在のルールを保存…」→ 名前「 テスト1 」を入れて **Enter** | 開いた直後に `document.activeElement` が名前の input。Enter で保存され、閉じた後はボタンにフォーカス。状態表示が「テスト1」。`JSON.parse(localStorage.getItem('mj3calc.userPresets'))` が `{version:1, presets:[{name:'テスト1', stored:{version:3, rule:{…15項目, red:0}}}]}` |
| A5 | 別のルールにする → 保存ダイアログを開く。名前を空・空白のみ・`'\u{1F004}'.repeat(21)`・「ホロじゃんルール」の順に入れる。続けて `'\u{1F004}'.repeat(20)` を入れて「保存」 | 前の 4 つはいずれも「保存」disabled。空・空白のみではエラー文が出ず、21 個と組み込み同名ではエラー文が出る。20 個は保存でき、件数 2 |
| A6 | 雀魂・一番街ルールを適用 → メニューで「テスト1」を選ぶ | ルールが赤なしになり、状態表示「テスト1」 |
| A7 | ツモ損を変える → 保存ダイアログで「テスト1」と入れて「保存」→ 上書き確認で「キャンセル」→ 戻った保存ダイアログで「保存」→ 上書き確認で `Escape` → もう一度「保存」→「上書き」 | 「キャンセル」と `Escape` の後は、どちらも上書き確認が閉じ切ってから保存ダイアログが開き、「テスト1」が入ったまま、input にフォーカスがあり、保存データは変わっていない(2 枚が同時に開かない: `document.querySelectorAll('md-dialog[open]').length <= 1` を各時点で確認)。「上書き」の後は件数 2 のまま、「テスト1」の `rule.tsumoLoss` が新しい値で位置は先頭のまま、閉じた後はボタンにフォーカス |
| A8 | 雀魂・一番街ルールを適用 → メニューの「プリセットを削除…」 | メニューが閉じ、削除用ダイアログが開く。「テスト1」と 🀄×20 の 2 行が保存順に並び、どちらも未選択。「削除する」が disabled。`mj3calc.rule` は変わらない |
| A9 | A8 の続き。2 行目の名前の文字の上をクリック → もう一度クリック → チェックボックス自体をクリック | 名前のクリックでチェックが切り替わる(オン → オフ)。チェックボックスのクリックでもオンになる。オンの間だけ「削除する」が押せる。`mj3calc.rule` は変わらない |
| A10 | A9 の続き(2 行目がオン)。「キャンセル」→ もう一度「プリセットを削除…」 | 何も削除されず、閉じた後はボタンにフォーカス。開き直すと全件が未選択 |
| A11 | 削除用ダイアログで各行(`label.settings-dialog-option`)と各 `md-checkbox` の `getBoundingClientRect()` を見る。あわせて設定画面の既存の選択ダイアログ(`ChoiceDialogRow`。例: ローカル役)の行の高さを見る | 削除用ダイアログの各行の高さが 40px(±1px)、隣り合う行の間隔(下の top − 上の bottom)が 0(±0.5px)、行の幅がダイアログ内幅いっぱい(名前の文字の上も行の矩形内)。チェックボックスが行の矩形内に収まる。`grep -c "md-checkbox-state-layer-size" src/ui/settings/settings.css`(パスは実際の settings.css)が 0(上書きしない。既定 40px)。既存の選択ダイアログの行は高さ 48px 以上のまま(共有クラスが変わっていない) |
| A12 | 2 行ともオンにして「削除する」 | 2 件とも消えて `presets` が空配列。ダイアログが閉じ、閉じた後はボタンにフォーカス。メニューを開くと「プリセットを削除…」が disabled |
| A13 | 別のルールで「テスト2」、さらに別のルールで「テスト3」を保存 → 削除用ダイアログを開き、「テスト3」だけオンにして「削除する」 | 「テスト3」だけが消え、「テスト2」は残る |
| A14 | `Escape`・背景クリック: 削除用ダイアログを開き、「テスト2」をオンにして `Escape` → もう一度開いて背景をクリック | どちらも何も削除されずに閉じ、閉じた後はボタンにフォーカス |
| A15 | キーボード(前提: 利用者プリセットは「テスト2」1 件): 雀魂・一番街ルールを適用 → ボタンに `Tab` で移り `Enter` → 矢印で「プリセットを削除…」へ移って `Enter` → 開いた直後の `document.activeElement` を見る(チェックボックスでなければ `Tab` でチェックボックスへ移る)→ `Space` → `Tab` で「削除する」へ(行が 1 件なので 1 回)→ `Enter` | 開いた直後のフォーカスを記録する(チェックボックスなら §5.4 の見込みどおり)。`Space` でチェックがオンになる。`Tab` 1 回で「削除する」にフォーカスがある(「キャンセル」より先)。`Enter` で「テスト2」が消えて件数 0、閉じた後はボタンにフォーカス。途中で `mj3calc.rule` は変わらない |
| A16 | `localStorage.setItem` で、すべて異なる Rule の利用者プリセットを 10 件入れて再読込 → 別のルールにしてメニューを開く | 10 件が保存順に並び、「現在のルールを保存…」が disabled、「プリセットを削除…」が押せる。項目は 14 個(組み込み 2・利用者 10・保存・削除)で、幅 375px・高さ 667px と 812px の両方で、面(`.settings-preset-menu` の矩形)が画面内に収まる(`top >= 0`・`bottom <= innerHeight`)か、面の中でスクロールして最後の項目(「プリセットを削除…」)まで届く。1 行省略は A17 のとおり |
| A17 | 幅 375px。A16 の 10 件のうち 1 件の名前を「あ」×20 にした状態で再読込 → そのプリセットを適用 → プリセット行・メニュー・削除用ダイアログを順に表示 | (1) 「あ」×20 の項目について、状態表示(`.settings-preset-row__label`)、メニュー項目(`.settings-preset-menu md-menu-item > [slot='headline']` のうち、その名前のもの)、削除用ダイアログの名前(`.settings-preset-delete__name` のうち、その名前のもの)のそれぞれで `scrollWidth > clientWidth`。(2) 状態表示の高さが `getComputedStyle(el).lineHeight`(24px)と等しい(±1px)。(3) screenshot で末尾が「…」。(4) `document.documentElement.scrollWidth <= 375`。(5) メニューは `document.querySelector('.settings-preset-menu').getBoundingClientRect()`(面の矩形)が `width > 0`・`left >= 0`・`right <= 375`。(6) ダイアログは `mdDialog.shadowRoot.querySelector('dialog').getBoundingClientRect()` が `width > 0`・`left >= 0`・`right <= 375`(ホストは `display: contents` で矩形が 0 になるため、ホストでは測らない) |
| A18 | `presets` に、正常 1 件・`stored.version: 99` 1 件・`name: 5` 1 件・`stored.version: 1`(v1 形式で `localYaku: true`)1 件・名前 `" 家ルール "` 1 件を入れて再読込 | 正常・v1・「家ルール」(前後の空白なし)の 3 件だけが表示される。v1 のものを適用するとローカル役が一番街。例外・白画面なし |
| A19 | `mj3calc.userPresets` に `"{"` を入れて再読込 | 0 件で表示され、設定画面が通常どおり動き、`mj3calc.rule` は影響を受けない |
| A20 | プリセットメニューの各 `md-menu-item`(プリセット・「現在のルールを保存…」・「プリセットを削除…」)、ヘッダーのメニューの項目、保存ダイアログの入力欄の `getBoundingClientRect()` | プリセットメニューの項目がすべて高さ 40px(±1px)。ヘッダーのメニューの項目は 48px 以上のまま。入力欄は 48px 以上。`git diff main -- src/ui/md/Menu.tsx` が空 |
| A21 | ライト・ダーク両方で、保存ダイアログ・上書き確認・削除用ダイアログ(チェックのオン・オフ両方)・メニューを screenshot。`git diff main -- src \| grep -E '^\+[^+]' \| grep -E '#[0-9a-fA-F]{3,8}\b'` | 文字・エラー文・チェックボックスが読める。grep のヒットが Issue 番号(`#113` 等)とテストの文字列だけで、色の HEX が無い(ヒットは目視で判定。0 件〔grep の終了コード 1〕も合格) |
| A22 | `npx vitest run src/core/rule-preset.test.ts` と `grep -n "localYakuSet" src/core/rule-preset.ts` → 画面: 設定画面で「ホロじゃんルール」を適用 | テスト合格。`HOLOJAN_RULE` の定義に `localYakuSet` が無く、I197-P01 で `DEFAULT_RULE` との差分が `roundedMangan`・`tenhoDoubleYakuman` の 2 項目だけ。画面では、状態表示「ホロじゃんルール」、ローカル役「なし」、切り上げ満貫あり、天和時のダブル役満は和了牌。ローカル役をホロじゃんに変えると「カスタム」になり、選択肢に「ホロじゃん」が残っている |
| A23 | バンドル(09号)。**main 側**: `BASEWT=$(mktemp -d)/base`、`git worktree add --detach "$BASEWT" main`、`ln -s "$(pwd)/node_modules" "$BASEWT/node_modules"`、`cp -R wasm/decomposer/pkg "$BASEWT/wasm/decomposer/pkg"`、`cp -R wasm/engine/pkg "$BASEWT/wasm/engine/pkg"`、`(cd "$BASEWT" && npm run build)`。**本ブランチ側**: `npm run build`。両方で、`dist/index.html` の `<script type="module" src>`・`<link rel="modulepreload" href>` が指す JS を `gzip -9 -c <file> \| wc -c` で合計する。設定画面のチャンク(`dist/assets/SettingsScreen-*.js`)も同じく測る。本ブランチの初回 JS に `grep -l "md-checkbox"` を当てる。**後始末**: `rm "$BASEWT/node_modules"`(リンクだけ)→ `git worktree remove "$BASEWT"`、`git worktree list` に残らない | 記録項目(不合格にしない。**検収担当はコードを修正しない**)。基準値・実測値・増分・積算(初回 +0 B、設定画面チャンク約 +3,300 B)との差を記録する。初回 JS に `md-checkbox` が含まれていたら、混入として PR と統括への報告に書く(09号 7。是正は §5.4 のとおり製造側で行う) |
| A24 | `git diff main -- docs/mahjong-rules.md docs/requirements.md` と `git diff --stat main -- CREDITS.md src/ui/icons` | mahjong-rules.md 10行の差分の句がローカル役なしに改まり、固定値・ノーテン罰符・公式未照合の注記が残り、#113 の改訂注記と更新日の追記がある。requirements.md §3.5 の該当行が【確定】になり、更新日の追記がある。§4 の例外の表には §9.1 の 1 行(#113。プリセット削除ダイアログの行)だけが足され、既存の行は変わっていない。`CREDITS.md`・`src/ui/icons` は差分なし |
| A26 | 削除用ダイアログを開き(ライト・ダーク両方)、0 件選択と 1 件選択の状態で「削除する」(`.settings-preset-delete__confirm`)を見る。`getComputedStyle(el).getPropertyValue('--md-text-button-label-text-color')`、screenshot、actions 内のボタンの並び(`getBoundingClientRect().left`) | 「削除する」が text ボタン(`md-text-button`。塗りなし)で、「キャンセル」の左にある。1 件以上選択時は文字が error 色(screenshot で赤系。トークン値が `var(--md-sys-color-error)` を解決した値)。0 件選択時は disabled で、文字が「キャンセル」の有効時とも赤とも違う薄い無効表現(on-surface 38%)になる。`git diff main -- src/ui/md/Button.tsx` が空 |
| A25 | `git diff main -- src docs \| grep -E '^\+[^+]' \| grep -nE '/Users/\|/home/'` | ヒットが本設計書の A25 の行(検査コマンド自身)だけ。設計書を差分に含まない場合は 0 件(grep の終了コード 1 を合格とする) |

## 12. 実挙動未確認の箇所

- §5.4「開閉」の規則 2〜4 で、`close`・`closed` が 1 回ずつしか出ないこと。あわせて、`closed` で次のダイアログを開くこと、フォーカスを戻すこと(A4・A7・A10・A12・A14・A15)。コード上の順序は §13 で確認済み。
- 削除用ダイアログを開いた直後のフォーカスが 1 行目のチェックボックスに入ること(A15 で記録)。
- ref コールバックで付けた `autofocus` で、保存ダイアログの input にフォーカスが入ること(A4・A7)。
- `md-checkbox` を `<label htmlFor>` で包んだとき、名前のタップでチェックが 1 回だけ切り替わること(A9)。転送の仕組みはコードで確認済みだが、実ブラウザでは試していない。
- 14 項目あるときのメニューのスクロール(A16)。
- `.settings-preset-menu` の `max-width` が面に引き継がれ、項目の 1 行省略が効くこと(A17)。
- 初回 JS と設定画面チャンクの実測値(A23)。設計時は wasm の pkg が無く、`npm run build` を実行できなかった。
- `md-divider` をメニュー内に置いたときの見た目。

## 13. 外部事実の確認記録

`M=node_modules/@material/web` とする。

| 事実 | 実行したコマンド | 結果 |
| --- | --- | --- |
| Material Web の版 | `grep '"version"' $M/package.json` | `"version": "2.5.0"` |
| React の版 | `grep -n '"version"' node_modules/react/package.json` | `"version": "19.3.1"` |
| React 19 の `autoFocus` は属性にならない | `grep -n 'case "autoFocus"' node_modules/react-dom/cjs/react-dom-client.development.js` | 3206・21870・23275 行に該当。21870 行は属性を設定する分岐で `break` |
| `md-dialog` の close の順序 | `sed -n 174,199p $M/dialog/internal/dialog.js` | `close` を発火(キャンセル可)→ `animateDialog(close)` を await → `dialog.close()` → `open = false` → `closed` を発火 |
| `md-dialog` の初期フォーカス | `sed -n 148,152p` と `sed -n 155,162p` `$M/dialog/internal/dialog.js` | 150 行 `dialog.showModal()`、159 行 `this.querySelector('[autofocus]')?.focus()` |
| `md-dialog` の背景クリック | `sed -n 286,293p $M/dialog/internal/dialog.js` | 背景クリックで `cancel` を発火し、既定が止められなければ `close()` |
| `md-dialog` の Escape | `sed -n 307,341p $M/dialog/internal/dialog.js \| grep -n "Escape\|cancel\|close"` | ネイティブの cancel を受けて `this.close()` する。Escape 押下後の Chrome v120 の不具合への回避処理がある |
| `md-dialog` のホストは `display: contents` | `grep -o ":host{[^}]*display:contents[^}]*}" $M/dialog/internal/dialog-styles.css` | 一致あり(ホストの矩形は 0) |
| `Dialog.tsx` の close の購読 | `sed -n 20,60p src/ui/md/Dialog.tsx` | `close` イベントだけを購読して `onClose(returnValue)`。`closed` は購読していない |
| 方式A を採らない根拠(タイプアヘッド) | `sed -n 574,586p $M/menu/internal/menu.js`、`sed -n 110,135p $M/menu/internal/controllers/typeaheadController.js` | `captureKeydown` は必ず `typeaheadController.onKeydown` を呼ぶ。タイプアヘッドが始まらないのは Space・Enter・Arrow*・Escape だけ |
| 方式A を採らない根拠(ripple) | 第4版レビュー指摘 2 | 未確認(レビューの記述による。方式B では関係しない) |
| メニューの移動対象 | `sed -n 240,252p`・`sed -n 905,911p` `$M/menu/internal/menu.js` | `isItem` は `hasAttribute('md-menu-item')` |
| メニュー項目の省略と高さ・メニューの幅 | `grep -o "min-height:[^;]*" $M/menu/internal/menuitem/menu-item-styles.css`、`grep -c nowrap $M/labs/item/internal/item-styles.css`、`grep -o "max-width:[^;}]*\|min-width:[^;}]*" $M/menu/internal/menu-styles.css` | `min-height:var(--md-menu-item-one-line-container-height, 56px)`。item-styles の `nowrap` は 0 件。menu-styles は `min-width:112px` と `min-width/max-width:inherit` だけ(上限幅なし) |
| `md-divider` は role を付けない | `grep -c "role" $M/divider/internal/divider.js` | `0` |
| checkbox のラッパーの有無 | `ls src/ui/md \| grep -i check` | 該当なし |
| C2-S01 の静的検査 | `grep -n "C2-S01" src/ui/md/md-static.test.ts` | 26行: 「`<md-` 生タグは src/ui/md 配下(MdGallery.tsx を除く)にのみ存在する」 |
| `md-checkbox` の大きさ(gzip) | 次の bash を実行した: `m(){ printf "%s\n" "$@" \| sed "s#.*#import \"@material/web/&\";#" \| npx esbuild --bundle --minify --format=esm --log-level=error --sourcefile=e.js \| gzip -9 \| wc -c; }`。既存 11 種(dialog/dialog.js menu/menu.js menu/menu-item.js iconbutton/icon-button.js button/filled-button.js button/text-button.js radio/radio.js switch/switch.js divider/divider.js focus/md-focus-ring.js ripple/ripple.js)で `m`、さらに checkbox/checkbox.js を加えて `m`、checkbox 単体で `m` | 33,649 B → 34,916 B(差 +1,267 B)。単体 13,785 B |
| 設定画面は遅延読み込み | `grep -n "lazy" src/ui/App.tsx` | 18行: `const SettingsScreen = lazy(() => import('./screen/SettingsScreen'))` |
| 初回 JS の基準値 | `docs/rules/09-bundle-budget-protocol.md` を読んだ。`npm run build` は `wasm/*/pkg` が無く実行できなかった(`ls wasm/*/pkg` が no matches) | 131,391 B(09号の現在の基準値)。本 worktree での実測は未実施 |
| body-large の line-height トークン | `grep -n "body-large-line-height" src/ui/theme/*.css` | `static-tokens.css:128` に `24px` |
| 既存のダイアログ行の組み方と寸法 | `sed -n 40,100p src/ui/settings/ChoiceDialogRow.tsx`、`grep -n "settings-dialog-option {" -A8 src/ui/settings/settings.css` | `<label className="settings-dialog-option">` で Radio と文字を包む。`min-height: 3rem; padding: 0.5rem 0; gap: 0.75rem; cursor: pointer` |
| テスト環境 | `sed -n 1p src/ui/settings/PresetRow.test.tsx` | `// @vitest-environment happy-dom` |
| `pickRule` の戻り値の型 | `grep -n "const pickRule" -A3 src/core/rule-storage.ts` | `Record<string, unknown>`(§4.2 で `Rule` に改める) |
| `RuleSection` の制御版分岐 | `sed -n 20,36p src/ui/settings/RuleSection.tsx` | 3 つの props があると `RuleSectionView` を直接返す |
| requirements §4 の例外表 | `sed -n 81,88p docs/requirements.md` | 83〜88 行が既存の例外。本 Issue では足さない |
| `rule-preset.test.ts` の custom のケース | `sed -n '96,101p' src/core/rule-preset.test.ts` | 98〜100 行が `findRulePreset({...createDefaultRule(), localYakuSet:'holojan'})` → `'custom'`(テスト全体は 96〜101 行) |
| `md-dialog` の `open` の setter | `sed -n 36,49p $M/dialog/internal/dialog.js` | `open === this.isOpen` なら何もしない。false にすると `isOpen = false` の後に `close()` |
| happy-dom の label の転送 | `grep -n '"version"' node_modules/happy-dom/package.json`、`sed -n 81,94p node_modules/happy-dom/lib/nodes/html-label-element/HTMLLabelElement.js` | 21.0.4。click を `this.control` へ転送するが、`control` は標準のフォーム部品だけ(レビュー指摘 2 の 39〜65 行の記述と一致。設計担当は 81〜94 行を読んだ) |
| `md-checkbox` の label 起動・フォーカス・change | `grep -n "isActivationClick\|dispatchActivationClick\|redispatchEvent\|delegatesFocus" $M/checkbox/internal/checkbox.js` | 13・62-67 行: host の click を内側 input へ転送。136-137 行: input の change を host へ再発火。166 行: `delegatesFocus: true` |
| `md-radio` の JSX 型の置き場所 | `grep -n "md-radio\|md-switch" src/ui/md/jsx.d.ts src/ui/md/Radio.tsx` | `md-radio` は `Radio.tsx:13` のインライン定義、`jsx.d.ts` には `md-switch`(97 行)はあるが `md-radio` は無い |
| バレル必須(06号) | `sed -n 26p docs/rules/06-ui-md3-protocol.md` | 「`src/ui/md/` のバレル(`index.ts`)から export された型付きラッパー経由でのみ使う」 |
| `sideEffects` | `grep -n sideEffects -A2 package.json` | `["*.css"]` |
| 入力欄のトークン | `grep -n "corner-extra-small\|--md-sys-color-outline:" src/ui/theme/*.css`、`settings.css:328-329` | `--md-sys-shape-corner-*`・`--md-sys-color-outline(-variant)` は定義あり。PointField は `outline-variant`・`corner-small` |
| text ボタンの色トークン(第8版) | `grep -ho "\-\-md-text-button-[a-z-]*\(label-text-color\|state-layer-color\)[^;]*" $M/button/internal/*text*styles*` | 有効時は `label-text-color`・`hover-/focus-/pressed-label-text-color`・`hover-/pressed-state-layer-color`(既定 primary)。無効時は別の `--md-text-button-disabled-label-text-color`(既定 on-surface)と `disabled-label-text-opacity`(0.38。`_md-comp-text-button.scss:36-37`) |
| チェックボックスの寸法(第8版) | `grep -ho "\-\-md-checkbox-[a-z-]*size[^;]*" $M/checkbox/internal/*styles*` と `grep -o "touch-target=wrapper[^}]*}" $M/checkbox/internal/checkbox-styles.css` | `--md-checkbox-container-size` 18px、`--md-checkbox-state-layer-size` 40px、`touch-target=wrapper` のときだけ `margin: max(0px,(48px - container)/2)` |
| `Button` の className | `src/ui/md/Button.tsx` の `text` 分岐 | `className` を `md-text-button` host に渡している(変更不要) |
| 既存の label の文字スタイル | `sed -n 142,171p src/ui/settings/settings.css` | `.settings-dialog-option__label` は body-large・`--md-sys-color-on-surface`(167-171 行)。`.settings-dialog-options` に gap なし |
