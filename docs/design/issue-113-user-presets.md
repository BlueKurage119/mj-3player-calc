# Issue #113 利用者プリセットの名前付き保存 設計書

- 対象 Issue: #113(v2.1)
- 基準: `main` da28ce8(#196〜#198 マージ済み)
- 作業ブランチ: `claude/issue-113-user-presets-77ec3c`
- 状態: 第2版(第1版の確認事項 Q1〜Q7 へのオーナー回答と、追加依頼 2 件〔削除ボタンのセーフゾーン、HOLOJAN_RULE のローカル役を `'none'` に変更〕を反映。設計承認待ち)

## 1. 目的と範囲

現在のルール(`Rule`。14項目)に名前を付けて端末に保存し、設定画面のプリセット行のメニューから適用・削除できるようにする。

- 範囲内: 保存(新規・同名上書き)、削除、適用、プリセット行の状態表示への反映、保存形式と移行、`docs/requirements.md` §3.5 の【設計案】を【確定】に改める(Q6)、組み込みプリセット「ホロじゃんルール」のローカル役を「なし」に変える(§6A)
- 範囲外: 名称変更、並べ替え、エクスポート・共有、計算画面のピルの基準の見直し(§7。案A で確定)

## 2. 参照資料と設計判断の根拠

| 資料 | 導いた判断 |
| --- | --- |
| 統括から渡された確定事項(下記 2.1) | 採否・上限・操作・保存キー・UI の骨格 |
| `docs/requirements.md` §3.5 | 「名前付きのプリセット」は【設計案】(採否は #113 着手時)。2.1-1 のオーナー判断で採用となった。要件の記述の更新は本設計書の範囲外(統括への確認事項 Q6) |
| `docs/design/issue-31-rule-preset.md`・`src/core/rule-preset.ts` | 組み込みは `RULE_PRESETS`(ranked・holojan)と `findRulePreset`(`compareRules` で一致判定、なければ `'custom'`) |
| `docs/design/issue-196-rule-reduction.md` §8 | 「14項目・保存版を前提に」。同書は `RULE_STORAGE_VERSION = 2` と書くが、#197 で 3 に上がっている(`src/core/rule-storage.ts:14`)。本設計は**現行の 3** を前提にする |
| `docs/design/issue-197-holojan-set.md`・`issue-50-settings-screen.md` | プリセット行の構成(左に状態、右に「プリセット」メニューボタン)、設定の保存は `use-rule-settings.ts` 経由 |
| `src/core/rule-storage.ts` | `restoreRule(raw)` が JSON 解析 → 版の判定(1・2・3)→ 移行(`migrateV1Rule`・`migrateV2Rule`)→ `validateRule` で項目単位の補完、を行う。プリセットの Rule もこの経路を通す |
| `src/ui/md/Menu.tsx` | `MenuItem` は `md-menu-item` の `close-menu` で `onSelect` を呼ぶ。項目の中身は `slot="headline"` のみ |
| `src/ui/md/Dialog.tsx` | `Dialog`(`open`・`headline`・`actions`・`onClose`)。文字入力の部品は `src/ui/md` に無い。既存の文字入力は `src/ui/settings/PointField.tsx` の素の `<input>` |
| `docs/design/issue-190-engine-acceptance.md` §6(667〜668行相当) | ツモ損・共通役牌ピルの基準(`DEFAULT_RULE` 比較)を #113 で決め直す申し送り。§7 で扱いを提案 |

### 2.1 確定事項(ヒアリング済み。再検討しない)

1. 採用する。
2. 上限 10 件。操作は「保存」と「削除」のみ。名称変更は範囲外(拡張点のみ §9)。
3. 別キー `mj3calc.userPresets` に版付き配列(版は 1 開始)。各プリセットの Rule は `rule-storage.ts` の移行・検証を再利用し、壊れた 1 件だけを捨てる。Rule 版が上がったときの移行方針を定める。
4. UI は既存のプリセット行のメニューを拡張。組み込みと利用者プリセットを区切って並べ、利用者プリセット各行に削除ボタン、末尾に「現在のルールを保存…」(名前入力ダイアログ)。状態表示は一致したプリセット名(利用者プリセット名も)、一致なしは「カスタム」。
5. #190 のピル基準は本 Issue で扱うか否かの案と推奨を出す。`findRulePreset` との統合を設計する。

### 2.1a 第2版で確定した事項(オーナー回答・追加依頼。再検討しない)

- Q1: 名前は 1〜20 文字(前後の空白を除く)。表示しきれないときは末尾を「…」で省略する(メニュー項目・左の状態表示とも)。
- Q2: 同名の利用者プリセットへの保存は、確認の上で差し替える。
- Q3: 現在のルールが既存プリセットと一致するとき・10 件保存済みのときは「現在のルールを保存…」を押せない(案どおり)。
- Q4: ピルの基準は案A(`DEFAULT_RULE` =組み込み「雀魂・一番街ルール」との比較のまま。本 Issue では扱わない)。
- Q5: 利用者プリセットが壊れて捨てられても通知しない。
- Q6: `docs/requirements.md` §3.5 の【設計案】を【確定】に改める作業を製造範囲に含める。
- Q7: 削除は確認ダイアログを挟む。
- 追加依頼(1): 削除ボタン(タップ領域 48dp)の左に、押しても何も起きないセーフゾーン(8dp)を設ける。§5.4。
- 追加依頼(2): `HOLOJAN_RULE.localYakuSet` を `'none'` にする(オーナー判断 2026-12-03。Issue #197 で確定した「ホロじゃんのプリセットのローカル役はホロじゃんセット」を覆す。ローカル役の選択肢としてのホロじゃんセットは残す)。§6A。

### 2.2 設計担当が決めた事項(第1版で確認事項として提示し、第2版でオーナー回答により確定)

| 論点 | 決定 |
| --- | --- |
| 名前の正規化 | 前後の空白(`String.prototype.trim`)を除いたものを名前とする |
| 空名 | 不可(保存ボタンを無効) |
| 長さ | 最大 20 文字(コードポイント数。`[...name].length`)。`<input maxlength>` は UTF-16 単位なので使わず、21 文字以上は保存ボタンを無効にしエラー文を出す |
| 組み込みと同名 | 不可(「雀魂・一番街ルール」「ホロじゃんルール」)。エラー文を出し保存ボタン無効 |
| 利用者プリセットと同名 | 上書き確認ダイアログ(「上書き」「キャンセル」)を経て、同じ位置の Rule を差し替える |
| 現在のルールが既存プリセットと一致 | 「現在のルールを保存…」を無効にする(内容が同じプリセットを増やさない) |
| 10 件保存済み | 「現在のルールを保存…」を無効にする(上書きもこの経路では不可。先に削除する) |
| 削除 | 確認ダイアログ(「削除」「キャンセル」)を経て削除。取り消し手段が無いため |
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
    { "name": "家ルール", "stored": { "version": 3, "rule": { "...14項目": "" } } }
  ]
}
```

- `stored` は `mj3calc.rule` に保存するものと同じ形(`StoredRule`。`serializeRule` の出力を `JSON.parse` したもの)。Rule の版(`stored.version`)はプリセットごとに持つ。
- 外側の `version` は配列の構造(`name`・`stored` の組)の版。Rule の項目構成の変更では上げない。

### 4.2 `rule-storage.ts` の小改修(再利用のため)

`restoreRule(raw: string | null)` の「JSON 解析の後」の処理を、解析済みの値を受け取る関数に切り出す。

```ts
/** 解析済みの値(StoredRule 相当)から Rule を復元する。restoreRule の JSON.parse 以降と同一 */
export const restoreStoredRule = (parsed: unknown): LoadedRule;
```

- `restoreRule` は `raw === null` と `JSON.parse` 失敗の扱いだけを残し、`restoreStoredRule(parsed)` を呼ぶ。挙動は変えない(既存テスト `rule-storage.test.ts` が無改修で通ること)。
- `serializeRule` の内部の `{ version, rule: pickRule(rule) }` を返す `toStoredRule(rule: Rule): StoredRule` を export し、`serializeRule` はその `JSON.stringify` にする。

### 4.3 読み込み(`loadUserPresets`)

1. `getItem` が例外 → 空配列、`status: 'unavailable'`。`null` → 空配列、`status: 'none'`。
2. JSON 解析失敗・オブジェクトでない・`version !== 1`・`presets` が配列でない → 空配列、`status: 'reset'`(保存データは書き換えない。次に保存したとき上書きされる)。
3. `presets` の各要素について、次のどれかなら**その 1 件だけ捨てる**:
   - オブジェクトでない、`name` が文字列でない、正規化後の名前が §2.2 の規則に反する(空・20文字超・組み込みと同名)、先に採用した要素と同名
   - `restoreStoredRule(element.stored).reset === true`(Rule の版が未知・形式不正)
4. `restoreStoredRule` が `issues` を返した(項目単位の補完をした)要素は**捨てずに補完後の Rule で採用する**(`mj3calc.rule` と同じ方針)。
5. 先頭から 10 件を採用し、11 件目以降は捨てる。
6. 1 件でも捨てた・補完したら `status: 'repaired'`、それ以外は `'ok'`。

読み込み時に書き戻しはしない(移行は次の保存時に現在版で書き直すことで完了する。§4.5)。

### 4.4 保存(`saveUserPresets`)

全件を `{ version: 1, presets: presets.map(p => ({ name, stored: toStoredRule(p.rule) })) }` で書く。`setItem` の例外は握りつぶして `false` を返す(`saveRule` と同じ)。

### 4.5 Rule 版が上がったときの方針

- `RULE_STORAGE_VERSION` を上げる Issue は、`restoreStoredRule` に旧版の移行を足すだけでよい。プリセットは読み込み時に同じ経路で移行される。
- 移行の無い旧版(`restoreStoredRule` が `reset` を返す版)のプリセットは捨てられる。**`RULE_STORAGE_VERSION` を上げる設計では、`mj3calc.rule` と同様にプリセットにも旧版からの移行を必ず用意すること**を後続への引き継ぎ(§9)に書く。
- 項目を足したが移行を書き忘れた場合は、`validateRule` の補完で既定値が入る(捨てられはしない)。
- 書き戻しは利用者が次に保存・削除したとき(全件を現在版で書く)。

## 5. 型・API

### 5.1 `src/core/user-presets.ts`(新規)

```ts
export interface UserPreset { name: string; rule: Rule; }

export type UserPresetsLoadStatus = 'none' | 'ok' | 'repaired' | 'reset' | 'unavailable';
export interface LoadedUserPresets { presets: UserPreset[]; status: UserPresetsLoadStatus; }

export const normalizePresetName: (raw: string) => string;            // trim
export type PresetNameError = 'empty' | 'too-long' | 'builtin';
export const validatePresetName: (name: string) => PresetNameError | null; // 正規化済みの名前を検査

export const loadUserPresets: (storage: RuleStorage | null | undefined) => LoadedUserPresets;
export const saveUserPresets: (storage: RuleStorage | null | undefined, presets: readonly UserPreset[]) => boolean;

/** 同名があれば同じ位置で差し替え、無ければ末尾に追加。上限超過は呼び出し側が防ぐ(超えたら元の配列を返す) */
export const upsertUserPreset: (presets: readonly UserPreset[], preset: UserPreset) => UserPreset[];
export const removeUserPreset: (presets: readonly UserPreset[], name: string) => UserPreset[];
```

### 5.2 `src/core/rule-preset.ts` との統合

`findRulePreset` と `RULE_PRESETS` は変更しない(既存の呼び出し元・テストを保つ)。次を追加する。

```ts
export type PresetMatch =
  | { kind: 'builtin'; id: RulePresetId; name: string }
  | { kind: 'user'; name: string }
  | { kind: 'custom' };

/** 組み込み → 利用者(配列順)の順に compareRules で照合する */
export const matchPreset: (rule: Readonly<Rule>, userPresets: readonly { name: string; rule: Readonly<Rule> }[]) => PresetMatch;
```

`rule-preset.ts` は `user-presets.ts` に依存しない(引数は構造的な型)。`user-presets.ts` の `validatePresetName` は組み込み名を `RULE_PRESETS` から取る。

### 5.3 `src/ui/settings/use-user-presets.ts`(新規)

```ts
export function useUserPresets(): {
  presets: UserPreset[];
  save: (name: string, rule: Rule) => boolean; // 正規化・upsert・保存。保存失敗でも状態は更新し false を返す
  remove: (name: string) => boolean;
};
```

- 初期値は `useState(() => loadUserPresets(safeLocalStorage()).presets)`。読み込み結果の `status` の通知は出さない(`mj3calc.rule` の読み込み通知とは別。統括への確認事項 Q5)。
- 利用者プリセットは設定画面でしか使わないので、アプリ全体の状態(`src/ui/state`)には載せない。

### 5.4 UI(`src/ui/settings/PresetRow.tsx` ほか)

`PresetRowProps` に `userPresets: readonly UserPreset[]`・`onSaveUserPreset: (name: string) => void`・`onRemoveUserPreset: (name: string) => void` を足す。`RuleSection.tsx`(と `RuleSectionViewProps`)は `useUserPresets` の値を渡すだけにする。

**状態表示**: `matchPreset(rule, userPresets)` の `name`、`custom` なら「カスタム」。利用者プリセット名は長くなりうるので、`.settings-preset-row__label` に `min-width: 0`・`overflow: hidden`・`text-overflow: ellipsis`・`white-space: nowrap` を足し、行を折り返さない。

**メニューの構成**(上から):

1. 組み込み 2 件(現行どおり)
2. 利用者プリセットが 1 件以上あるとき: 区切り(`md-divider`。`src/ui/md/Divider.tsx`。メニュー内では `role="separator"`)→ 利用者プリセット(保存順)
3. 区切り → 「現在のルールを保存…」(§2.2 の条件で `disabled`)

見出し(「組み込み」「保存したルール」等)は付けない(AGENTS 3.2「見ればわかる説明書き・ラベルは省略」)。

**利用者プリセットの行**: `MenuItem` に `end?: ReactNode` を足し、`<div slot="end">` に入れる。中身は `IconButton`(`variant="standard"`、`label={`${name}を削除`}`、ゴミ箱のシンボル。`src/ui/icons` の既存の削除アイコンを使う。無ければ Material Symbols の `delete` を既存の方式で追加)。

- end slot の中身は `<div class="settings-preset-menu__end">` で、左から **セーフゾーン**(`<span class="settings-preset-menu__safe" aria-hidden="true">`、幅 8dp=`0.5rem`、高さは項目いっぱい)と削除ボタン(タップ領域 48dp)を並べる。セーフゾーンは何も描かず(背景も透明)、ラベルも付けない。
- end slot のラッパー全体(セーフゾーンと削除ボタンを含む)で `click`・`pointerdown`・`keydown`(Enter・Space)の `stopPropagation()` を行い、`md-menu-item` の `close-menu`(= 適用)を起こさない。セーフゾーンのクリックでは適用も削除も起こらず、メニューも閉じない。削除ボタンのクリック・Enter・Space でだけ、メニューを閉じて削除確認ダイアログを開く。
- **実挙動未確認**: end slot(セーフゾーン・削除ボタンとも)からの `stopPropagation` で `md-menu-item` が `close-menu` を出さない、という前提は Material Web 2.5.0 の実物で確かめていない。製造担当は最初に確かめ、適用が走る場合は統括へ報告する(代案: 削除ボタンを持つ行を `MenuItem` ではなく自作の行にする。設計の差し戻しになる)。
- 項目本文(名前)は 1 行で、表示しきれないときは末尾を「…」で省略(`overflow: hidden`・`text-overflow: ellipsis`・`white-space: nowrap`。`slot="headline"` の div に `min-width: 0`)。左の状態表示も同じ(Q1)。メニューの幅は `max-width: min(20rem, calc(100vw - 2rem))` 程度に抑える(実測値ではない。375px で横にはみ出さないことを受け入れ条件で確かめる)。

**保存ダイアログ**(`src/ui/settings/SavePresetDialog.tsx` 新規): `Dialog` の `headline`「現在のルールを保存」、本文は名前の `<input type="text">`(`PointField.tsx` と同じく素の input。`aria-label="名前"`、開いたら focus、`enterkeyhint="done"`)、名前の検査に反するときだけ input の下にエラー文(空のときは出さない。「20文字以内」「組み込みのプリセットと同じ名前です」)。`actions` は「キャンセル」(text)・「保存」(filled、検査に反するとき disabled)。Enter で保存と同じ動作。同名の利用者プリセットがあるときは「保存」で上書き確認ダイアログへ進む。

**確認ダイアログ**: 上書き「「名前」を上書きしますか」/削除「「名前」を削除しますか」。actions は「キャンセル」・「上書き」/「削除」。既存のダイアログ(`ChoiceDialogRow.tsx`)の書き方に合わせる。

**色・タップ領域**: 色はすべて `--md-sys-color-*` トークン(エラー文は `--md-sys-color-error`)。HEX を書かない。メニュー項目は `md-menu-item` 既定(高さ 48dp 以上)、削除ボタンは `md-icon-button` 既定(タップ領域 48dp)、input の高さは 48dp 以上(06号・requirements §4)。

## 6A. 組み込みプリセット「ホロじゃんルール」のローカル役を「なし」にする

### 6A.1 改訂内容と根拠

- 変更: `src/core/rule-preset.ts` の `HOLOJAN_RULE` から `localYakuSet: 'holojan'` を除く(`DEFAULT_RULE` の `'none'` になる)。同ファイルのコメント(6行目・20行目の差分の説明)も改める。
- 根拠: オーナー判断 2026-12-03(統括経由。Issue #113)。Issue #197 の確定事項「プリセットのローカル役はホロじゃんセット」(`docs/design/issue-197-holojan-set.md` §2 の 4)を覆す。ローカル役の選択肢「ホロじゃん」(`rule-items.ts:170`・`LocalYakuSet`)と、ホロじゃんセットの役の判定は残す。
- 変更後の段位戦ルールとの差分は **`roundedMangan: true` と `tenhoDoubleYakuman: 'by-winning-tile'` の 2 項目**。統括の依頼文は「`roundedMangan: true` だけ」としているが、`HOLOJAN_RULE` には #198 由来の `tenhoDoubleYakuman: 'by-winning-tile'` があり(`rule-preset.ts`・`rule-preset.test.ts:105-109` で確認)、本変更はこれに触れない(統括への確認事項 Q8)。

### 6A.2 影響の洗い出し(`grep -rn "HOLOJAN_RULE\|ホロじゃんルール\|'holojan'" src docs/mahjong-rules.md docs/requirements.md` の結果から)

| 対象 | 影響 | 対応 |
| --- | --- | --- |
| `src/core/rule-preset.test.ts` I197-P01(103〜128行) | `toEqual` の期待値に `localYakuSet: 'holojan'` がある。出典コメントも #197 の差分 | 期待値から `localYakuSet` を除き、`expect(HOLOJAN_RULE.localYakuSet).toBe('none')` を足す。出典コメントを「Issue #113 のオーナー判断 2026-12-03(#197 の差分を改訂)」に改める。`findRulePreset({...HOLOJAN_RULE, localYakuSet: 'holojan'})` が `'custom'` になるケースを足す |
| `rule-preset.test.ts` 99〜101行(`{...createDefaultRule(), localYakuSet:'holojan'}` が custom) | 変更後も custom のまま | 変更不要 |
| `src/ui/settings/PresetRow.test.tsx`・`RuleSection.test.tsx` | `HOLOJAN_RULE` を参照するだけで値に依存しない | 変更不要(全体テストで確認) |
| `situation-rules.test.ts`・`premise-rules.test.ts`・`local-yaku.test.ts`・`rule-storage.test.ts` の `'holojan'` | ローカル役の選択肢としての `'holojan'` で、プリセットではない | 変更不要 |
| `src/ui/screen/HelpScreen.tsx:323` | ローカル役の選択肢の説明で、プリセットに触れていない | 変更不要 |
| `docs/mahjong-rules.md` 10行 | 「差分は…ローカル役ホロじゃんセット」 | 「段位戦ルールとの差分は、切り上げ満貫あり・天和時のダブル役満は和了牌。ローカル役はなし(ホロじゃんセットはローカル役の選択肢として選べる)」に改め、「(Issue #197。…)。Issue #113 でローカル役をホロじゃんセットからなしに改訂(オーナー判断 2026-12-03)」と出典を足す。冒頭の更新日に Issue #113 の改訂を追記 |
| `docs/design/issue-197-holojan-set.md` | §2 の 4 が旧仕様 | 設計書は 1 本だけ改訂する規定(02号)のため本設計では触れない。#197 は完了済みの記録として残し、本書 §6A を正とする(統括への確認事項 Q9) |
| 保存済みのルール | ホロじゃんルールを適用して使っていた利用者(`localYakuSet: 'holojan'` を含む)は、更新後に状態表示が「カスタム」になる。ルールの値は変わらない(移行しない) | 移行は行わない(保存形式の変更ではないため `RULE_STORAGE_VERSION` も上げない)。統括への確認事項 Q10 |

## 6. #112(牌画像のダークテーマ)との重なり

- 本 Issue が触るファイル: `docs/requirements.md`・`docs/mahjong-rules.md`・`src/core/rule-storage.ts`・`src/core/rule-preset.ts`(とテスト)・`src/core/user-presets.ts`(新規)・`src/ui/md/Menu.tsx`・`src/ui/settings/{PresetRow,RuleSection,SavePresetDialog,use-user-presets,index}.ts(x)`・`src/ui/settings/settings.css`・各テスト。アイコンを足す場合は `src/ui/icons`。
- #112 は牌画像とテーマが対象のため、重なる見込みは低い。**#112 が設定画面に項目(例: 牌の配色の切り替え)を足す場合は `src/ui/settings/settings.css`・`RuleSection.tsx` 以外の設定セクション・`src/ui/icons` で衝突しうる**。マージ順で後になる側が rebase で解消する(ファイル単位の追記なので機械的に解ける見込み)。

## 7. #190 のピル基準の扱い(案と推奨)

| 案 | 内容 | 得るもの / 失うもの |
| --- | --- | --- |
| A(推奨) | 本 Issue では扱わない。ピルの基準は `DEFAULT_RULE` のまま。#190 の申し送りは「#113 で検討し、変えないと決めた」として閉じる | 範囲が増えない。ピルは「標準(段位戦)と違う点」を示すという一貫した意味を保つ。利用者プリセットやホロじゃんを使う人には、毎回同じピルが出続ける |
| B | 基準を「現在一致しているプリセットの Rule」にする(一致なしは `DEFAULT_RULE`) | プリセット利用者にはピルが減る。ただしピルは計算の前提(ツモ損の方式・北の扱い)を示すもので、基準次第で出たり消えたりすると前提が読み取れなくなる。#190 の受け入れ条件・計算画面の改修が増える |
| C | 別 Issue に切り出す | 判断を先送りできる。Issue が 1 本増える |

**確定: 案A**(第2版。オーナー回答 Q4)。ピルは「計算結果の前提が組み込み『雀魂・一番街ルール』(`DEFAULT_RULE`)と違う」ことの表示であり、どのプリセットから来たかとは独立だから。

## 8. テスト

- `src/core/user-presets.test.ts`(新規): §4.3 の各分岐(none・unavailable・parse 失敗・version 不一致・配列でない)、壊れた 1 件だけ捨てる(name 非文字列・空名・21文字・組み込み同名・重複名・`stored.version` 未知・`stored.rule` 非オブジェクト)、`stored.version` 1・2 の移行(v1 の `localYaku: true` が `localYakuSet: 'ichibangai'` になる等)、項目単位の補完で採用される、11 件以上は 10 件に切る、保存→読み込みの往復、`upsertUserPreset` の上書きで位置を保つ、`removeUserPreset`、`validatePresetName`(コードポイントで 20 文字。絵文字 20 個は可)。
- `src/core/rule-storage.test.ts`: 既存テストが無改修で通る。`restoreStoredRule`・`toStoredRule` の単体テストを数件足す。
- `src/core/rule-preset.test.ts`: `matchPreset` の組み込み優先・利用者一致・custom。
- `src/ui/settings/PresetRow.test.tsx`(既存があれば追記、無ければ新規): 状態表示(利用者名)、利用者 0 件で区切りが 1 つ、保存項目の disabled 条件(一致時・10 件時)。

## 9. 後続Issueへの引き継ぎ

- `RULE_STORAGE_VERSION` を上げる Issue は、`restoreStoredRule` に旧版の移行を足すこと(`mj3calc.rule` と利用者プリセットの両方に効く)。移行が無いと旧版のプリセットは捨てられる。
- 名称変更を足す場合: `user-presets.ts` に `renameUserPreset(presets, from, to)` を足し、利用者プリセット行の end slot に編集ボタンを並べ、`SavePresetDialog` を初期値付きで再利用する。保存形式は変わらない。
- #190 のピル基準: 案A で確定(§7)。#190 の申し送りは「#113 で検討し、`DEFAULT_RULE` 比較のままと決めた」として閉じる(統括)。
- `HOLOJAN_RULE` のローカル役は本 Issue で「なし」に改訂した(§6A)。#197 設計書の該当記述は旧仕様。

### 9.1 `docs/requirements.md` §3.5 の改訂(製造範囲。Q6)

「- 【設計案】よく使う組み合わせを名前付きのプリセットとして保存できる(v2 以降。採否を含めて Issue #113 の着手時に決める)」を、「- 【確定】よく使う組み合わせを名前付きのプリセットとして端末に保存できる(上限 10 件。保存・削除。Issue #113)」に改める。冒頭の更新日の行に Issue #113 の改訂を追記する。

## 10. 統括への確認事項

第1版の Q1〜Q7 はオーナー回答で確定した(§2.1a)。第2版で新たに出たもの:

- Q8: 変更後のホロじゃんルールと段位戦ルールの差分は「切り上げ満貫あり」と「天和時のダブル役満は和了牌」の 2 項目になる(依頼文の「`roundedMangan: true` だけ」とは異なる)。天和の項目はそのまま残す、でよいか。
- Q9: `docs/design/issue-197-holojan-set.md` は改訂せず(設計書は 1 本だけ改訂する規定のため)、本書 §6A を正とする、でよいか。改訂が要るなら別途の指示が必要。
- Q10: 更新前にホロじゃんルールを適用していた利用者は、ルールの値はそのまま(ローカル役ホロじゃんセット)で、状態表示が「カスタム」に変わる。移行(ローカル役を「なし」に書き換える)はしない、でよいか。

## 11. 受け入れ条件

前提: `npm run build:wasm` 済み。UI の確認は `npm run build` → `npx vite preview --port <空きポート> --strictPort` で開き(dev サーバーでなく本番ビルド)、幅 375px で行う。localStorage はブラウザのペインの DevTools 相当(`javascript_tool`)で読み書きする。最後に起動したサーバーを PID で止める。

| # | 手順 | 合格 |
| --- | --- | --- |
| A1 | `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` | すべてエラーなし |
| A2 | `npx vitest run src/core/user-presets.test.ts src/core/rule-storage.test.ts src/core/rule-preset.test.ts` | §8 の各ケースが存在し合格。`git diff main -- src/core/rule-storage.test.ts` が追加行のみ(既存ケースの変更・削除なし) |
| A3 | `localStorage.clear()` → 再読込 → 設定画面のプリセットメニューを開く | 組み込み 2 件・区切り・「現在のルールを保存…」(disabled。既定ルールが組み込みと一致するため)。利用者の区切りは無い |
| A4 | 赤ドラを「赤なし」に変える → 状態表示が「カスタム」→ 「現在のルールを保存…」→ 名前「 テスト1 」で保存 | 状態表示が「テスト1」。`JSON.parse(localStorage.getItem('mj3calc.userPresets'))` が `{version:1, presets:[{name:'テスト1', stored:{version:3, rule:{…14項目, red:<赤なしの値>}}}]}` |
| A5 | ダイアログで名前を空・空白のみ・21文字・「ホロじゃんルール」にする | いずれも「保存」disabled。21 文字と組み込み同名ではエラー文が出る、空ではエラー文が出ない。20 文字(絵文字 20 個)は保存できる |
| A6 | 雀魂ルールを適用 → 状態「雀魂・一番街ルール」→ メニューで「テスト1」を選ぶ | ルールが赤なしになり状態「テスト1」 |
| A7 | 別のルール(ツモ損を変える)で名前「テスト1」で保存 | 上書き確認ダイアログが出る。「キャンセル」で何も変わらない。「上書き」で保存件数は 1 のまま、`rule` が新しい値 |
| A8 | 「テスト1」の削除ボタンを押す | ルールは変わらない(適用されない)。確認ダイアログ→「キャンセル」で何も変わらない。もう一度押して「削除」で一覧から消え、localStorage の `presets` が空配列。状態表示は一致に応じて更新 |
| A8b | セーフゾーン: 利用者プリセットのある状態でメニューを開き、`.settings-preset-menu__safe` の `getBoundingClientRect()` を取って、その中心をクリック(`computer` の left_click)。続けて削除ボタンの左端から 4px 左もクリック | セーフゾーンの幅が 8px(±0.5px)で、削除ボタンのすぐ左にある。どちらのクリックでもルール(`localStorage` の `mj3calc.rule`)・利用者プリセットが変わらず、確認ダイアログが出ない。メニューは開いたまま |
| A8c | 削除ボタンのタップ領域: 削除ボタンのホスト要素の `getBoundingClientRect()` | 幅・高さとも 48px 以上 |
| A17 | `npx vitest run src/core/rule-preset.test.ts` と `grep -n "localYakuSet" src/core/rule-preset.ts` | テスト合格。`HOLOJAN_RULE` の定義に `localYakuSet` が無い。`HOLOJAN_RULE` と `DEFAULT_RULE` の差分が `roundedMangan`・`tenhoDoubleYakuman` の 2 項目だけ(I197-P01 の改訂後の期待値で確認) |
| A18 | 画面: 設定画面で「ホロじゃんルール」を適用 | 状態表示「ホロじゃんルール」、ローカル役が「なし」、切り上げ満貫あり、天和時のダブル役満が和了牌。ローカル役をホロじゃんに変えると状態表示が「カスタム」。ローカル役の選択肢に「ホロじゃん」が残っている |
| A19 | `git diff main -- docs/mahjong-rules.md docs/requirements.md` | mahjong-rules.md のプリセット「ホロじゃん」の項がローカル役なしに改まり、Issue #113・オーナー判断 2026-12-03 の出典がある。requirements.md §3.5 の該当行が【確定】になり、【設計案】が残っていない。両ファイルの更新日に #113 の追記がある |
| A9 | `localStorage.setItem` で 10 件の利用者プリセット(すべて異なる Rule)を入れて再読込 → 一致しないルールにしてメニューを開く | 10 件が保存順で並び、「現在のルールを保存…」が disabled |
| A10 | `presets` に、正常 1 件・`stored.version: 99` 1 件・`name: 5` 1 件・`stored.version: 1`(v1 形式で `localYaku: true`)1 件を入れて再読込 | 正常と v1 の 2 件だけ表示。v1 のものを適用するとローカル役セットが一番街。例外・白画面なし |
| A11 | `mj3calc.userPresets` に `"{"` を入れて再読込 | 利用者プリセット 0 件で表示され、設定画面が通常どおり動く。`mj3calc.rule` は影響を受けない |
| A12 | 幅 375px で名前 20 文字のプリセットを保存し、プリセット行とメニューを表示 | 状態表示が 1 行で省略表示され、`document.documentElement.scrollWidth <= 375`。メニューが画面内に収まる(`getBoundingClientRect().right <= 375`) |
| A13 | 削除ボタン・メニュー項目・input の `getBoundingClientRect()` | 削除ボタンのタップ領域(`md-icon-button` のホスト)と各メニュー項目の高さが 48px 以上、input の高さ 48px 以上 |
| A14 | ライト・ダーク両方で A4 のダイアログとメニューを screenshot | 文字・エラー文が読める。`git diff main -- src | grep -E '#[0-9a-fA-F]{3,8}\b'` の追加行に色の HEX が無い(テストの文字列を除く。ヒットは目視で判定) |
| A15 | キーボード: メニューを開き矢印で利用者プリセットへ移動し Enter、保存ダイアログで Enter | Enter で適用/保存される。Escape でメニュー・ダイアログが閉じ、何も変わらない |
| A16 | `git grep -n "/Users/\|/home/" -- src docs` の追加行 | ホームディレクトリ名を含む追加行がない |

## 12. 実挙動未確認の箇所

- §5.4 の、`md-menu-item` の end slot(セーフゾーンと `md-icon-button`)のクリック・キー操作で `stopPropagation` すれば適用(`close-menu`)が起きないこと(Material Web 2.5.0)。A8・A8b・A15 で確かめる。
- メニューの `max-width` の値、および 375px で名前 20 文字のときの表示幅(A12 で確かめる)。
- `md-divider` をメニュー内に置いたときの区切りの見た目と、矢印キーの移動で区切りが飛ばされること。

## 13. 外部事実の確認記録

| 事実 | 実行したコマンド | 結果 |
| --- | --- | --- |
| Material Web の版 | `grep '"version"' node_modules/@material/web/package.json` | `"version": "2.5.0"` |
| Material Web にテキストフィールドがある(本設計は使わない) | `ls node_modules/@material/web/textfield/` | `filled-text-field.js`・`outlined-text-field.js` 等がある |
| 現行の Rule 保存版 | `src/core/rule-storage.ts` を読んだ | `RULE_STORAGE_VERSION = 3`、版 1・2 の移行あり |
| `md-menu-item` の slot `end` と、slot 内クリックの伝播 | 未確認(実物で試していない) | 未確認 |
