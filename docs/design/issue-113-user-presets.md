# Issue #113 利用者プリセットの名前付き保存 設計書

- 対象 Issue: #113(v2.1)
- 基準: `main` da28ce8(#196〜#198 マージ済み)
- 作業ブランチ: `claude/issue-113-user-presets-77ec3c`
- 状態: 第5版(2026-12-03 のオーナー判断で削除を方式B〔「プリセットを削除…」から開く削除用ダイアログ〕に切り替え、第4版への3回目レビュー12件の真偽判定結果を反映。設計承認待ち)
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
- 追加依頼(1)(第2版〜第4版): 削除ボタンの左にセーフゾーン(8dp)を設ける。第4版では、削除ボタンのタップ領域を 48dp 未満(最低 40dp)としてよい例外も加えた。**第5版で方式B に切り替えたため、セーフゾーンと例外はどちらも外した**(オーナー判断 2026-12-03。§5.4)。
- 方式B(2026-12-03 オーナー判断): メニュー末尾の「プリセットを削除…」から削除用ダイアログを開き、ダイアログの中で行と兄弟の `IconButton` で削除する。メニューの行は押すと適用されるだけ。新しい md 部品は作らない。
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

1. `storage` が `null`・`undefined`、または `getItem` が例外を投げたら、空配列・`status: 'unavailable'`。`null` なら空配列・`status: 'none'`。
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
line-height: var(--md-sys-typescale-body-large-line-height); /* 24px。A15 の 1 行判定に使う */
```

#### メニューの構成(上から)

1. 組み込み 2 件
2. 利用者プリセットが 1 件以上あるとき: `<Divider />` → 利用者プリセット(保存順)
3. `<Divider />` → 「現在のルールを保存…」(§2.2 の条件で `disabled`)→「プリセットを削除…」(利用者プリセット 0 件のとき `disabled`)

- メニューの行はすべて既存の `MenuItem` のまま使う。押すと、プリセットの行なら適用、末尾 2 つならそれぞれのダイアログを開く。end slot は使わず、`Menu.tsx` は変更しない。
- 項目は最大で 2 + 10 + 2 = 14 件、区切りは 2 本。メニューは `md-menu` の既定どおり、画面に収まらないときは中でスクロールする(実挙動未確認。A15 で 10 件の状態を確かめる)。
- 区切りは `AppHeader.tsx:92` と同じく `<Divider />` をそのまま使い、`role` は付けない。`md-divider` は role を付けず、`md-menu` は `md-menu-item` 属性の無い要素を移動の対象にしないので、矢印キーでは飛ばされる(`menu.js:248-250`)。
- 見出しは付けない(AGENTS 3.2)。

#### 方式B への切り替え(オーナー判断 2026-12-03)

- 第4版の方式A(メニューの行の end slot に削除ボタン)は採らない。
- 理由(第4版の再レビュー指摘 1・2 で判明。§13 に記録):
  - `md-menu` のタイプアヘッドが `Tab` でも動き、削除ボタンへの移動と衝突する。
  - end slot で click を止めると、`md-menu-item` の ripple が押された状態のまま残る。
  - オーナーの調査では、`@material/web` 2.5.0 に「メニューの行の中に副操作を置く部品」は無い。
- 削除は「プリセットを削除…」から開く削除用ダイアログで行う。ダイアログは既存の `Dialog`・`IconButton` と `ChoiceDialogRow.tsx` の組み方で作り、新しい md 部品は作らない。
- 第3版・第4版のセーフゾーンと、タップ領域 48dp 未満の例外(requirements §4 への追加を含む)は不要になったので外す。

#### 削除用ダイアログ(`src/ui/settings/DeletePresetDialog.tsx` 新規)

**構成**: 1 つの `Dialog` の中で「一覧」と「確認」の 2 つの表示を切り替える。

- 一覧の表示:
  - `headline` は「プリセットを削除」。
  - 本文は `<ul className="settings-preset-delete-list">`。各 `<li className="settings-preset-delete-row">` に、兄弟として次の 2 つを並べる(保存順)。
    - 名前: `<span className="settings-preset-delete-row__name">`。1 行で、末尾を「…」で省略する。
    - 削除ボタン: `IconButton`(standard、`label={`${name}を削除`}`、`SYMBOL_DELETE`、`className="settings-preset-delete-row__btn"`、`onClick` で確認の表示へ)。
  - `actions` は「閉じる」(`text`)。
- 確認の表示:
  - `headline` は「「名前」を削除しますか」。本文なし。
  - `actions` は「キャンセル」(`text`。一覧へ戻る)と「削除」(`filled`)。

**名前の行は押しても何もしない**(ボタンにしない)。

- 理由: このダイアログの目的は削除で、ここで適用まで受けると誤操作の余地が増えるため。適用はメニューで行う。
- 指示文の「主の行ボタン」は、ボタンでない名前の行として扱った。適用も要るなら、名前の行を `ChoiceDialogRow.tsx` の `<button className="settings-row">` と同じ組み方にすれば足せる(拡張点)。

**確認を同じダイアログの中で行う理由(二段ダイアログにしない)**

- `md-dialog` は開閉のたびに `showModal()`・アニメーション・フォーカスの移動(`dialog.js:131-163`)を伴う。2 枚を順に開閉すると、フォーカスの戻り先とアニメーションの重なりを別に設計する必要がある。
- 表示の切り替えなら、`Dialog` の `headline`・`actions`・children を差し替えるだけで済む。

**状態と遷移**: `PresetRow` が `deleteOpen: boolean`、`DeletePresetDialog` が `pending: string | null` を持つ。

| 操作 | 結果 |
| --- | --- |
| メニューの「プリセットを削除…」 | メニューを閉じ(`MenuItem` の既存の `onSelect` → `setOpen(false)`)、`deleteOpen = true` |
| 一覧で削除ボタン | `pending = name`(確認の表示)。フォーカスを「キャンセル」へ移す(下記) |
| 確認で「キャンセル」 | `pending = null`(一覧へ戻る)。フォーカスはその行の削除ボタンへ戻す |
| 確認で「削除」 | `onRemoveUserPreset(name)` → `pending = null`。残りが 1 件以上なら一覧のまま、0 件ならダイアログを閉じる |
| `Escape`・背景クリック・「閉じる」(`onClose`) | どちらの表示でも、ダイアログ全体を閉じる(`pending = null`, `deleteOpen = false`)。削除は起きない |

**フォーカス**

- 開いたとき: `md-dialog` が `showModal()` 後に、`[autofocus]` が無ければ最初のフォーカスできる要素へフォーカスを移す(`dialog.js:155-159`。ネイティブ `<dialog>` の既定)。そのため、一覧の最初の削除ボタンにフォーカスが入る(実挙動未確認。A9 で確かめる)。
- 表示を切り替えたとき: 切り替えた後の `useEffect` で、移したい要素の `focus()` を呼ぶ(ダイアログはすでに開いているので、`showModal` の非同期とは関係しない)。
  - 確認の表示では「キャンセル」。
  - 一覧に戻ったときは、その行の削除ボタン。消えた後は先頭の削除ボタン。
- 閉じた後: 「プリセット」メニューボタン(`anchorRef`)へ `focus()` を戻す。ダイアログの `onClose` で呼ぶ。メニューの項目は閉じて隠れているため、ネイティブの復元先に任せない。

**寸法(タップ領域は 48dp の規定内)**

- `.settings-preset-delete-row`: `display: flex; align-items: center; gap: 0.5rem; min-height: 3rem`。
- `.settings-preset-delete-row__name`: `flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap`。
- `.settings-preset-delete-row__btn`: `flex: 0 0 auto; --md-icon-button-state-layer-width: 48px; --md-icon-button-state-layer-height: 48px`。
  - ホストが 48×48px になり、`.touch`(`max(48px,100%)`)もホストと同じ 48px で、はみ出さない(F7)。
  - 行の間は 0dp で接するが、隣の行の削除ボタンとの間隔は行の中身の上下で決まる。各ボタンは 48×48px で重ならない。
  - 名前は押しても何もしないので、隣接ターゲットは上下の削除ボタンだけになる。requirements §4 の「隣接ターゲット間隔は 8dp 以上」を満たすため、`.settings-preset-delete-list` に `display: flex; flex-direction: column; gap: 0.5rem` を指定する。
- CSS はすべて `src/ui/settings/settings.css` に書く。

#### 保存ダイアログ(`src/ui/settings/SavePresetDialog.tsx` 新規)

- 構成:
  - `Dialog` の `headline` は「現在のルールを保存」。
  - 本文は名前の入力欄。`PointField.tsx` と同じ素の `<input type="text">` で、`aria-label="名前"`・`enterKeyHint="done"`。
  - エラー文: 21 文字以上なら「20文字以内」、組み込みと同名なら「組み込みのプリセットと同じ名前です」。空・空白のみのときは出さない。
  - `actions` は「キャンセル」(`text`)と「保存」(`filled`。検査に反するときは disabled)。
- **フォーカス**:
  - React 19 は JSX の `autoFocus` を DOM の `autofocus` 属性にしない(`react-dom-client.development.js:21870` で `case "autoFocus": break`)。マウント時の `focus()` は、`md-dialog` の `showModal()` より前に走る。
  - そのため、`<input>` の ref コールバックで `el?.setAttribute('autofocus', '')` を付ける。`md-dialog` が `showModal()` の後に `querySelector('[autofocus]')?.focus()` を呼ぶ(`dialog.js:159`)。
  - 上書き確認から戻ったときも、保存ダイアログを開き直すので同じ経路でフォーカスが入る。
- 動作:
  - Enter は「保存」と同じ。
  - 同名の利用者プリセットがあるときは、「保存」で保存ダイアログを閉じて上書き確認ダイアログを開く。入力値は `PresetRow` が state に持っておく。

#### 上書き確認ダイアログ

| 項目 | 内容 |
| --- | --- |
| headline | 「名前」を上書きしますか |
| actions | 「キャンセル」(`text`)・「上書き」(`filled`) |
| 「キャンセル」・`Escape`・背景クリック(`onClose`) | どれも、入力値を保ったまま保存ダイアログへ戻る |
| 「上書き」 | 差し替えて、すべて閉じる |

- 保存ダイアログと上書き確認は、第4版どおり 2 枚のダイアログにする。保存ダイアログの入力欄と上書き確認とでは、フォーカスの対象・Enter の意味が違うため。順に閉じて開く。
- 閉じた後は、削除用ダイアログと同じく「プリセット」メニューボタンへフォーカスを戻す。
- `actions` の書き方は `MdGallery.tsx:151-170` に合わせる。

#### 色・タップ領域

- 色はすべて `--md-sys-color-*` トークン(エラー文は `--md-sys-color-error`)。
- タップ領域(06号・requirements §4 の原則 48dp。例外は設けない):
  - メニュー項目は `md-menu-item` の既定(高さ 56px)。
  - 削除ボタンは 48×48px。
  - 入力欄は高さ 48px 以上。
  - ダイアログのボタンは `md-*-button` の既定。

### 5.5 削除アイコンの追加(指摘 10)

`src/ui/icons` にゴミ箱アイコンは無い(`symbol-paths.ts` の定数は 17 個)。次の 4 ファイルを改める。

| ファイル | 変更 |
| --- | --- |
| `src/ui/icons/symbol-paths.ts` | `SYMBOL_DELETE` を足す。出典は `symbol-paths.ts:3-4` と同じく `https://github.com/google/material-design-icons` の `symbols/web/delete/materialsymbolsoutlined/delete_24px.svg`。その path を無改変で書き写す |
| `src/ui/icons/index.ts` | `SYMBOL_DELETE` を再エクスポートする |
| `src/ui/icons/symbol-paths.test.ts` | 総数を 17 → 18 にする。既存の各アイコンと同じ方式で `delete` の path 一致テストを足す |
| `CREDITS.md` 35行 | 「17 アイコン分」→「18 アイコン分」 |

path の文字列は設計担当は取得していない(§13 で未確認)。製造担当は、既存アイコンの書き写しと同じ手順で取得する。

## 6. 変更対象ファイルと #112(牌画像のダークテーマ)との重なり

- 本 Issue の変更対象:
  - docs: `docs/requirements.md`・`docs/mahjong-rules.md`・`CREDITS.md`
  - core: `src/core/rule-storage.ts`・`src/core/rule-preset.ts`・`src/core/user-presets.ts`(新規)と各テスト
  - settings: `src/ui/settings/`(`PresetRow.tsx`・`RuleSection.tsx`・`SavePresetDialog.tsx`・`DeletePresetDialog.tsx`(新規)・`use-user-presets.ts`・`index.ts`・`settings.css`)と各テスト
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
  - 名前 `" 家ルール "` は「家ルール」として採用し、`repaired` になる
  - 11 件以上は 10 件に切る
  - 保存→読み込みの往復
  - `upsertUserPreset` の上書きで位置を保つ、`removeUserPreset`
  - `validatePresetName`: `'\u{1F004}'.repeat(20)` は可(`[...s].length === 20`・`s.length === 40`)、21 個は `'too-long'`
- `src/core/rule-storage.test.ts`: 既存のケースはそのまま通す。`restoreStoredRule`・`toStoredRule` の単体テストを足す。
- `src/core/rule-preset.test.ts`: `matchPreset`(組み込み優先・利用者一致・custom)を足す。I197-P01 を §6A.2 のとおり改める。
- `src/ui/settings/PresetRow.test.tsx`(**既存ファイル**):
  - I197-preset-menu は新しい props を渡さずに呼んだまま残す(新 props は省略可能なので型エラーにならない)。項目数の期待値とコメントを下記のとおり改める。
  - 新規ケースを足す: 利用者プリセット名の状態表示、利用者 0 件では区切りが 1 つ・1 件以上では 2 つ、「現在のルールを保存…」の disabled 条件(一致時・10 件時)、「プリセットを削除…」の disabled 条件(0 件時)。
  - I197-preset-menu の項目数は `2` → `4`(組み込み 2 件 +「現在のルールを保存…」+「プリセットを削除…」)。
- `src/ui/settings/DeletePresetDialog.test.tsx`(新規。`// @vitest-environment happy-dom`): 一覧の行数と順、削除ボタンで確認の表示、「キャンセル」で一覧、「削除」で `onRemove` が 1 回呼ばれる、残り 0 件で `onClose`、名前の行がボタンでないこと。`md-dialog` の開閉・フォーカスは happy-dom で再現しきれないので A8〜A13 に委ねる。
- `src/ui/icons/symbol-paths.test.ts`: §5.5。

## 9. 後続Issueへの引き継ぎ

- `RULE_STORAGE_VERSION` を上げる Issue は、`restoreStoredRule` に旧版の移行を足すこと。`mj3calc.rule` と利用者プリセットの両方に効く。
- 名称変更を足す場合:
  - `renameUserPreset(presets, from, to)` を足す。
  - 削除用ダイアログを「プリセットを管理」に広げ、各行の削除ボタンの左に編集の `IconButton` を兄弟として並べる。ボタン同士の間隔は 8dp 以上にする。
  - `SavePresetDialog` を初期値付きで再利用する。
  - 保存形式は変わらない。
- #190 の申し送りは「#113 で検討し、`DEFAULT_RULE` 比較のままと決めた」として閉じる(統括)。
- `docs/design/issue-197-holojan-set.md` の `HOLOJAN_RULE` の記述は旧仕様。本書 §6A を正とする。

### 9.1 `docs/requirements.md` §3.5 の改訂(製造範囲)

- 改める行: 「- 【設計案】よく使う組み合わせを名前付きのプリセットとして保存できる(v2 以降。採否を含めて Issue #113 の着手時に決める)」
- 改めた後: 「- 【確定】よく使う組み合わせを名前付きのプリセットとして端末に保存できる(上限 10 件。保存・削除。Issue #113)」
- 冒頭の更新日の行に、Issue #113 の改訂を追記する。

§4 のタップ領域の例外の表には足さない(方式B で削除ボタンは 48dp の規定内)。

## 10. 統括への確認事項

- なし。Q1〜Q10 と方式B は、オーナー判断で確定している。
- 参考: 削除用ダイアログの名前の行は、押しても何もしないことにした(§5.4)。適用も要るなら拡張で足せる。

## 11. 受け入れ条件

前提:
- `npm run build:wasm` 済み。
- UI は `npm run build` → `npx vite preview --port <空きポート> --strictPort`(dev サーバーでなく本番ビルド)で、幅 375px で確かめる。
- localStorage はブラウザのペインの `javascript_tool` で読み書きする。
- 「別のルールにする」は、そのつど赤ドラ・ツモ損などを変えて、どのプリセットとも一致しない状態(状態表示「カスタム」)にすることを指す。
- 項目は番号順に実行する。最後に、起動したサーバーを PID で止める。

| # | 手順 | 合格 |
| --- | --- | --- |
| A1 | `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` | すべてエラーなし |
| A2 | `npx vitest run src/core/user-presets.test.ts src/core/rule-storage.test.ts src/core/rule-preset.test.ts src/ui/settings/PresetRow.test.tsx src/ui/settings/DeletePresetDialog.test.tsx src/ui/icons/symbol-paths.test.ts` と `git diff main -- src/core/rule-storage.test.ts src/ui/md/Menu.tsx` | 合格し、§8 の各ケースがある。rule-storage.test.ts の差分は import の追記(Biome による組み替えを含む)と新規ケースの追加だけで、既存の `test`/`it` ブロックの中身に変更・削除がない。`Menu.tsx` の差分が空 |
| A3 | `localStorage.clear()` → 再読込 → 設定画面のプリセットメニューを開く | 組み込み 2 件・区切り 1 つ・「現在のルールを保存…」(disabled)・「プリセットを削除…」(disabled)だけ |
| A4 | 赤ドラを「赤なし」に変える(状態表示「カスタム」)→「現在のルールを保存…」→ 名前「 テスト1 」で保存 | 開いた直後に `document.activeElement` が名前の input。保存後の状態表示が「テスト1」。`JSON.parse(localStorage.getItem('mj3calc.userPresets'))` が `{version:1, presets:[{name:'テスト1', stored:{version:3, rule:{…15項目, red:0}}}]}`。「プリセットを削除…」が押せる |
| A5 | 別のルールにする → 保存ダイアログを開く。名前を空・空白のみ・`'\u{1F004}'.repeat(21)`・「ホロじゃんルール」の順に入れる。続けて `'\u{1F004}'.repeat(20)` を入れて保存する | 前の 4 つはいずれも「保存」disabled。空・空白のみではエラー文が出ず、21 個と組み込み同名ではエラー文が出る。20 個は保存でき、件数 2 |
| A6 | 雀魂・一番街ルールを適用 → メニューで「テスト1」を選ぶ | ルールが赤なしになり、状態表示「テスト1」 |
| A7 | ツモ損を変える → 保存ダイアログで「テスト1」と入れて「保存」→ 上書き確認で「キャンセル」→ 戻った保存ダイアログで「保存」→ 上書き確認で `Escape` → もう一度「保存」→「上書き」 | 「キャンセル」と `Escape` の後は、どちらも保存ダイアログに「テスト1」が入ったまま戻り、input にフォーカスがあり、保存データは変わっていない。「上書き」の後は件数 2 のまま、「テスト1」の `rule.tsumoLoss` が新しい値で、位置は先頭のまま |
| A8 | 雀魂・一番街ルールを適用 → メニューの「プリセットを削除…」 | メニューが閉じ、削除用ダイアログが開く。一覧に「テスト1」と 🀄×20 の 2 行が保存順に並ぶ。`mj3calc.rule` は変わらない |
| A9 | A8 の続き。`document.activeElement` と、各行の削除ボタン(`.settings-preset-delete-row__btn`)・名前の `getBoundingClientRect()` を見る | フォーカスが 1 行目の削除ボタンにある(`document.activeElement?.matches('.settings-preset-delete-row__btn')` が true で、それが 1 行目のもの)。削除ボタンは幅・高さとも 48px(±0.5px)。上下の削除ボタンの間隔(下の top − 上の bottom)が 8px 以上。名前をクリックしても何も起きない |
| A10 | 2 行目(🀄×20)の削除ボタンをクリック →「キャンセル」→ もう一度 2 行目の削除ボタン →「削除」 | 1 回目で表示が確認に切り替わり(headline に名前)、フォーカスが「キャンセル」。「キャンセル」で一覧に戻り、フォーカスが 2 行目の削除ボタン、件数 2 のまま。「削除」で一覧が 1 行になり、ダイアログは開いたまま、件数 1。`mj3calc.rule` は一貫して変わらない |
| A11 | 「テスト1」の削除ボタン →「削除」 | 件数 0 でダイアログが閉じる。`presets` が空配列。フォーカスが「プリセット」メニューボタンにある。メニューを開くと「プリセットを削除…」が disabled |
| A12 | `Escape`・背景クリック: 別のルールで「テスト2」を保存 → 削除用ダイアログを開いて `Escape` → もう一度開き、削除ボタンで確認の表示にして `Escape` → もう一度開いて背景をクリック | どれもダイアログ全体が閉じ、件数 1 のまま。閉じた後のフォーカスは「プリセット」メニューボタン |
| A13 | キーボード: 雀魂・一番街ルールを適用 → 「プリセット」ボタンに `Tab` で移り `Enter` → 矢印で「プリセットを削除…」へ移って `Enter` → 削除ボタンにフォーカスがある状態で `Space` →「キャンセル」で `Enter` → 削除ボタンで `Enter` → `Tab` で「削除」へ移って `Enter` | `Space` と `Enter` のどちらでも確認の表示に切り替わる。「キャンセル」で一覧に戻る。最後の「削除」で「テスト2」が消えて件数 0、ダイアログが閉じる。途中で `mj3calc.rule` は変わらない |
| A14 | `localStorage.setItem` で、すべて異なる Rule の利用者プリセットを 10 件入れて再読込 → 別のルールにしてメニューを開く | 10 件が保存順に並び、「現在のルールを保存…」が disabled、「プリセットを削除…」が押せる。メニューの最後の項目までスクロールで届く |
| A15 | 幅 375px。A14 の続きで、10 件のうち 1 件の名前を「あ」×20 にした状態で再読込 → そのプリセットを適用 → プリセット行・メニュー・削除用ダイアログを表示 | 状態表示・メニュー項目の名前・削除用ダイアログの名前の各要素で `scrollWidth > clientWidth`。状態表示の高さが `getComputedStyle(el).lineHeight`(24px)と等しい(±1px)。screenshot で末尾が「…」。`document.documentElement.scrollWidth <= 375`。メニューとダイアログの `getBoundingClientRect().right <= 375` |
| A16 | `presets` に、正常 1 件・`stored.version: 99` 1 件・`name: 5` 1 件・`stored.version: 1`(v1 形式で `localYaku: true`)1 件・名前 `" 家ルール "` 1 件を入れて再読込 | 正常・v1・「家ルール」(前後の空白なし)の 3 件だけが表示される。v1 のものを適用するとローカル役が一番街。例外・白画面なし |
| A17 | `mj3calc.userPresets` に `"{"` を入れて再読込 | 0 件で表示され、設定画面が通常どおり動き、`mj3calc.rule` は影響を受けない |
| A18 | 各メニュー項目と入力欄の `getBoundingClientRect()` | メニュー項目と入力欄の高さが 48px 以上 |
| A19 | ライト・ダーク両方で、保存ダイアログ・上書き確認・削除用ダイアログ(一覧と確認)・メニューを screenshot。`git diff main -- src \| grep -E '^\+[^+]' \| grep -E '#[0-9a-fA-F]{3,8}\b'` | 文字・エラー文・削除アイコンが読める。grep のヒットが Issue 番号(`#113` 等)とテストの文字列だけで、色の HEX が無い(ヒットは目視で判定) |
| A20 | `npx vitest run src/core/rule-preset.test.ts` と `grep -n "localYakuSet" src/core/rule-preset.ts` | テスト合格。`HOLOJAN_RULE` の定義に `localYakuSet` が無い。改訂後の I197-P01 で、`DEFAULT_RULE` との差分が `roundedMangan`・`tenhoDoubleYakuman` の 2 項目だけ |
| A21 | 画面: 設定画面で「ホロじゃんルール」を適用 | 状態表示「ホロじゃんルール」、ローカル役「なし」、切り上げ満貫あり、天和時のダブル役満は和了牌。ローカル役をホロじゃんに変えると「カスタム」になる。選択肢に「ホロじゃん」が残っている |
| A22 | `git diff main -- docs/mahjong-rules.md docs/requirements.md CREDITS.md` | mahjong-rules.md 10行の差分の句がローカル役なしに改まり、固定値・ノーテン罰符・公式未照合の注記が残り、#113 の改訂注記と更新日の追記がある。requirements.md §3.5 の該当行が【確定】になり、更新日の追記がある。§4 の例外の表(83〜88行)は変わっていない。CREDITS.md が 18 アイコン |
| A23 | `git diff main -- src docs CREDITS.md \| grep -E '^\+[^+]' \| grep -nE '/Users/\|/home/'` | ヒットが本設計書の A23 の行(検査コマンド自身)だけ。設計書を差分に含まない場合は 0 件(grep の終了コード 1 を合格とする) |

## 12. 実挙動未確認の箇所

- 削除用ダイアログを開いたとき、最初の削除ボタンにフォーカスが入ること(ネイティブ `<dialog>` の既定。A9)。
- 表示の切り替え後の `focus()`(A10)と、閉じた後に「プリセット」メニューボタンへフォーカスが戻ること(A11・A12)。
- メニューの行と削除用ダイアログを順に閉じて開くときのアニメーションの重なり(見た目のみ)。
- ref コールバックで付けた `autofocus` で、保存ダイアログの input にフォーカスが入ること(A4・A7)。
- 14 項目あるときのメニューのスクロール(A14)、375px での省略表示(A15)。
- `md-divider` をメニュー内に置いたときの見た目。

方式A に由来した未確認事項(end slot の伝播止め・ripple・`.touch` の切れ・Tab の到達)は、方式B では生じない。

## 13. 外部事実の確認記録

`M=node_modules/@material/web` とする。

| 事実 | 実行したコマンド | 結果 |
| --- | --- | --- |
| Material Web の版 | `grep '"version"' $M/package.json` | `"version": "2.5.0"` |
| React の版 | `grep -n '"version"' node_modules/react/package.json` | `"version": "19.3.1"` |
| React 19 の `autoFocus` は属性にならない | `grep -n 'case "autoFocus"' node_modules/react-dom/cjs/react-dom-client.development.js` | 3206・21870・23275 行に該当。21870 行は属性を設定する分岐で `break`(第4版レビュー指摘 3 の記述と一致) |
| `md-dialog` の初期フォーカス | `sed -n 155,162p $M/dialog/internal/dialog.js` | `showModal` の後に `this.querySelector('[autofocus]')?.focus()` |
| `md-dialog` の背景クリック・Escape | `sed -n 286,293p $M/dialog/internal/dialog.js` | 背景クリックで `cancel` を発火し、既定が止められなければ `close()` |
| 方式A を採らない根拠(タイプアヘッド) | `sed -n 574,586p $M/menu/internal/menu.js`、`sed -n 110,135p $M/menu/internal/controllers/typeaheadController.js` | `captureKeydown` は必ず `typeaheadController.onKeydown` を呼ぶ。タイプアヘッドが始まらないのは Space・Enter・Arrow*・Escape だけで、`Tab` では始まる |
| 方式A を採らない根拠(ripple) | 第4版レビュー指摘 2(`ripple.js:169-219,347-360`)。設計担当は該当行を読んでいない | 未確認(レビューの記述による。方式B では関係しない) |
| メニューの移動対象 | `sed -n 240,252p`・`sed -n 905,911p` `$M/menu/internal/menu.js` | `isItem` は `hasAttribute('md-menu-item')` |
| `md-icon-button` の大きさ | `grep -o "state-layer-width[^;]*" $M/iconbutton/internal/standard-styles.css`、`grep -o "touch{[^}]*}" $M/iconbutton/internal/shared-styles.css` | ホストは `--md-icon-button-state-layer-width/height`(既定 40px)。`.touch` は `max(48px,100%)` |
| `md-divider` は role を付けない | `grep -c "role" $M/divider/internal/divider.js` | `0` |
| body-large の line-height トークン | `grep -n "body-large-line-height" src/ui/theme/*.css` | `static-tokens.css:128` に `24px` |
| `.settings-preset-row__label` の現状 | `sed -n 63,67p src/ui/settings/settings.css` | `line-height` 指定なし |
| テスト環境 | `sed -n 1p src/ui/settings/PresetRow.test.tsx` | `// @vitest-environment happy-dom` |
| 既存のダイアログの組み方 | `sed -n 40,100p src/ui/settings/ChoiceDialogRow.tsx` | 行の `<button>` で `Dialog` を開き、本文に選択肢の行を並べる |
| `pickRule` の戻り値の型 | `grep -n "const pickRule" -A3 src/core/rule-storage.ts` | `Record<string, unknown>`(§4.2 で `Rule` に改める) |
| `Divider` の props | `sed -n 9,14p src/ui/md/Divider.tsx` | `ref`・`inset`・`className` だけ |
| `RuleSection` の制御版分岐 | `sed -n 20,36p src/ui/settings/RuleSection.tsx` | 3 つの props があると `RuleSectionView` を直接返す |
| アイコンの数 | `grep -c "export const SYMBOL" src/ui/icons/symbol-paths.ts` ほか | 17 個。テスト 63行 `toHaveLength(17)`。CREDITS.md 35行「17 アイコン分」 |
| requirements §4 の例外表 | `sed -n 81,88p docs/requirements.md` | 83〜88 行が既存の例外。本 Issue では足さない |
| Material Symbols `delete` Outlined 24px の path | 未実行 | 未確認(製造担当が `symbol-paths.ts:3-4` と同じ出典から取得) |
