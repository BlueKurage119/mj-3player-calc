# Issue #113 利用者プリセットの名前付き保存 設計書

- 対象 Issue: #113(v2.1)
- 基準: `main` da28ce8(#196〜#198 マージ済み)
- 作業ブランチ: `claude/issue-113-user-presets-77ec3c`
- 状態: 第4版(第3版への再レビュー13件の真偽判定結果と、2026-12-03 のオーナー判断〔方式A を第一案とする・削除ボタンのタップ領域の例外〕を反映。設計承認待ち)
- 設計担当モデル: Claude Opus 5.5(`claude-opus-5-5`)

## 1. 目的と範囲

現在のルール(`Rule`。15項目)に名前を付けて端末に保存し、設定画面のプリセット行のメニューから適用・削除できるようにする。

- 範囲内:
  - 保存(新規・同名上書き)・削除・適用、プリセット行の状態表示への反映、保存形式と移行
  - `docs/requirements.md` §3.5 の【設計案】を【確定】に改め、§4 のタップ領域の例外の表に削除ボタンの行を足す(§9.1)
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
- `export const toStoredRule = (rule: Rule): StoredRule` を足す(`{ version: RULE_STORAGE_VERSION, rule: pickRule(rule) }`)。`serializeRule` はその `JSON.stringify` にする。型を合わせるため、`pickRule` の戻り値型を `Record<string, unknown>` から `Rule` に改める(`DEFAULT_RULE` のキーで写した値を `Rule` として返す。中身は変えない)。

### 4.3 読み込み(`loadUserPresets`)

1. `getItem` が例外を投げたら、空配列・`status: 'unavailable'`。`null` なら空配列・`status: 'none'`。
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
```

#### メニューの構成(上から)

1. 組み込み 2 件
2. 利用者プリセットが 1 件以上あるとき: `<Divider />` → 利用者プリセット(保存順)
3. `<Divider />` → 「現在のルールを保存…」(§2.2 の条件で `disabled`)

- 区切りは `AppHeader.tsx:92` と同じく `<Divider />` をそのまま使い、`role` は付けない。`DividerProps` に `role` は無く、`md-divider` も自動では付けない。`md-menu` は `md-menu-item` 属性の無い要素を移動の対象にしないので、矢印キーでは飛ばされる(`menu.js:248-250`)。
- 見出しは付けない(AGENTS 3.2)。

#### 利用者プリセットの行(方式A。残留リスクの本体)

オーナー判断(2026-12-03): 方式A(メニューの行の end slot に削除ボタン)を第一案とする。どうにもならないときは方式B(メニュー末尾に「プリセットを管理…」を置き、削除用ダイアログで消す)に切り替えてよい。ただし切り替える前に、理由を添えて統括へ報告する。本書は方式Aで (a)〜(c) を解消する見込みを、実物ソースで立てた(§13)。方式Bへの切り替えは不要と判断する。

**実物で確かめた事実(§13 に記録)**

- F1 `md-menu-item` は Shadow DOM 内の `<li id="item">` にネイティブの `@click`・`@keydown` を付けている(`menu-item.js:121-122`)。
  - click では常に `close-menu` を出す。keydown で出すのは `Escape`・`Space`・`Enter` だけ(`menuItemController.js:23-57`、`shared.js:61-81`)。
  - slot に入れた子のイベントは、合成パスの上でこの `<li>` を通ってから host に届く。
- F2 React は 19.3.1。合成イベントは root に委譲される。そのため、子孫でネイティブの伝播を止めると、その要素より上で React の `onClick` は発火しない。
  - `IconButton.tsx` は `onClick` を React の prop として `md-icon-button` に渡している。
- F3 `md-menu` の外側クリック・フォーカス判定(`menu.js`)
  - `window` の `pointerdown`(バブリング)で `pointerPath = event.composedPath()` を記録する(444-446・768行)。
  - `handleFocusout`(338-372行)は、`relatedTarget` が無いとき `pointerPath.includes(this)` ならメニューを開いたままにし、そうでなければ閉じる。
  - document の capture の `click` は、パスにメニューが無ければ閉じる(447-459行)。
- F4 キー操作(`menu.js`)
  - host の capture の `keydown`(`captureKeydown`、576-584行)は、`target === this` のときだけ閉じる。その後、必ず `typeaheadController.onKeydown` を呼ぶ。
  - タイプアヘッドは `Space`・`Enter`・`Arrow*`・`Escape` では始まらず、それ以外のキーでは始まる(`typeaheadController.js:115-133`)。
  - host のバブリングの `handleKeydown`(760-764行)は `pointerPath = []` にしてから、矢印キーの移動(`listController`)を行う。
- F5 矢印キーの移動対象は、既定スロットに直接割り当てられた、`md-menu-item` 属性を持つ要素だけ(`menu.js:248-251,909`)。
- F6 行の寸法(`menu-item-styles.css`・`item-styles.css`)
  - 上下の padding は `--md-menu-item-top-space`・`--md-menu-item-bottom-space`(既定 12px)。
  - 高さの下限は `--md-menu-item-one-line-container-height`(既定 56px)。
  - 中身は `align-items: center`。
- F7 `md-icon-button`(standard)
  - ホストは `--md-icon-button-state-layer-width/height`(既定 40px)。
  - `.touch` は `position:absolute; max(48px,100%)` で、既定ではホストの外へ上下左右 4px ずつはみ出す。
  - `:host([touch-target=none]) .touch{display:none}`。
- F8 `aria-keyshortcuts` は `mixinDelegatesAria` の対象で、host から外される。`menu-item.js` が `<li>` に転送するのは `aria-label` 等の 5 属性だけ(`aria.js:24`・`menu-item.js:109-123`)。

**(a) 削除ボタンに処理が届く — 責務を一本化する**

- `MenuItem`(`src/ui/md/Menu.tsx`)に次を足す。

  ```ts
  end?: ReactNode;
  /** end slot 内の click(マウス・タッチ・キーボードによるボタンの activate を含む)。呼んだ後、MenuItem が伝播を止める */
  onEndClick?: (event: MouseEvent) => void;
  ```

- `end` があるときは、`<div slot="end" className="md-menu-item-end">` に入れる。この div に `ref` を付け、`useEffect` でネイティブのリスナーを 2 つ登録する。
  - `click`: `onEndClick?.(e)` を呼び、その後 `e.stopPropagation()`。`<li>` に届かないので適用されない。
  - `keydown`: `e.code` が `Space` か `Enter` のときだけ `e.stopPropagation()`。`preventDefault` はしない。ボタンの既定の activate(Enter は keydown、Space は keyup でネイティブ click)は残り、その click が上の `click` リスナーに来る。
- 削除の判定は呼び出し側(`PresetRow`)が持つ。`onEndClick` の中で `(e.target as Element).closest('.settings-preset-menu__delete')` が見つかったときだけ、メニューを閉じて削除確認を開く。セーフゾーン内なら何もしない。
- 削除ボタンの `IconButton` には **`onClick` を渡さない**。F2 により、渡しても発火しないため。
- 削除の経路はネイティブの click の 1 本だけになり、React の `onClick` とは矛盾しない。

**(b) メニューの外側判定・Escape・矢印・タイプアヘッドを壊さない**

- `pointerdown` は止めない。`window` に届くので `pointerPath` にメニューが入る(F3)。
  - セーフゾーン(フォーカスできない span)を押して `focusout`(`relatedTarget` なし)が起きても、`pointerPath.includes(this)` でメニューは開いたまま。
  - 削除ボタンを押したときは `relatedTarget` がメニューの中にあるので、やはり閉じない。
  - document の capture の click 判定でも、パスにメニューがあるので閉じない。
- keydown で止めるのは `Space`・`Enter` だけ。
  - `Escape` は `<li>` に届き、`close-menu`(Escape)でメニューが閉じる。既存の `MenuItem` は Escape では `onSelect` を呼ばない。
  - 矢印キーは host の `handleKeydown` に届き、項目の間を移動する。
  - `captureKeydown` は capture で先に走るので、止めても止めなくてもタイプアヘッドの挙動は変わらない。`Space`・`Enter` ではタイプアヘッドを始めない(F4)。
- キーボードで削除する手段は、項目から `Tab` で削除ボタンへ移り、`Enter`/`Space` を押す方法とする。
  - 第3版の `Delete` キー案と `aria-keyshortcuts` は外す。`Delete` はタイプアヘッドを起こし(F4)、`aria-keyshortcuts` は転送されない(F8)ため。
  - `Tab` で削除ボタンに届くかは実挙動未確認。届かないときは統括へ報告する(方式Bへの切り替えの判断材料になる)。A18 で合否を判定する。
- 補足(見た目だけ): `pointerdown` を止めないので、セーフゾーンを押すと行の ripple が出る。適用は起きない。

**(c) 行の padding とセーフゾーン・削除ボタンの寸法**

- 利用者プリセットの行(`md-menu-item.settings-preset-menu__user`)には次を指定する。行の高さはちょうど 48px になる。

  ```css
  --md-menu-item-top-space: 4px;
  --md-menu-item-bottom-space: 4px;
  --md-menu-item-one-line-container-height: 48px;
  ```

- 削除ボタンの寸法は、`md-icon-button` の既定のまま(ホスト 40×40px、アイコン 24px)。
  - `.touch` はホストから 4px ずつはみ出し、48×48px になる(F7)。
  - 縦は行の上端から下端まで(4+40+4)と一致する。
  - 横は、左に 4px、右に行の trailing padding の中へ 4px はみ出す。
  - `Menu.tsx`・`IconButton.tsx`・`jsx.d.ts` は、`touch-target` についてはいじらない。
- セーフゾーン(`<span className="settings-preset-menu__safe" aria-hidden="true" />`)の寸法:
  - 幅 12px(`0.75rem`)、高さはボタンと同じ 40px、ボタンのホストの左に隙間なく置く。
  - そのうち右の 4px には削除ボタンの `.touch` が重なる。`.touch` は後の兄弟の中にあり、上に描かれる。
  - そのため、**押しても何も起きない幅は 8px**(オーナー指定の 8dp)になる。
- セーフゾーンの上下 4px(行の padding)は行の領域で、押すと適用される。適用は破壊的でなく、削除とも離れているので許容する。この点は (c) で解消しきれていない点として明記する。
- `.touch` が `md-item` 等の `overflow` で切られないことは実挙動未確認。A11 で `document.elementFromPoint` を使って確かめる。
  - 切られたとき、削除ボタンのタップ領域は 40×40px になる。これは下の例外の最低値の範囲内。
  - そのときは、セーフゾーンの押しても何も起きない幅が 12px になる。不合格にはせず、記録する。

**タップ領域の例外(2026-12-03 のオーナー判断、06号の例外)**

- 削除ボタンは、requirements §4 の原則「タップ領域 48dp 以上」を下回ってよい。
  - 目標は 48×48dp(`.touch`)、最低は 40×40dp(ホスト)。
  - 隣接ターゲット(行そのもの)との間には、8dp の無反応帯(セーフゾーン)を置く。
- 06号はタップ領域の数値を requirements §4 に委ねている。本例外は「個別の例外規定は以下の表のとおり」の表に 1 行を足して確定させる(製造範囲。§9.1)。
  - 足す行: 「利用者プリセットの削除ボタン(設定画面のプリセットメニュー) | 見た目 40dp・タップ領域 48dp を目標(最低 40dp) | 例外(左に 8dp の無反応帯。上下は行と 0dp) | WCAG 2.2 AA を満たす。誤操作は無反応帯と削除確認ダイアログで防ぐ。このボタンのみに適用 | #113」
  - 書式は既存のゴミ箱の行(#55・#48)に合わせる。

**方式B(切り替え時のみ)**

メニュー末尾に「プリセットを管理…」を置き、ダイアログに利用者プリセットの一覧と各行の削除ボタンを出す方式。

切り替えの条件は次のどちらか。どちらの場合も、切り替える前に統括へ報告する。

- A9・A10・A18 のいずれかが、`Menu.tsx`・md の共用部品を大きく変えずに合格できない。
- `Tab` で削除ボタンに届かない。

#### 長い名前とメニューの幅

- 項目の名前(`slot="headline"` の div): `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap`
- メニュー: `max-width: min(20rem, calc(100vw - 2rem))`。実測値ではない(A15 で確かめる)。

#### 保存ダイアログ(`src/ui/settings/SavePresetDialog.tsx` 新規)

- 構成:
  - `Dialog` の `headline` は「現在のルールを保存」。
  - 本文は名前の入力欄。`PointField.tsx` と同じ素の `<input type="text">` で、`aria-label="名前"`・`enterKeyHint="done"`。
  - **フォーカスは `autoFocus`(`autofocus` 属性)で入れる。** `md-dialog` は `showModal()` の後に `querySelector('[autofocus]')?.focus()` を呼ぶ(`dialog.js:155-159`)。そのため `useEffect` から `focus()` は呼ばない。
  - エラー文: 21 文字以上なら「20文字以内」、組み込みと同名なら「組み込みのプリセットと同じ名前です」。空・空白のみのときは出さない。
  - `actions` は「キャンセル」(`text`)と「保存」(`filled`。検査に反するときは disabled)。
- 動作:
  - Enter は「保存」と同じ。
  - 同名の利用者プリセットがあるときは、「保存」で保存ダイアログを閉じて上書き確認ダイアログを開く。入力値は `PresetRow` が state に持っておく。
  - 上書き確認で「キャンセル」を押したら、**保存ダイアログに入力値を保ったまま戻る**。「上書き」なら差し替えて、すべて閉じる。

#### 確認ダイアログ

| 種類 | headline | actions | キャンセル後 |
| --- | --- | --- | --- |
| 上書き | 「名前」を上書きしますか | 「キャンセル」(`text`)・「上書き」(`filled`) | 保存ダイアログへ戻る(入力値を保つ) |
| 削除 | 「名前」を削除しますか | 「キャンセル」(`text`)・「削除」(`filled`) | 閉じて設定画面に戻る(メニューは閉じたまま) |

`actions` の書き方は `MdGallery.tsx:151-170` に合わせる。

#### 色・タップ領域

- 色はすべて `--md-sys-color-*` トークン(エラー文は `--md-sys-color-error`)。
- タップ領域:
  - 組み込みの項目と「現在のルールを保存…」の行は、既定の高さ 56px。
  - 利用者プリセットの行は 48px。
  - 削除ボタンは上記の例外。
  - 入力欄は高さ 48px 以上。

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
  - 名前 `" 家ルール "` は「家ルール」として採用し、`repaired` になる
  - 11 件以上は 10 件に切る
  - 保存→読み込みの往復
  - `upsertUserPreset` の上書きで位置を保つ、`removeUserPreset`
  - `validatePresetName`: `'\u{1F004}'.repeat(20)` は可(`[...s].length === 20`・`s.length === 40`)、21 個は `'too-long'`
- `src/core/rule-storage.test.ts`: 既存のケースはそのまま通す。`restoreStoredRule`・`toStoredRule` の単体テストを足す。
- `src/core/rule-preset.test.ts`: `matchPreset`(組み込み優先・利用者一致・custom)を足す。I197-P01 を §6A.2 のとおり改める。
- `src/ui/settings/PresetRow.test.tsx`(**既存ファイル**):
  - I197-preset-menu は新しい props を渡さずに呼んだまま残す(新 props は省略可能なので型エラーにならない)。項目数の期待値を `2` → `3`(組み込み 2 件 +「現在のルールを保存…」)に改め、コメントもそれに合わせる。
  - 新規ケースを足す: 利用者プリセット名の状態表示、利用者 0 件では区切りが 1 つ・1 件以上では 2 つ、保存項目の disabled 条件(一致時・10 件時)、削除ボタンのクリックで `onApplyPreset` が呼ばれないこと(DOM テストで end の div のネイティブ伝播止めを確かめる)。
  - `MenuItem` の `onEndClick`: end 内の click で `onEndClick` が呼ばれ、`onSelect` が呼ばれないこと。end 内の Space・Enter の keydown が `<li>` に届かず、Escape・矢印は届くこと(DOM テスト。jsdom で Shadow DOM を伴う挙動が再現できない部分は A8・A10・A18 に委ねる)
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

§4 のタップ領域の例外の表に、§5.4「タップ領域の例外」の行を足す。

## 10. 統括への確認事項

なし(Q1〜Q10 と方式A・例外はオーナー判断で確定)。方式Bへの切り替えは、§5.4 の条件に当たったときだけ、統括への報告を経て行う。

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
| A2 | `npx vitest run src/core/user-presets.test.ts src/core/rule-storage.test.ts src/core/rule-preset.test.ts src/ui/settings/PresetRow.test.tsx src/ui/icons/symbol-paths.test.ts` と `git diff main -- src/core/rule-storage.test.ts` | 合格し、§8 の各ケースがある。rule-storage.test.ts の差分は import の追記(Biome による組み替えを含む)と新規ケースの追加だけで、既存の `test`/`it` ブロックの中身に変更・削除がない |
| A3 | `localStorage.clear()` → 再読込 → 設定画面のプリセットメニューを開く | 組み込み 2 件・区切り 1 つ・「現在のルールを保存…」(disabled)だけ |
| A4 | 赤ドラを「赤なし」に変える(状態表示「カスタム」)→「現在のルールを保存…」→ 名前「 テスト1 」で保存 | 状態表示が「テスト1」。`JSON.parse(localStorage.getItem('mj3calc.userPresets'))` が `{version:1, presets:[{name:'テスト1', stored:{version:3, rule:{…15項目, red:0}}}]}` |
| A5 | 別のルールにする → 「現在のルールを保存…」を開く。名前を空・空白のみ・`'\u{1F004}'.repeat(21)`・「ホロじゃんルール」の順に入れる。続けて `'\u{1F004}'.repeat(20)` を入れて保存する。その後、メニューでそのプリセットの削除ボタン →「削除」 | 前の 4 つはいずれも「保存」disabled。空・空白のみではエラー文が出ず、21 個と組み込み同名ではエラー文が出る。20 個は保存でき、件数 2 になる。削除後は件数 1(「テスト1」だけ) |
| A6 | 雀魂・一番街ルールを適用 → メニューで「テスト1」を選ぶ | ルールが赤なしになり、状態表示「テスト1」 |
| A7 | ツモ損を変える → 保存ダイアログで「テスト1」と入れて「保存」→ 上書き確認で「キャンセル」→ 戻った保存ダイアログで「保存」→「上書き」 | 「キャンセル」の後、保存ダイアログに「テスト1」が入ったまま戻り、保存データは変わっていない。「上書き」の後、件数は 1 のまま、`rule.tsumoLoss` が新しい値 |
| A8 | 雀魂・一番街ルールを適用 → メニューで「テスト1」の削除ボタンを押す →「キャンセル」→ もう一度メニューで削除ボタン →「削除」 | 削除ボタンを押しても `mj3calc.rule` が変わらない(適用されない)。メニューが閉じて確認ダイアログが開く。「キャンセル」で何も変わらない。「削除」で `presets` が空配列 |
| A9 | 別のルールにして名前「テスト2」で保存 → 雀魂・一番街ルールを適用 → メニューを開く。`.settings-preset-menu__safe` と削除ボタンのホストの `getBoundingClientRect()` を取る | セーフゾーンの幅 12px(±0.5px)、高さがホストの高さと等しい(±0.5px)。セーフゾーンの右端がホストの左端と等しい(±0.5px)。行(`md-menu-item`)の高さ 48px(±0.5px) |
| A10 | A9 の続き。セーフゾーンの左端から 4px 右(押しても何も起きない幅の中央)を `computer` の left_click で押す。続けて矢印キーで別の項目へ移ってから、同じ点をもう一度押す | どちらのクリックでも `mj3calc.rule`・利用者プリセットが変わらず、確認ダイアログが出ず、メニューは開いたまま(矢印キーの後も閉じない) |
| A11 | A9 の続き。削除ボタンのホストの矩形を `r` とし、`document.elementFromPoint(r.left - 2, r.top + r.height/2)` と `elementFromPoint(r.left + r.width/2, r.top - 2)` の結果を見る(`composedPath` ではなく返った要素が `md-icon-button` かどうか) | 記録項目。両方 `md-icon-button` なら、タップ領域は 48×48px(`.touch` が効いている)。そうでなければ 40×40px(例外の最低値)として記録する。どちらでも合格。ただしホストは 40×40px 以上(±0.5px) |
| A12 | `localStorage.setItem` で、すべて異なる Rule の利用者プリセットを 10 件入れて再読込 → 別のルールにしてメニューを開く | 10 件が保存順に並び、「現在のルールを保存…」が disabled |
| A13 | `presets` に、正常 1 件・`stored.version: 99` 1 件・`name: 5` 1 件・`stored.version: 1`(v1 形式で `localYaku: true`)1 件・名前 `" 家ルール "` 1 件を入れて再読込 | 正常・v1・「家ルール」(前後の空白なし)の 3 件だけが表示される。v1 のものを適用するとローカル役が一番街。例外・白画面なし |
| A14 | `mj3calc.userPresets` に `"{"` を入れて再読込 | 0 件で表示され、設定画面が通常どおり動き、`mj3calc.rule` は影響を受けない |
| A15 | 幅 375px。別のルールにして名前「あ」×20 で保存し、プリセット行とメニューを表示する | 状態表示とメニュー項目の名前の要素がそれぞれ `scrollWidth > clientWidth`、かつ高さが 1 行分(`getComputedStyle().lineHeight` 以下 ± 1px)。screenshot で末尾が「…」。`document.documentElement.scrollWidth <= 375`、メニューの `getBoundingClientRect().right <= 375` |
| A16 | 組み込みの項目と入力欄の `getBoundingClientRect()` | 組み込みの項目は高さ 48px 以上、入力欄は高さ 48px 以上 |
| A17 | ライト・ダーク両方で、保存ダイアログ・確認ダイアログ・メニューを screenshot。`git diff main -- src \| grep -E '^\+[^+]' \| grep -E '#[0-9a-fA-F]{3,8}\b'` | 文字・エラー文が読める。grep のヒットが Issue 番号(`#113` 等)とテストの文字列だけで、色の HEX が無い(ヒットは目視で判定) |
| A18 | キーボード。前提: 利用者プリセット 1 件、雀魂・一番街ルールを適用。手順は下の (1)〜(7)。 | (1) で入力欄にフォーカスがある(`document.activeElement` が input) |
| | (1) 別のルールにして保存ダイアログを開く。名前「テスト3」を入れて `Enter` | 保存される |
| | (2) 雀魂・一番街ルールに戻してメニューを開く。矢印で利用者プリセットへ移り `Tab` | 削除ボタンにフォーカスがある(`menu.querySelector(':focus-within')`・`document.activeElement` で確認)。メニューは開いたまま。**届かなければ不合格とし、統括へ報告する(方式Bの判断材料)** |
| | (3) `Enter` | 適用されず、削除確認ダイアログが開く |
| | (4) `Escape` | 確認ダイアログが閉じ、何も変わらない |
| | (5) もう一度メニューを開き、矢印で利用者プリセットへ移り `Enter` | 適用される |
| | (6) もう一度メニューを開き、矢印で項目を上下に移る | 区切りは飛ばされる |
| | (7) `Escape` | メニューが閉じ、何も変わらない |
| A19 | `npx vitest run src/core/rule-preset.test.ts` と `grep -n "localYakuSet" src/core/rule-preset.ts` | テスト合格。`HOLOJAN_RULE` の定義に `localYakuSet` が無い。改訂後の I197-P01 で、`DEFAULT_RULE` との差分が `roundedMangan`・`tenhoDoubleYakuman` の 2 項目だけ |
| A20 | 画面: 設定画面で「ホロじゃんルール」を適用 | 状態表示「ホロじゃんルール」、ローカル役「なし」、切り上げ満貫あり、天和時のダブル役満は和了牌。ローカル役をホロじゃんに変えると「カスタム」になる。選択肢に「ホロじゃん」が残っている |
| A21 | `git diff main -- docs/mahjong-rules.md docs/requirements.md CREDITS.md` | mahjong-rules.md 10行の差分の句がローカル役なしに改まり、固定値・ノーテン罰符・公式未照合の注記が残り、#113 の改訂注記と更新日の追記がある。requirements.md §3.5 の該当行が【確定】になり、§4 の例外の表に削除ボタンの行(§5.4)が加わり、更新日の追記がある。CREDITS.md が 18 アイコン |
| A22 | `git diff main -- src docs CREDITS.md \| grep -E '^\+[^+]' \| grep -nE '/Users/\|/home/'` | ヒットが本設計書の A22 の行(検査コマンド自身)だけ。設計書を差分に含まない場合は 0 件(grep の終了コード 1 を合格とする) |

## 12. 実挙動未確認の箇所

- §5.4 (a)(b): end slot の div でのネイティブな `click` と `Space`/`Enter` の止め方で、次の 3 点が成り立つこと(A8・A10・A18)。コード上の経路は §13 で確認済み。
  - 適用が起きない
  - 削除の処理が 1 回だけ走る
  - Escape・矢印・外側クリックの判定が保たれる
- §5.4 (c): `--md-menu-item-*` の上書きで行が 48px になること(A9)。`.touch` が切られないこと(A11)。
- `Tab` で削除ボタンに届くこと(A18 (2))。
- セーフゾーンを押したときの行の ripple(見た目だけ。合否に使わない)。
- メニューの `max-width` と、375px での表示(A15)。
- `md-divider` をメニュー内に置いたときの見た目。

## 13. 外部事実の確認記録

`M=node_modules/@material/web` とする。

| 事実 | 実行したコマンド | 結果 |
| --- | --- | --- |
| Material Web の版 | `grep '"version"' $M/package.json` | `"version": "2.5.0"` |
| React の版 | `grep -n '"version"' node_modules/react/package.json` | `"version": "19.3.1"` |
| 現行の Rule の項目数・保存版 | `grep -n "toHaveLength(15)" src/core/rule-preset.test.ts`、`src/core/rule-storage.ts` を読んだ | 89・90行に `toHaveLength(15)`。`RULE_STORAGE_VERSION = 3`、版 1・2 の移行あり |
| `pickRule` の戻り値の型 | `grep -n "const pickRule" -A3 src/core/rule-storage.ts` | `Record<string, unknown>`(§4.2 で `Rule` に改める) |
| `md-menu-item` のリスナー | `sed -n 115,125p $M/menu/internal/menuitem/menu-item.js` | Shadow 内の `<li>` に `@click`・`@keydown` |
| close-menu を出す条件 | `sed -n 20,60p $M/menu/internal/controllers/menuItemController.js`、`grep -n "KeydownCloseKey = " -A5 $M/menu/internal/controllers/shared.js` | click で常に出す。keydown は `Escape`・`Space`・`Enter` だけ |
| メニューの外側判定 | `sed -n 338,372p`・`sed -n 440,470p`・`sed -n 760,770p` `$M/menu/internal/menu.js` | `handleFocusout` は `relatedTarget` なしのとき `pointerPath.includes(this)` なら閉じない。`onWindowPointerdown` は `pointerPath = composedPath()`(window のバブリング)。`onDocumentClick`(capture)はパスにメニューが無ければ閉じる。`handleKeydown` は `pointerPath = []` の後に `listController.handleKeydown` |
| capture の keydown とタイプアヘッド | `sed -n 574,586p $M/menu/internal/menu.js`、`sed -n 110,135p $M/menu/internal/controllers/typeaheadController.js` | `captureKeydown` は `target === this` のときだけ閉じ、必ず `typeaheadController.onKeydown` を呼ぶ。タイプアヘッドは Space・Enter・Arrow*・Escape では始まらない |
| メニューの移動対象 | `sed -n 240,252p`・`sed -n 905,911p` `$M/menu/internal/menu.js` | `isItem` は `hasAttribute('md-menu-item')`、`slotItems` は `queryAssignedElements({flatten:true})` |
| 行の寸法 | `grep -o "padding-top:[^;]*;padding-bottom:[^;]*" $M/menu/internal/menuitem/menu-item-styles.css`、`grep -o "min-height:[^;]*" $M/menu/internal/menuitem/menu-item-styles.css` | `padding-top:var(--md-menu-item-top-space, 12px);padding-bottom:var(--md-menu-item-bottom-space, 12px)`、`min-height:var(--md-menu-item-one-line-container-height, 56px)` |
| `md-icon-button` の大きさ | `grep -o "state-layer-width[^;]*" $M/iconbutton/internal/standard-styles.css`、`grep -o "touch{[^}]*}" $M/iconbutton/internal/shared-styles.css`、`grep -o "[^}]*touch{display:none}" 同` | ホスト既定 40px。`.touch{position:absolute;height:max(48px,100%);width:max(48px,100%)}`。`:host([touch-target=none]) .touch{display:none}` |
| `aria-keyshortcuts` の扱い | `grep -n "keyshortcuts\|KeyShortcuts" $M/internal/aria/aria.js` | 24行に `'ariaKeyShortcuts'`(委譲の対象。`<li>` には転送されない。本書では使わない) |
| `md-dialog` の autofocus | `sed -n 155,162p $M/dialog/internal/dialog.js` | `showModal` の後に `this.querySelector('[autofocus]')?.focus()` |
| `md-divider` は role を付けない | `grep -c "role" $M/divider/internal/divider.js` | `0` |
| `Divider` の props | `sed -n 9,14p src/ui/md/Divider.tsx` | `ref`・`inset`・`className` だけ |
| `IconButton` の onClick | `sed -n 32,70p src/ui/md/IconButton.tsx` | React の prop として `md-icon-button` に渡している |
| `RuleSection` の制御版分岐 | `sed -n 20,36p src/ui/settings/RuleSection.tsx` | 3 つの props があると `RuleSectionView` を直接返す |
| アイコンの数 | `grep -c "export const SYMBOL" src/ui/icons/symbol-paths.ts` ほか | 17 個。テスト 63行 `toHaveLength(17)`。CREDITS.md 35行「17 アイコン分」 |
| requirements §4 のタップ領域の例外表 | `grep -n "^## 4\|例外" docs/requirements.md` | 79行が原則と「個別の例外規定は以下の表」。83〜86行に既存の例外(ゴミ箱は #55・#48) |
| Material Symbols `delete` Outlined 24px の path | 未実行 | 未確認(製造担当が `symbol-paths.ts:3-4` と同じ出典から取得) |
| §5.4 の実ブラウザ挙動 | 未実行(コードの読みだけ) | 未確認 |
