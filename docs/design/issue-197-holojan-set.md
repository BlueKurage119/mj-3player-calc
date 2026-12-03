# Issue #197 ホロじゃんセットと三風刻の追加 設計書

- 対象Issue: #197
- 設計担当: mj3calc-designer(Claude Opus 5.5)
- 基準コミット: main 6736da5(#196 マージ済み)
- 並行: #198(天和時のダブル役満の判定。別worktree。設計書はブランチ `claude/issue-198-tenhou-double-865472` の `docs/design/issue-198-tenhou-double.md`)
- 状態: 第4版(第3版の独立レビュー9件とプリセット表示名のオーナー判断 2026-12-03 を反映・設計承認待ち)

## 1. 目的と範囲

- ローカル役の選択肢「ホロじゃんセット」(9役。Issue 本文は大車輪・大竹林を1系統として「8役」と表記)を計算コアで有効にし、新役「三風刻」を追加する
- ローカル役の設定 UI を、ツモ損と同じダイアログ形式(なし/一番街/ホロじゃん)に変える
- 組み込みプリセット「ホロじゃん」を追加し、プリセット行の UI をドロップダウンにする
- 範囲外: 天和時のダブル役満の判定(#198)、ノーテン罰符(扱わない)

## 2. 参照資料と設計判断の根拠

| 資料 | 使い方 |
| --- | --- |
| `gh issue view 197` | 確定事項(9役・三風刻の定義・十三不搭と天和/地和・プリセット差分・ノーテン罰符なし) |
| `docs/design/issue-196-rule-reduction.md` 3章・8章 | 固定命名(`LocalYakuSet`・`usesIchibangaiYaku`・`'holojan'`)と、UI 差し替え箇所(`switchSelected`・`switchRuleValue`・`RULE_ITEMS.localYakuSet`) |
| `docs/design/issue-50-settings-screen.md` §4.7・§12 | ツモ損ダイアログ(`TsumoLossRow`)の仕様と、`Select` を設定画面で使う設計が監修で廃止された経緯 |
| #198 設計書 2章・7章(上記ブランチ) | `Rule.tenhoDoubleYakuman`(`'always' \| 'by-winning-tile'`)・`RULE_STORAGE_VERSION = 3`・衝突見込み |
| `docs/mahjong-rules.md` §4.2・§4.2.1・§4.2.2 | 既存ローカル役の成立条件(三風刻以外の8役はこれを流用) |
| 実コード | `src/core/rule.ts`・`rule-items.ts`・`rule-preset.ts`・`local-yaku.ts`・`hora.ts`・`result.ts`・`yaku.ts`、`src/ui/settings/*`・`src/ui/state/situation-rules.ts`・`src/ui/md/Select.tsx` |

### 2.1 確定事項(ヒアリング済み。再検討しない)

1. ホロじゃんセット = 三連刻(2)・三風刻(2、新設)・一色三順(3、喰い下がり)・一色四順(役満)・四連刻(役満)・人和(役満)・大車輪/大竹林/十三不搭(役満、門前)。三風刻以外の飜数・成立条件は §4.2 と同じ
2. 三風刻 = 風牌3種の刻子(槓子を含む)。場風・自風は問わない。**手牌(副露を含む)の北の刻子は数え、抜き北は数えない**。小四喜・大四喜は役満のみ採用し複合しない
3. 十三不搭は天和・地和と複合しない(現行 §4.2.2 を踏襲。国士の形なら国士優先)
4. プリセット「ホロじゃん」= 段位戦ルールとの差分が `roundedMangan: true`・`localYakuSet: 'holojan'` だけ。`doubleYakuman: true`・`multipleYakuman: true` の固定値(段位戦の既定と同値)
5. ローカル役 UI はツモ損と同じダイアログ形式。選択肢ごとに採用役の説明を付ける
6. 【確定】三風刻と場風・自風(・共通役牌の北)の役牌は**複合あり(併加)**。オーナー判断(2026-12-03、U1)。出典: Wikipedia「麻雀のローカル役」三風刻の節(版 oldid=111594506、2026-11-01T00:28:47Z。https://ja.wikipedia.org/w/index.php?title=%E9%BA%BB%E9%9B%80%E3%81%AE%E3%83%AD%E3%83%BC%E3%82%AB%E3%83%AB%E5%BD%B9&oldid=111594506 。MediaWiki API で版と原文を取得して確認。同節は、含まれる役牌と複合する旨と、東場の東家でダブ東+三風刻が満貫になる例を記す)。出典の範囲は三風刻と役牌の複合まで。北を共通役牌にしたときの北の役牌との複合は、出典に記述がなく、同じ役牌として併加とするオーナー判断による
7. 【確定】プリセット行は、左に現在の状態(雀魂・一番街ルール/ホロじゃんルール/カスタム)、右に「プリセット」と表示するドロップダウン(選択肢は雀魂・一番街ルール・ホロじゃんルールの2つ。表示名はオーナー判断 2026-12-03)。「カスタム」項目・「段位戦ルールに戻す」ボタンは置かない(オーナー判断 2026-12-03・首席経由。U2 A案を具体化し、旧 U4 を置き換え)

### 2.2 出典の扱い(07号)

- ホロじゃんのルール(採用9役・三風刻・段位戦との差分)は**オーナー提供の情報**であり、ホロじゃん公式資料との照合は未実施。`docs/mahjong-rules.md` にもその旨を書く(6章)
- 三風刻の飜数(2飜)・定義は Issue #197 のオーナー判断(2026-12-02・12-03)を根拠とし【確定】。役牌との複合も【確定】(2.1 の6)
- 他の8役は既存 §4.2.1(Issue #14、オーナー監修)の成立条件をそのまま使う

## 3. 命名(固定)

| 識別子 | 定義 | 置き場所 |
| --- | --- | --- |
| `LocalYakuName` | `'tsubame-gaeshi' \| 'kan-furi' \| 'toiputao' \| 'shiiaru-raotai' \| 'uumensai' \| 'sanrenko' \| 'sanpuko' \| 'isshoku-sanjun' \| 'renho' \| 'surenko' \| 'isshoku-yonjun' \| 'beni-kujaku' \| 'koitten' \| 'kokuiso' \| 'daisharin' \| 'daichikurin' \| 'ishino-ue' \| 'shisanputa' \| 'kinmonkyo' \| 'tohoku-shinkansen' \| 'junsei-ryuiso' \| 'daichisei'` | `src/core/rule.ts` |
| `LOCAL_YAKU_SET_MEMBERS` | `Readonly<Record<Exclude<LocalYakuSet,'none'>, readonly LocalYakuName[]>>`。`ichibangai` = `'sanpuko'` 以外の21役、`holojan` = `sanrenko, sanpuko, isshoku-sanjun, isshoku-yonjun, surenko, renho, daisharin, daichikurin, shisanputa` | `src/core/rule.ts` |
| `usesLocalYaku(rule, name)` | `(rule: Pick<Rule,'localYakuSet'>, name: LocalYakuName) => boolean`。`'none'` は常に false | `src/core/rule.ts` |
| 役名 `'sanpuko'` | `NormalYaku` の名前。表示名「三風刻」 | `yaku.ts` の `yakuNames`(`'sanrenko'` の直後)、`src/ui/result/hora/labels.ts` |
| `RulePresetId` | `'ranked' \| 'holojan'` | `rule-preset.ts` |
| `HOLOJAN_RULE` | `Object.freeze({ ...DEFAULT_RULE, roundedMangan: true, localYakuSet: 'holojan' })` | `rule-preset.ts` |
| `LOCAL_YAKU_SET_DESCRIPTIONS` | `Record<LocalYakuSet, string>`(5.1) | `src/ui/settings/rule-help.ts` |
| `ChoiceDialogRow` | `TsumoLossRow` を汎用化したもの(5.1) | `src/ui/settings/ChoiceDialogRow.tsx` |

- `usesIchibangaiYaku` は全参照を `usesLocalYaku` に置き換えたうえで**削除**する(#198 設計書は参照していない)
- `Rule` のキーは増えない(`localYakuSet` の値域は #196 で `'holojan'` を含み済み)。よって**本Issueは `RULE_STORAGE_VERSION` を上げない**

## 4. 計算コア

### 4.1 役判定の切り替え(`usesIchibangaiYaku` → `usesLocalYaku`)

行番号は main 6736da5 時点。

| 箇所 | 変更 |
| --- | --- |
| `local-yaku.ts` 142(`judgeMentsuLocalYaku` 冒頭) | `ctx.rule.localYakuSet === 'none'` で早期 return。以降の各役の判定を `usesLocalYaku(ctx.rule, '<役名>')` で個別にガードする(四連刻・一色四順・紅孔雀・紅一点・黒一色・大車輪・大竹林・石の上にも三年・金門橋・東北新幹線・純正緑一色・燕返し・槓振り・推不倒・十二落抬・五門斉・三連刻・一色三順、新設の三風刻) |
| `local-yaku.ts` 478(`judgeChitoitsuLocalYaku`) | 同様に冒頭は `'none'` で早期 return、各役(大七星・黒一色・大車輪・大竹林・石の上にも三年・燕返し・槓振り・推不倒・五門斉)を個別ガード |
| `local-yaku.ts` 569(`judgeKokushiLocalYaku`) | `usesLocalYaku(rule, 'ishino-ue')` |
| `local-yaku.ts` 657・759(十三不搭) | `usesLocalYaku(rule, 'shisanputa')` |
| `result.ts` 173 | `usesLocalYaku(rule, 'shisanputa')` |
| `hora.ts` 450・1001・1243(人和のロン形) | `usesLocalYaku(rule, 'renho')` |
| `situation-rules.ts` 63 | `key === 'tsubameGaeshi'` → `usesLocalYaku(rule,'tsubame-gaeshi')`、`'kanFuri'` → `usesLocalYaku(rule,'kan-furi')` |
| `situation-rules.ts` 86(`tenhoLabel`) | `usesLocalYaku(rule, 'renho') ? '地和/人和' : '地和'` |
| `situation-rules.ts` 168・169 | それぞれ `'tsubame-gaeshi'`・`'kan-furi'` で判定 |

効果: ホロじゃんでは燕返し・槓振りの状況トグルは出ない(既存テスト `situation-rules.test.ts` 80〜126行の holojan=非表示の期待は維持)、子の天和入力のラベルは「地和/人和」になる(同 141行以降の holojan の期待は、人和を含むため**変わる**。テストを更新する)。

### 4.2 三風刻(`judgeMentsuLocalYaku`、三連刻の直後)

- 条件: `kotsuList`(手牌の刻子+副露の刻子・槓子+和了で完成した刻子。`hora.ts` 172行の `allMentsu`)のうち、牌が風牌(`tileCountsFirstIndex.z + 0..3`)である刻子の**種類数が3以上**
- 抜き北は `allMentsu` に含まれない(`input.melds` と分解結果だけで作られる)ため、追加の除外処理は不要。「抜き北は数えない」はこの構造で満たす
- 結果: `yaku.push({ yaku: { type: 'yaku', name: 'sanpuko', han: 2 }, ron: true, tsumo: true })`。門前・副露を問わず2飜(喰い下がりなし)
- 種類数が4(大四喜形)・3+風牌雀頭(小四喜形)のとき: 役満が成立するので通常役は採られない(既存の役満優先処理に依存)。受け入れ条件 AC-3 のテストで確認する
- 役牌(場風・自風・北の共通役牌・三元牌)は従来どおり別途付く(【確定】U1: 併加)。北の扱いが `'yakuhai'` のときの北刻子の役牌も同じ
- 七対子・国士の形では判定しない(刻子が無い)

### 4.3 プリセット(`src/core/rule-preset.ts`)

- `RULE_PRESETS` に2件目 `Object.freeze({ id: 'holojan', name: 'ホロじゃんルール', rule: HOLOJAN_RULE })` を追加(1件目と同じく `Object.freeze`)。`findRulePreset` は変更不要(配列を順に比較)
- 【確定】表示名の変更(オーナー判断 2026-12-03): 1件目の `name` を `'段位戦ルール'` → `'雀魂・一番街ルール'`(21行)、2件目は `'ホロじゃんルール'`。冒頭コメント4行「段位戦ルールの値は所定値」は「雀魂・一番街ルール(段位戦)の値は所定値」に直す。変更範囲は表示名と、それに直接依存する文言・テスト・コメントだけとする: `rule-preset.ts` 4・21行、`PresetRow.tsx` のフォールバック文字列(現17行 `'段位戦ルール'`)、`src/ui/engine/premise-rules.ts` 25行のコメント「段位戦ルールとの差分」→「雀魂・一番街ルールとの差分」、`rule-preset.test.ts` 25行、`RuleSection.test.tsx` 40・52・53・55・57・87行の期待文言(計8行。55・57・87行は戻すボタン削除でテストごと書き換わる)。`id: 'ranked'`・概念としての「段位戦」(#190 のピル方針、`docs/mahjong-rules.md` の出典記述、過去の設計書)は変えない
- 冒頭コメントの出典に「ホロじゃん: オーナー提供情報(公式照合未実施)。Issue #197」を加える
- `tenhoDoubleYakuman` の値は7章のとおり、後に完了するほうが設定する

## 5. UI

### 5.1 ローカル役のダイアログ化

- `src/core/rule-items.ts`
  - `SelectRuleKey` に `'localYakuSet'` を追加。`SwitchRuleKey` は boolean 7項目に戻る。コメントを「残り7項目(boolean)」に直す
  - `localYakuSet` 項目を `{ key: 'localYakuSet', kind: 'select', label: 'ローカル役', options: [{ value: 'none', label: 'なし' }, { value: 'ichibangai', label: '一番街' }, { value: 'holojan', label: 'ホロじゃん' }], defaultValue: DEFAULT_RULE.localYakuSet }` にする(位置は現行どおり `openRiichi` の直前)
- `src/ui/settings/settings-logic.ts`: `switchSelected`・`switchRuleValue` を削除。`RuleItemRow` の switch 分岐は `selected={rule[item.key]}`(`SwitchRuleKey` が boolean のみになるため型が通る)・`onRuleValueChange(item.key, checked)` に戻す
- `TsumoLossRow.tsx` を `ChoiceDialogRow.tsx` に改名・汎用化(専用行を増やさない。ダイアログの見た目・操作を1か所に保つため):
  ```ts
  export interface ChoiceDialogRowProps {
    item: SelectRuleItem;
    rule: Rule;
    descriptions: Readonly<Record<string, string>>;
    onChange: (value: SelectRuleItem['options'][number]['value']) => void;
  }
  ```
  `onChange` の型と `RuleItemRow` 側の受け渡し: `RuleItemRow` では既存の ConnectedButtonGroup 分岐(63行)と同じく `onChange={value => onRuleValueChange(item.key, value as Rule[typeof item.key])}` とキャストして渡す(ジェネリック化はしない)。
  中身は現行 `TsumoLossRow` と同じ(`TSUMO_LOSS_DESCRIPTIONS[...]` を `descriptions[key]` に置換)。`RuleItemRow` の select 分岐で、`tsumoLoss` は `TSUMO_LOSS_DESCRIPTIONS`、`localYakuSet` は `LOCAL_YAKU_SET_DESCRIPTIONS` を渡す(対象キーは `DIALOG_CHOICE_KEYS = ['tsumoLoss','localYakuSet'] as const` 等で判定。命名は任意)
- `rule-help.ts`
  - `RULE_HELP_TEXTS.localYakuSet` を削除(ツモ損と同じく、ダイアログ内の説明で足りる。#50 §4.4 の方針)。13行の JSDoc「連風牌の雀頭・ツモ損には付けない」を「連風牌の雀頭・ツモ損・ローカル役には付けない」に更新する
  - 追加(U3 確定: 一番街・ホロじゃんは採用役を列挙するだけの文言にする。なしは設計書のまま):
    - `none`: `'ローカル役を採用しない'`
    - `ichibangai`: `'燕返し・槓振り・推不倒・十二落抬・五門斉・三連刻・一色三順・人和・四連刻・一色四順・紅孔雀・紅一点・黒一色・大車輪・大竹林・石の上にも三年・十三不搭・金門橋・東北新幹線・純正緑一色・大七星を採用する'`
    - `holojan`: `'三連刻・三風刻・一色三順・一色四順・四連刻・人和・大車輪・大竹林・十三不搭を採用する'`
- `HelpScreen.tsx` 323行【設計案】: 「…一番街を選ぶと、一番街ルールのローカル役をまとめて採用します。」の後に「ホロじゃんを選ぶと、ホロじゃんで採用されているローカル役(三風刻を含む)を採用します。」を加える
- `rule-groups.ts`: 変更なし(`local` は `['openRiichi','localYakuSet']` のまま)

### 5.2 プリセット行(【確定】オーナー判断 2026-12-03・首席経由。先の U4「可視ラベルなし・aria-label のみ」を置き換える)

確定した構成(UI の構成のみ【確定】。部品の選定は 5.2.1 の【設計案】):

- 左: 現在の状態を文字で表示する(「雀魂・一番街ルール」/「ホロじゃんルール」/「カスタム」)。現行 `PresetRow` の `settings-preset-row__label` の表示をそのまま残し、`findRulePreset(rule)` の結果を `RULE_PRESETS` の `name`(一致なしは「カスタム」)で表示する
- 右: 画面に「プリセット」と表示されるドロップダウン(操作専用)。選択肢は「雀魂・一番街ルール」「ホロじゃんルール」の2つだけ。選ぶとそのルールに切り替わる(確認ダイアログなし)
- 選べない「カスタム」項目は置かない。「段位戦ルールに戻す」ボタンは置かない

#### 5.2.1 部品の選定(【設計案】(b) メニューボタン。設計承認時にオーナーへ確認する)

| 案 | 実物で確認したこと | 評価 |
| --- | --- | --- |
| (a) `md-outlined-select`(`src/ui/md/Select.tsx`)を使い、選択後に値を空へ戻して「プリセット」表示に戻す | `node_modules/@material/web/select/internal/select.js` 569〜584行: 項目選択時は `selectItem` の戻り値 `hasChanged` が真のときだけ `dispatchInteractionEvents()`(input/change)を発火する。同値選択では change が出ない。また `Select.tsx` の `useLayoutEffect` は毎描画 `value` を書き戻すため、値を空に戻す処理と React 側の `value` を常に `''` に固定する必要がある | 不採用。値を表示する部品を操作専用に転用するため、空表示・同値選択・`useLayoutEffect` の書き戻しの3点で回避策が要る。設定画面チャンクに select 一式が増える(#50 の esbuild 概算で select+switch 約13,500 B) |
| (b) ボタン+`md-menu`(`src/ui/md/Menu.tsx` の `Menu`・`MenuItem`) | `Menu` は `anchor`(ref)・`open`・`onClose` を受け、`positioning="popover"` で開く(Menu.tsx 17〜65行)。`MenuItem` は `onSelect`・`disabled` を持つ(69〜119行)。`AppHeader.tsx` 89行でヘッダーメニューとして実運用中、`MdGallery.tsx` 174〜183行に見本あり | **採用**。MD3 のメニューボタンの形で「操作専用」と一致する。同値選択も `onSelect` が毎回呼ばれる。`Menu` はメインチャンクで既に読み込まれており、`src/ui/md` の変更は不要 |

(b) の実装:

- `PresetRow.tsx`:
  - ルート要素 `<div className="settings-preset-row">`(クラス維持。AC-10 のチャンク特定に使う)
  - 左 `<span className="settings-preset-row__label">{状態}</span>`(フォールバック文字列も `'雀魂・一番街ルール'`)
  - 右 `<button type="button" className="settings-preset-row__menu-btn" aria-haspopup="menu" aria-expanded={open} ref={anchorRef} onClick={() => setOpen(v => !v)}>プリセット<SymbolIcon d={SYMBOL_EXPAND_MORE} size="1.25rem" /></button>`。見た目は現行 `.settings-preset-row__reset-btn`(settings.css 69行)のトークンを流用したテキストボタン(新しい色は使わない)
  - `<Menu open={open} anchor={anchorRef} onClose={() => setOpen(false)}>` の中に `RULE_PRESETS.map(p => <MenuItem key={p.id} onSelect={() => { onApplyPreset({ ...p.rule }); setOpen(false); }}>{p.name}</MenuItem>)`
  - props: `onResetToRanked` を `onApplyPreset: (rule: Rule) => void` に改名(呼び出し側 `RuleSection.tsx`・`RuleSectionViewProps` も追従)
- `settings.css`: `.settings-preset-row__reset-btn`(69・81行)を `.settings-preset-row__menu-btn` に改名・調整(`:disabled` の規則は削除)。タッチ領域 48dp のため `.settings-preset-row__menu-btn` に `min-height: 3rem; display: inline-flex; align-items: center;` を指定する(`.settings-preset-row` 自体も `min-height: 3rem; align-items: center`)
- `src/ui/md/Select.tsx`・`jsx.d.ts` は**変更しない**(第2版の ariaLabel・disabled 追加は不要になった)
- 現在のプリセットと同じ項目を選んだとき: `onApplyPreset` はそのプリセットのルールを渡す。値が同じなら状態は変わらない(`set-rule` の保存が走ってもよい)

**実挙動未確認**: 設定画面内での `md-menu`(popover)の位置・375px での収まり・ダークテーマでの配色。製造での確認手順は AC-9。メニューが表示されない・ボタンから大きく離れる・画面外にはみ出す・選択しても閉じない、のいずれかが起き、`Menu` の既存 props の範囲で直せない場合は、実装を止めて統括へ設計差戻しを求める(`src/ui/md/Menu.tsx` の改造や (a) への切り替えは製造担当の判断で行わない)

#### 5.2.2 画面構成(375px、設定画面のルール節)

モックは統括担当が設計承認時に作成する。製造担当はモックを作らない。

```
┌─────────────────────────────────────┐ 375px(左右 16px 余白)
│ テーマ(現行どおり)                    │
├─────────────────────────────────────┤
│ ルール                ← 既存の h2       │
│ 雀魂・一番街ルール          プリセット ▾ │ ← PresetRow(左: 状態 / 右: メニューボタン)
│                       ┌────────────┐ │
│      (開くと)  │ 雀魂・一番街ルール │ │ ← md-menu(2項目のみ)
│                │ ホロじゃんルール   │ │
│                       └────────────┘ │
│ 赤ドラ   [赤なし|2枚|4枚]              │
│ 喰い断 ……(基本項目は現行どおり)        │
│ ツモ損                ツモ損あり  >     │
│ ▸ 詳細設定                             │
│   …                                   │
│   オープンリーチ               (スイッチ) │
│   ローカル役                ホロじゃん > │ ← ChoiceDialogRow
└─────────────────────────────────────┘
ローカル役ダイアログ: 見出し「ローカル役」、ラジオ3つ(なし/一番街/ホロじゃん)+各説明(5.1)
```

### 5.3 バンドル(09号)

- 基準値(初回 JS、main 6736da5 相当で実測。10章): **131,410 B**
- 増分の見込み(初回 JS に入るもの。設定画面は遅延チャンクのため対象外):
  - `rule.ts` の `LocalYakuName`・`LOCAL_YAKU_SET_MEMBERS`・`usesLocalYaku`(役名文字列 30個程度): +250 B
  - `local-yaku.ts` の三風刻判定と役ごとのガード: +250 B
  - `yaku.ts`・`labels.ts` の `sanpuko`/「三風刻」、`rule-preset.ts` の2件目: +100 B
  - 合計 **+600 B**(概算。新規部品・依存の追加なし。`Menu` はメインチャンクに既にある)
- 目標値: **132,010 B**(131,410 + 600)。超過は不合格にしない
- 設定画面チャンク(追記扱い): 基準 14,125 B。`PresetRow` のメニュー化・`ChoiceDialogRow` で数百 B 程度の増減の見込み

## 6. `docs/mahjong-rules.md` の改訂

- 更新日行の末尾に `、2026-12-0X(Issue #197 でホロじゃんセット・三風刻・プリセット「ホロじゃんルール」を追加)`(日付は製造日)
- 9行の箇条「【確定】プリセットは「段位戦ルール」の1つとする。雀魂・麻雀一番街の三麻段位戦は…(Issue #29。出典は…)。段位戦ルールの値は、この文書の所定値(**太字**)とする」を、2プリセット前提に置き換える: 「【確定】プリセットは「段位戦ルール」と「ホロじゃん」の2つとする。段位戦ルールは、雀魂・麻雀一番街の三麻段位戦が変更可の全項目で所定値が同じであるため1つにまとめたもの(Issue #29。出典は…(現行の出典文をそのまま残す))。段位戦ルールの値は、この文書の所定値(**太字**)とする。画面での表示名は、段位戦ルールが「雀魂・一番街ルール」、ホロじゃんが「ホロじゃんルール」(Issue #197。オーナー判断 2026-12-03)」
- その直後に追加:
  `- 【確定】プリセット「ホロじゃん」を追加する。段位戦ルールとの差分は、切り上げ満貫あり・ローカル役ホロじゃんセット。ダブル役満あり・役満の複合ありの固定値とする。ノーテン罰符は扱わない(Issue #197。出典はオーナー提供の情報で、ホロじゃん公式資料との照合は未実施。オーナー判断 2026-12-02)`
- §4.2 の箇条「ローカル役は「なし／一番街セット／ホロじゃんセット」から選ぶ。…ホロじゃんセットの中身と設定画面での選択は Issue #197 で追加する。…」を、「…ホロじゃんセットは下表のとおり。設定画面ではダイアログで選ぶ。所定値は**なし**…(Issue #196・#197)」に改める
- §4.2 にホロじゃんセットの表を追加(【確定】、出典の注記つき): 2飜 三連刻・三風刻/3飜 一色三順△/役満 一色四順・四連刻・人和・大車輪▲・大竹林▲・十三不搭▲
- §4.2.1 の表に行を追加: `| 三風刻 | 風牌3種の刻子(槓子を含む)。場風・自風を問わない。抜き北は数えない(手牌・副露の北の刻子は数える)。小四喜・大四喜とは複合しない(役満のみ) |`。§4.2.1 冒頭の出典文に「三風刻の成立条件は同記事に拠らず、Issue #197 のオーナー判断による(役牌との複合は同記事による。下の箇条)」を加える
- §4.2.1 の下に `- 【確定】三風刻は場風・自風などの役牌と複合する(Issue #197。オーナー判断 2026-12-03。出典: Wikipedia「麻雀のローカル役」三風刻の節、oldid=111594506、2026-11-01 版)` を置く
- §4.2.2 は変更なし(十三不搭と天和・地和の関係は現行どおり)
- 上記で「Issue #197」を含む行は7か所(更新日行・9行の置き換え後の箇条・冒頭プリセット追加の箇条・§4.2 箇条・§4.2 ホロじゃん表の出典注記・§4.2.1 冒頭の出典文・§4.2.1 下の三風刻複合の箇条)。ホロじゃん表の出典注記は「(Issue #197。出典はオーナー提供の情報で、公式資料との照合は未実施)」とする

## 7. #198 との衝突の見込み

| ファイル | 衝突箇所 | 解消方針 |
| --- | --- | --- |
| `src/core/rule.ts` | #198: `Rule`・`DEFAULT_RULE`・`compareRules`・`validateRule`・`RULE_KEYS` に `tenhoDoubleYakuman` を追加。本Issue: `LocalYakuName`・`LOCAL_YAKU_SET_MEMBERS`・`usesLocalYaku` 追加と `usesIchibangaiYaku` 削除(87〜88行付近) | 両方残す。隣接行の機械的解消 |
| `src/core/rule-items.ts` | #198: `SelectRuleKey` に `'tenhoDoubleYakuman'`、項目追加。本Issue: `SelectRuleKey` に `'localYakuSet'`、`localYakuSet` を select 化、`SwitchRuleKey` のコメント | `SelectRuleKey` の同じ行で衝突。両方を含む和集合にする |
| `src/core/rule-preset.ts` | #198 は触らない見込み | 後に完了するほうが `HOLOJAN_RULE` に `tenhoDoubleYakuman: 'by-winning-tile'` を加え、`rule-preset.test.ts` に一致テストを追加する。**#198 が先にマージされた場合は本Issueの製造で行う**(AC-11) |
| `src/core/rule-storage.ts` | #198: 版を3へ | 本Issueは版を上げないため衝突なし |
| `src/ui/settings/settings-logic.ts` | #198: `isRuleItemDisabled` 追加。本Issue: `switchSelected`・`switchRuleValue` 削除 | 両方反映 |
| `src/ui/settings/RuleItemRow.tsx` | #198: disabled 描画の追加(見込み)。本Issue: switch 分岐の戻し・select 分岐のダイアログ判定 | 手動で統合。後発が両方の分岐を残す |
| `src/ui/settings/rule-help.ts` | #198: `tenhoDoubleYakuman` 追加。本Issue: `localYakuSet` 削除・`LOCAL_YAKU_SET_DESCRIPTIONS` 追加 | 両方残す |
| `src/ui/settings/rule-groups.ts` | #198 のみ変更 | 衝突なし |
| `docs/mahjong-rules.md` | 更新日行・冒頭プリセット箇条・§4.2 箇条 | 両方の追記を残す |

ホロじゃんの天和項目の値(`'by-winning-tile'`)は #198 確定事項由来であり、本Issueは値を決めない。

## 8. テスト

三風刻・ホロじゃんセットのテストには、出典コメント(Issue #197 のオーナー判断、三風刻と役牌の複合は Wikipedia「麻雀のローカル役」oldid=111594506)を残す。

| ファイル | 追加・更新 |
| --- | --- |
| `src/core/local-yaku.test.ts` または `hora` のテスト | `I197-sanpuko-*`: (a) 東東東南南南西西西123p9s ロン9s・holojan → 役に `sanpuko`(2飜) と場風・自風(席次第)が並ぶ (b) 同手・ichibangai と none → `sanpuko` なし (c) 東東東南南南北北北123p9s ロン9s・北の扱い nukidora・holojan → `sanpuko` あり (d) 東東東南南南123p456p9s ロン9s・抜き北3枚・holojan → `sanpuko` なし (e) 副露(東ポン)を含む3風刻 → 2飜で付く (f) 東東東南南南西西西北北+面子(小四喜形)・holojan → 役満のみで `sanpuko` なし (g) (c) と同じ手で北の扱い `'yakuhai'` → `sanpuko` と北の役牌がともに付く(併加) (h) 東東東南南南西西西北北北+雀頭(大四喜形)・holojan → 役満のみで `sanpuko` なし |
| 同上 | `I197-holojan-set`: holojan で 三連刻・一色三順・一色四順・四連刻・大車輪・大竹林 が付き、燕返し・槓振り・五門斉・紅孔雀・大七星・石の上にも三年 が付かない(各1例。既存 ichibangai テストの手を流用) |
| `src/core/result.test.ts` | holojan で十三不搭(天和入力)が成立、国士形は国士優先。子のロンの人和が成立 |
| `src/core/rule.test.ts` | `usesLocalYaku`: none は全 false、ichibangai は `sanpuko` だけ false、holojan は 9役だけ true。既存の `I196-R01`(246行、`usesIchibangaiYaku` を検証)を `usesLocalYaku` に書き換え、`B1-R08`(206行、RULE_ITEMS の defaultValue 一致)を `localYakuSet` の select 化に合わせて更新 |
| `src/core/rule-preset.test.ts` | `B3-P01`(22行、RULE_PRESETS の構成)を2件構成に更新し、25行の期待名を `'雀魂・一番街ルール'`、2件目を `'ホロじゃんルール'` にする。`findRulePreset(HOLOJAN_RULE) === 'holojan'`、1項目変えると `'custom'` を追加 |
| `src/ui/settings/rule-help.test.ts` | 15行のキー一覧と50行の `RULE_HELP_TEXTS.localYakuSet` の期待を削除。`LOCAL_YAKU_SET_DESCRIPTIONS` の3値を検証 |
| `src/ui/state/situation-rules.test.ts` | holojan の `tenhoLabel` が「地和/人和」に更新。燕返し・槓振りは非表示のまま |
| `src/ui/settings/settings-logic.test.ts` | `I196-logic-switchSelected` 等の削除 |
| `src/ui/settings/RuleSection.test.tsx` | `onResetToRanked` の9か所(`grep -c` 実測)を `onApplyPreset` に置換。`D6-RuleSection-basic-and-preset`(40〜60行付近)・`D6-RuleSection-custom-preset`(71〜92行付近。戻すボタンの disabled 検証)を書き換え: 左の状態表示が既定で「雀魂・一番街ルール」、ルール変更で「カスタム」、`HOLOJAN_RULE` で「ホロじゃんルール」。右に `aria-haspopup="menu"` で文字「プリセット」のボタンがある。「段位戦ルールに戻す」の文字が無い。`D6-RuleSection-open-accordion`: help 9項目を `localYakuSet` の help 削除で8項目に更新し、168〜172行の「ローカル役がスイッチで、3値ボタン群が出ない」検証を「ローカル役が `aria-haspopup="dialog"` のダイアログ行で現在値『なし』」に置換。`I196-RuleSection-localYakuSet-switch`(192行)はスイッチが無くなるため削除し、`I197-RuleSection-localYakuSet-dialog`(ダイアログの3ラジオのうち「ホロじゃん」選択で `localYakuSet: 'holojan'` になる)に置換。`D6-RuleSection-choice-buttons` 270行の `<md-radio ` 件数 3 → 6(ツモ損3+ローカル役3) |
| `src/ui/settings/PresetRow.test.tsx`(新規) | `I197-preset-menu`: ボタン押下で `md-menu` が open になり項目が「雀魂・一番街ルール」「ホロじゃんルール」の2つだけ(「カスタム」なし)。「ホロじゃんルール」選択で `onApplyPreset` が `HOLOJAN_RULE` と等しいルールで1回呼ばれる。現在と同じ「雀魂・一番街ルール」を選んでも `onApplyPreset` が呼ばれる |
| `src/core/local-yaku.test.ts` | `I196-H01`(1921行「holojan のときは一番街セットのローカル役が付かない」、1922行のコメント「holojan の中身は #197 まで未実装」)を、#197 実装後の意味に合わせてテスト名とコメントを更新する(例: 「holojan のときは一番街セット固有の役が付かない」、出典 §4.2 のホロじゃんセット)。期待値はホロじゃんに無い役に限る |
| `src/ui/screen/HelpScreen.test.tsx` | `G4-T5`(49行)の73行の期待文言を 5.1 の HelpScreen 追記後の本文に更新 |

## 9. 受け入れ条件

すべてワークツリーのルートで実行する。【設計案】の項目(HelpScreen 文言・メニューボタン部品)は、**設計承認で確定した場合**にその内容で判定する。承認時に変更された場合は統括の指示する内容で判定する。

- [ ] AC-1 `npm run lint && npm run typecheck && npm run format:check` が終了コード0
- [ ] AC-2 `npm test` 全件成功
- [ ] AC-3 `npx vitest run -t "I197-sanpuko"` で 8章 (a)〜(h) の8件が存在し成功
- [ ] AC-4 `npx vitest run -t "I197-holojan-set"` が成功
- [ ] AC-5 `grep -rn "usesIchibangaiYaku" src` が0件、`grep -rn "switchSelected\|switchRuleValue\|TsumoLossRow\|onResetToRanked" src` が0件
- [ ] AC-6 `grep -n "'sanpuko'" src/core/yaku.ts` が1件、`grep -n "sanpuko: '三風刻'" src/ui/result/hora/labels.ts` が1件
- [ ] AC-7 `grep -n "holojan" src/core/rule-preset.ts` で `RULE_PRESETS` への追加と `HOLOJAN_RULE` がヒットし、`HOLOJAN_RULE` が `DEFAULT_RULE` との差分 `roundedMangan: true`・`localYakuSet: 'holojan'`(#198 先行時は `tenhoDoubleYakuman` も)だけであることを目視
- [ ] AC-8 `docs/mahjong-rules.md`: `grep -c "Issue #197" docs/mahjong-rules.md` が7以上(6章末の7か所)、`grep -n "雀魂・一番街ルール" docs/mahjong-rules.md` が1件以上、`grep -n "プリセットは「段位戦ルール」の1つ" docs/mahjong-rules.md` が0件、`grep -n "公式資料との照合は未実施" docs/mahjong-rules.md` が1件以上、三風刻と役牌の複合が【確定】で、出典(oldid=111594506)を含むこと
- [ ] AC-9 実画面(本番ビルド): `npm run build` の後 `npx vite preview --port 4197 --strictPort` を起動し、`http://localhost:4197/` を幅375pxで開く。最初に DevTools コンソールで `localStorage.clear()` を実行して再読込し、設定画面へ。(1) ルール見出しの下のプリセット行に、左「雀魂・一番街ルール」、右「プリセット ▾」のボタンがあり、「段位戦ルールに戻す」ボタンが無い。コンソールで `document.querySelector('.settings-preset-row__menu-btn').getBoundingClientRect().height >= 48` が `true` (2) 「プリセット」を押すとメニューがボタンの近くに開き、項目は「雀魂・一番街ルール」「ホロじゃんルール」の2つだけ。コンソールで `(r => r.left >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight)(document.querySelector('.settings-preset-row md-menu').getBoundingClientRect())` が `true`(md-menu が `.settings-preset-row` の外に置かれる実装なら、そのセレクタで同じ式を評価する) (3) 「ホロじゃんルール」を選ぶとメニューが閉じ、左が「ホロじゃんルール」になる。「詳細設定」のアコーディオンを開くと切り上げ満貫オン・ローカル役「ホロじゃん」 (4) 詳細設定のローカル役を「なし」に変えると左が「カスタム」 (5) 「プリセット」から「雀魂・一番街ルール」を選ぶと左が「雀魂・一番街ルール」、切り上げ満貫オフ・ローカル役「なし」に戻る (6) ローカル役の行をタップするとダイアログにラジオ3つと説明 (7) コンソールで `document.documentElement.scrollWidth <= window.innerWidth` が `true` (8) 「プリセット」から再び「ホロじゃんルール」を選び、メイン画面(手入力)へ戻って 東東東南南南西西西123p9s+9s を入力すると、和了結果の役一覧に「三風刻」と「2飜」が別の span で同じ行に並んで表示される (9) HelpScreen(メニュー「ヘルプ」)のローカル役の節に 5.1 の追記文言(ホロじゃんを選ぶと…)がある(【設計案】が承認で確定した場合) (10) ダークテーマで、プリセット行の文字とボタン・開いたメニューの項目・ローカル役ダイアログのラジオと説明がそれぞれ読める。(2)(3)(10) のいずれかが満たせず `Menu` の既存 props で直せない場合は、5.2.1 末尾のとおり設計差戻し。確認後は自分で起動した preview のプロセスだけを終了する(他のプロセスは止めない)
- [ ] AC-10 バンドル(09号): `npm run build` の後、`dist/index.html` の `<script type="module" src>`・`<link rel="modulepreload" href>` が指す JS を `gzip -9 -c <file> | wc -c` で測って合計し(初回 JS)、基準値 131,410 B・目標値 132,010 B(5.3)との差分を製造報告(製造担当)と検収報告・PR(検収担当)に記録する。追記として、設定画面チャンク(`grep -l "settings-preset-row" dist/assets/*.js` で特定)の gzip -9 値も記録し、基準値 14,125 B との差分を書く。目標値の超過のみでは不合格にしない
- [ ] AC-11(#198 が先にマージされた場合のみ)`grep -n "tenhoDoubleYakuman: 'by-winning-tile'" src/core/rule-preset.ts` が1件、かつ `npx vitest run src/core/rule-preset.test.ts` が成功し、その中にホロじゃんの一致テストがある
- [ ] AC-12 `git diff main --name-only --diff-filter=ACMR | grep -v "docs/design/issue-197-holojan-set.md" | xargs grep -nE "/Users/|/home/"` の出力が0件(0件のとき grep の終了コードは1で、これを合格とする)。本書は検査コマンド自身の文字列を含むため除外し、目視で実パスが無いことを確認する

## 10. 外部事実の確認記録

- `grep '"version"' node_modules/@material/web/package.json` → `2.5.0`
- `grep -n "disabled\|displayText" node_modules/@material/web/select/internal/selectoption/select-option.d.ts` → `disabled: boolean`(59行)・`displayText`(29行)あり
- `grep -n "displayText\|menuPositioning\|clampMenuWidth" node_modules/@material/web/select/internal/select.d.ts` → `menuPositioning`・`clampMenuWidth`・`displayText` あり(本設計は (b) メニューボタンを採るため select は使わない。5.2.1)
- 没案ドロップダウンの探索: `git log --all --oneline -S "md-outlined-select"` → セッションのチェックポイントに加え、通常コミット `b797ed4`(#40 ラッパー追加)・`3017ef9`(#40 設計書)・`86a2ef0`・`c401c5f`・`5c9c3a5`(#50)・`d2c8f97`(本書)がヒット。`git log --oneline -- src/ui/md/Select.tsx` → `b797ed4`。`grep -rln "md-outlined-select\|md-menu" src` → `src/ui/md/Select.tsx`・`Menu.tsx` ほか。`docs/design/issue-50-settings-screen.md` 17・72行に「Select は監修で廃止」の記録。ブランチ名に該当なし(`git branch -a`)
- 三風刻の出典: `curl` で MediaWiki API(`action=query&prop=revisions&rvprop=ids|timestamp&titles=麻雀のローカル役`)→ revid `111594506`・timestamp `2026-11-01T00:28:47Z`。`action=raw` の三風刻の節の要点: 風牌4種のうち3種を刻子(槓子)にした副露可の2飜役であること、含まれている役牌とも複合すること、ダブ東+三風刻で満貫になる例
- #198: `git show claude/issue-198-tenhou-double-865472:docs/design/issue-198-tenhou-double.md` で 2章・7章を確認
- 部品選定: `sed -n 565,600p node_modules/@material/web/select/internal/select.js` → 項目選択時に `hasChanged` が真のときだけ `dispatchInteractionEvents()`(同値選択では change が出ない)。`grep -n "anchor\|open\|positioning\|md-menu" src/ui/md/Menu.tsx` → `anchor`・`open`・`positioning="popover"`。`grep -n "Menu" src/ui/screen/AppHeader.tsx src/ui/md/MdGallery.tsx` → AppHeader 89行で使用、MdGallery 174〜183行に見本
- 初回 JS の基準値: main 6736da5 と同一コード(HEAD 1c739e7 は docs のみの差分)で `npm run build`(終了コード0)→ `dist/index.html` が読む JS は `assets/index-o73ZD8bX.js` の1本(modulepreload なし)、`gzip -9 -c | wc -c` = **131,410 B**。設定画面チャンク `dist/assets/SettingsScreen-BBDJm7UF.js`(`grep -l "settings-preset-row"` で特定)= **14,125 B**。計測後に `dist/` を削除(git 管理外)
- 375px でのメニュー表示は未実測(AC-9 で製造・検収時に確認)

## 11. 実挙動未確認の箇所

- 設定画面内での `md-menu`(popover)の表示位置・375px での収まり・ダークテーマでの配色。AC-9 で確認し、不可なら 5.2.1 末尾の条件で設計差戻し
- 小四喜形・大四喜形で三風刻が落ちること(既存の役満優先処理に依存。AC-3 (f)(h) で確認)

## 12. 後続Issueへの引き継ぎ

- #198: 7章。`HOLOJAN_RULE` に `tenhoDoubleYakuman: 'by-winning-tile'` を後発が設定
- ローカル役のセットを増やすときは `LocalYakuSet`・`LOCAL_YAKU_SET_MEMBERS`・`LOCAL_YAKU_SET_DESCRIPTIONS`・`RULE_ITEMS.localYakuSet.options` の4か所を足す

## 13. 要ヒアリング事項・設計承認時の確認事項(統括担当経由)

- U1〜U3: 回答済み(U1 併加・U2 ドロップダウン・U3 採用役の列挙)
- プリセット行: 回答済み(オーナー判断 2026-12-03・首席経由。左に状態表示、右に「プリセット」のドロップダウン(2項目)、「カスタム」項目なし、戻すボタンなし。旧 U4 を置き換え)。部品は (b) メニューボタンを設計で選定(5.2.1)
- 設計承認時にオーナーへ確認する【設計案】(モックは統括が作成):
  - HelpScreen の追記文言(5.1)
  - ドロップダウンを (b) メニューボタン(`md-menu`)で作ること(5.2.1【設計案】。見た目は MD3 のメニューボタン。select の枠付きフィールドではない)
- 表示名(回答済み。オーナー判断 2026-12-03): プリセットの表示名は「雀魂・一番街ルール」「ホロじゃんルール」(4.3)
