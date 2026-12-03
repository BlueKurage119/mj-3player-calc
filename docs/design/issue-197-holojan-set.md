# Issue #197 ホロじゃんセットと三風刻の追加 設計書

- 対象Issue: #197
- 設計担当: mj3calc-designer(Claude Opus 5.5)
- 基準コミット: main 6736da5(#196 マージ済み)
- 並行: #198(天和時のダブル役満の判定。別worktree。設計書はブランチ `claude/issue-198-tenhou-double-865472` の `docs/design/issue-198-tenhou-double.md`)
- 状態: 第2版(U1〜U4 回答反映済み・独立レビュー指摘13件を反映・設計承認待ち)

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
7. 【確定】プリセット UI はドロップダウン(オーナー判断 2026-12-03、U2 A案)。「カスタム」の置き方・「戻す」ボタン削除は【設計案】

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

- `RULE_PRESETS` に2件目 `{ id: 'holojan', name: 'ホロじゃん', rule: HOLOJAN_RULE }` を追加。`findRulePreset` は変更不要(配列を順に比較)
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
  中身は現行 `TsumoLossRow` と同じ(`TSUMO_LOSS_DESCRIPTIONS[...]` を `descriptions[key]` に置換)。`RuleItemRow` の select 分岐で、`tsumoLoss` は `TSUMO_LOSS_DESCRIPTIONS`、`localYakuSet` は `LOCAL_YAKU_SET_DESCRIPTIONS` を渡す(対象キーは `DIALOG_CHOICE_KEYS = ['tsumoLoss','localYakuSet'] as const` 等で判定。命名は任意)
- `rule-help.ts`
  - `RULE_HELP_TEXTS.localYakuSet` を削除(ツモ損と同じく、ダイアログ内の説明で足りる。#50 §4.4 の方針)。13行の JSDoc「連風牌の雀頭・ツモ損には付けない」を「連風牌の雀頭・ツモ損・ローカル役には付けない」に更新する
  - 追加(U3 確定: 一番街・ホロじゃんは採用役を列挙するだけの文言にする。なしは設計書のまま):
    - `none`: `'ローカル役を採用しない'`
    - `ichibangai`: `'燕返し・槓振り・推不倒・十二落抬・五門斉・三連刻・一色三順・人和・四連刻・一色四順・紅孔雀・紅一点・黒一色・大車輪・大竹林・石の上にも三年・十三不搭・金門橋・東北新幹線・純正緑一色・大七星を採用する'`
    - `holojan`: `'三連刻・三風刻・一色三順・一色四順・四連刻・人和・大車輪・大竹林・十三不搭を採用する'`
- `HelpScreen.tsx` 323行【設計案】: 「…一番街を選ぶと、一番街ルールのローカル役をまとめて採用します。」の後に「ホロじゃんを選ぶと、ホロじゃんで採用されているローカル役(三風刻を含む)を採用します。」を加える
- `rule-groups.ts`: 変更なし(`local` は `['openRiichi','localYakuSet']` のまま)

### 5.2 プリセット行(ドロップダウン【確定】。U2 A案)

**部品の調査結果**: 没案のドロップダウン実装は、#50 で設定画面用に作られ監修で廃止された `src/ui/md/Select.tsx`(`md-outlined-select`・`md-select-option` のラッパー。`b797ed4` で追加、現在は `MdGallery` だけが使用)である。ほかのドロップダウン実装は見つからなかった(10章)。これを再利用し、新規の md ラッパーは作らない。`src/ui/md/Menu.tsx`(ヘッダーメニュー用)は値表示を持たないため使わない。

`PresetRow.tsx` の新しい構成:

- 【確定】(オーナー判断 2026-12-03、U4)PresetRow は画面に「ルール」を表示せず、aria-label にだけ「ルール」を入れる。見出しは `RuleSection.tsx` 70行の既存 `<h2 className="settings-section__title">ルール</h2>` が担う(可視の重複を避ける)
- `Select`(`label` は空、`ariaLabel="ルール"`、`value` は `findRulePreset(rule)`)を行に置く。選択肢:
  - `SelectOption value="ranked"`「段位戦ルール」
  - `SelectOption value="holojan"`「ホロじゃん」
  - 【設計案】`SelectOption value="custom" disabled`「カスタム」を常に置く(現在値がカスタムのときの表示用。選べない)
- 選択時: `ranked` → `onApplyPreset(createDefaultRule())`、`holojan` → `onApplyPreset({ ...HOLOJAN_RULE })`。確認ダイアログなし。props の `onResetToRanked` を `onApplyPreset: (rule: Rule) => void` に改名(呼び出し側 `RuleSection.tsx`・`RuleSectionViewProps` も追従)
- 【設計案】「段位戦ルールに戻す」ボタンは削除する(ドロップダウンで段位戦ルールを選べば同じ操作になる)
- ルート要素のクラス `settings-preset-row` は維持する(AC-10 のチャンク特定に使う)
- ラッパーの変更(`src/ui/md` の変更はこの3点だけ):
  - `Select.tsx`: `ariaLabel?: string` を追加し、`md-outlined-select` の `aria-label` 属性に渡す
  - `SelectOption`: `disabled?: boolean` を追加し、`md-select-option` に渡す
  - `jsx.d.ts` 125行の `'md-select-option'` に `disabled?: boolean | undefined;` を追加(`md-outlined-select` に `aria-label` が型で通らなければ同様に追加)
- 「カスタム」(disabled)がフィールドに表示されない場合: `displayText` の上書きは使わない(`select.js` の `updateValueAndDisplayText` が値の更新ごとに上書きし、`Select.tsx` の `useLayoutEffect` も毎描画 `value` を設定するため成立しない)。代わりに、**現在値がカスタムのときだけ「カスタム」の option を disabled にせず `selected` で描画する**(一時 option。プリセット一致時は描画しない)。選ばれても `onValueChange('custom')` は無視する。この方法でも表示できなければ、実装を止めて設計差戻しとする(統括へ報告)

#### 5.2.1 確定後の仕様と承認時の確認事項

| 論点 | 仕様 |
| --- | --- |
| 「カスタム」を選んでも何も起きない | 【設計案】disabled の option として置く(上記の代替手順あり)。設計承認時にオーナーへ確認(13章) |
| 375px 幅での収まり | メニューはアンカー(select 本体)の幅に揃う。最長「段位戦ルール」6文字。**実挙動未確認**(11章)。AC-9 で確認 |
| ローカル役・ツモ損のダイアログ形式との不統一 | U2 で A案(ドロップダウン)に確定済み。混在は受け入れる |
| 「段位戦ルールに戻す」ボタン | 【設計案】削除。設計承認時にオーナーへ確認 |
| バンドル | 設定画面チャンクに `md-outlined-select` 一式が加わる(#50 の esbuild 概算で select+switch 約13,500 B、select 単体は未測定)。AC-10 で記録 |

#### 5.2.2 画面構成(375px、設定画面のルール節)

モックは統括担当が設計承認時に作成する。製造担当はモックを作らない。

```
┌─────────────────────────────────────┐ 375px(左右 16px 余白)
│ テーマ(現行どおり)                    │
├─────────────────────────────────────┤
│ ルール                ← 既存の h2       │
│ ┌──────────────────────┐            │ ← PresetRow(可視ラベルなし、
│ │ 段位戦ルール        ▾ │            │   aria-label「ルール」)
│ └──────────────────────┘            │
│  (開くと) 段位戦ルール ✓ / ホロじゃん / カスタム(灰色・選べない) │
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

## 6. `docs/mahjong-rules.md` の改訂

- 更新日行の末尾に `、2026-12-0X(Issue #197 でホロじゃんセット・三風刻・プリセット「ホロじゃん」を追加)`(日付は製造日)
- 冒頭の箇条「プリセットは「段位戦ルール」の1つとする…」の後に追加:
  `- 【確定】プリセット「ホロじゃん」を追加する。段位戦ルールとの差分は、切り上げ満貫あり・ローカル役ホロじゃんセット。ダブル役満あり・役満の複合ありの固定値とする。ノーテン罰符は扱わない(Issue #197。出典はオーナー提供の情報で、ホロじゃん公式資料との照合は未実施。オーナー判断 2026-12-02)`
- §4.2 の箇条「ローカル役は「なし／一番街セット／ホロじゃんセット」から選ぶ。…ホロじゃんセットの中身と設定画面での選択は Issue #197 で追加する。…」を、「…ホロじゃんセットは下表のとおり。設定画面ではダイアログで選ぶ。所定値は**なし**…(Issue #196・#197)」に改める
- §4.2 にホロじゃんセットの表を追加(【確定】、出典の注記つき): 2飜 三連刻・三風刻/3飜 一色三順△/役満 一色四順・四連刻・人和・大車輪▲・大竹林▲・十三不搭▲
- §4.2.1 の表に行を追加: `| 三風刻 | 風牌3種の刻子(槓子を含む)。場風・自風を問わない。抜き北は数えない(手牌・副露の北の刻子は数える)。小四喜・大四喜とは複合しない(役満のみ) |`。§4.2.1 冒頭の出典文に「三風刻は同記事に拠らず、Issue #197 のオーナー判断による」を加える
- §4.2.1 の下に `- 【確定】三風刻は場風・自風などの役牌と複合する(Issue #197。オーナー判断 2026-12-03。出典: Wikipedia「麻雀のローカル役」三風刻の節、oldid=111594506、2026-11-01 版)` を置く
- §4.2.2 は変更なし(十三不搭と天和・地和の関係は現行どおり)
- 上記で「Issue #197」を含む行は6か所(更新日行・冒頭プリセット箇条・§4.2 箇条・§4.2 ホロじゃん表の出典注記・§4.2.1 冒頭の出典文・§4.2.1 下の三風刻複合の箇条)。ホロじゃん表の出典注記は「(Issue #197。出典はオーナー提供の情報で、公式資料との照合は未実施)」とする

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
| `src/core/rule-preset.test.ts` | `B3-P01`(22行、RULE_PRESETS の構成)を2件構成に更新。`findRulePreset(HOLOJAN_RULE) === 'holojan'`、1項目変えると `'custom'` を追加 |
| `src/ui/settings/rule-help.test.ts` | 15行のキー一覧と50行の `RULE_HELP_TEXTS.localYakuSet` の期待を削除。`LOCAL_YAKU_SET_DESCRIPTIONS` の3値を検証 |
| `src/ui/state/situation-rules.test.ts` | holojan の `tenhoLabel` が「地和/人和」に更新。燕返し・槓振りは非表示のまま |
| `src/ui/settings/settings-logic.test.ts` | `I196-logic-switchSelected` 等の削除 |
| `src/ui/settings/RuleSection.test.tsx` | `onResetToRanked` の9か所(`grep -c` 実測)を `onApplyPreset` に置換。`D6-RuleSection-basic-and-preset`・`D6-RuleSection-custom-preset`(戻すボタンの disabled 検証)を、ドロップダウンの値・戻すボタン無しの検証に書き換え。`D6-RuleSection-open-accordion`(help 9項目)は `localYakuSet` の help 削除で8項目に更新。ローカル役行が `aria-haspopup="dialog"` で現在値「なし」、プリセット行に `md-outlined-select`(`aria-label="ルール"`)と option 3つ(custom は disabled) |

## 9. 受け入れ条件

すべてワークツリーのルートで実行する。【設計案】の項目(「カスタム」の disabled option・戻すボタン削除・HelpScreen 文言)は、**設計承認で確定した場合**にその内容で判定する。承認時に変更された場合は統括の指示する内容で判定する。

- [ ] AC-1 `npm run lint && npm run typecheck && npm run format:check` が終了コード0
- [ ] AC-2 `npm test` 全件成功
- [ ] AC-3 `npx vitest run -t "I197-sanpuko"` で 8章 (a)〜(h) の8件が存在し成功
- [ ] AC-4 `npx vitest run -t "I197-holojan-set"` が成功
- [ ] AC-5 `grep -rn "usesIchibangaiYaku" src` が0件、`grep -rn "switchSelected\|switchRuleValue\|TsumoLossRow\|onResetToRanked" src` が0件
- [ ] AC-6 `grep -n "'sanpuko'" src/core/yaku.ts` が1件、`grep -n "sanpuko: '三風刻'" src/ui/result/hora/labels.ts` が1件
- [ ] AC-7 `grep -n "holojan" src/core/rule-preset.ts` で `RULE_PRESETS` への追加と `HOLOJAN_RULE` がヒットし、`HOLOJAN_RULE` が `DEFAULT_RULE` との差分 `roundedMangan: true`・`localYakuSet: 'holojan'`(#198 先行時は `tenhoDoubleYakuman` も)だけであることを目視
- [ ] AC-8 `docs/mahjong-rules.md`: `grep -c "Issue #197" docs/mahjong-rules.md` が6以上(6章末の6か所)、`grep -n "公式資料との照合は未実施" docs/mahjong-rules.md` が1件以上、三風刻と役牌の複合が【確定】で、出典(oldid=111594506)を含むこと
- [ ] AC-9 実画面(本番ビルド): `npm run build` の後 `npx vite preview --port 4197 --strictPort` を起動し、`http://localhost:4197/` を幅375pxで開いて設定画面へ。(1) ルール見出しの下のプリセット行がドロップダウンで「段位戦ルール」表示、可視の「ルール」ラベルが見出し以外に無い (2) 開くと「段位戦ルール/ホロじゃん/カスタム(選べない)」が画面内に収まる (3) 「ホロじゃん」を選び、「詳細設定」のアコーディオンを開くと、切り上げ満貫オン・ローカル役「ホロじゃん」で、プリセット表示が「ホロじゃん」 (4) 詳細設定のローカル役を「なし」に変えると表示「カスタム」 (5) ローカル役の行をタップするとダイアログにラジオ3つと説明 (6) コンソールで `document.documentElement.scrollWidth <= window.innerWidth` が `true` (7) ホロじゃんで手入力 東東東南南南西西西123p9s+9s を計算すると「三風刻 2飜」が表示される (8) ダークテーマで、ドロップダウンを開いた選択肢一覧・「カスタム」表示・ローカル役ダイアログのラジオと説明がそれぞれ読める。確認後は自分で起動した preview のプロセスだけを終了する(他のプロセスは止めない)
- [ ] AC-10 バンドル: 製造担当が main 基準と変更後で `npm run build` し、設定画面チャンクの `gzip -9 -c <チャンク> | wc -c` の値を製造報告に記録する。検収担当は変更後のビルドで、設定画面チャンクを `grep -l "settings-preset-row" dist/assets/*.js` で特定して測り、製造報告の main 基準値との増分を記録する。サイズ超過のみでは不合格にしない(09号の予算は目標値扱い)
- [ ] AC-11(#198 が先にマージされた場合のみ)`HOLOJAN_RULE.tenhoDoubleYakuman === 'by-winning-tile'` で、`rule-preset.test.ts` に一致テストがあり成功
- [ ] AC-12 `git diff main --name-only --diff-filter=ACMR | grep -v "docs/design/issue-197-holojan-set.md" | xargs grep -nE "/Users/|/home/"` の出力が0件(0件のとき grep の終了コードは1で、これを合格とする)。本書は検査コマンド自身の文字列を含むため除外し、目視で実パスが無いことを確認する

## 10. 外部事実の確認記録

- `grep '"version"' node_modules/@material/web/package.json` → `2.5.0`
- `grep -n "disabled\|displayText" node_modules/@material/web/select/internal/selectoption/select-option.d.ts` → `disabled: boolean`(59行)・`displayText`(29行)あり
- `grep -n "displayText\|menuPositioning\|clampMenuWidth" node_modules/@material/web/select/internal/select.d.ts` → `menuPositioning`・`clampMenuWidth`・`displayText` あり(ただし `displayText` は値の更新で上書きされるため本設計では使わない。5.2)
- 没案ドロップダウンの探索: `git log --all --oneline -S "md-outlined-select"` → セッションのチェックポイントに加え、通常コミット `b797ed4`(#40 ラッパー追加)・`3017ef9`(#40 設計書)・`86a2ef0`・`c401c5f`・`5c9c3a5`(#50)・`d2c8f97`(本書)がヒット。`git log --oneline -- src/ui/md/Select.tsx` → `b797ed4`。`grep -rln "md-outlined-select\|md-menu" src` → `src/ui/md/Select.tsx`・`Menu.tsx` ほか。`docs/design/issue-50-settings-screen.md` 17・72行に「Select は監修で廃止」の記録。ブランチ名に該当なし(`git branch -a`)
- 三風刻の出典: `curl` で MediaWiki API(`action=query&prop=revisions&rvprop=ids|timestamp&titles=麻雀のローカル役`)→ revid `111594506`・timestamp `2026-11-01T00:28:47Z`。`action=raw` の三風刻の節の要点: 風牌4種のうち3種を刻子(槓子)にした副露可の2飜役であること、含まれている役牌とも複合すること、ダブ東+三風刻で満貫になる例
- #198: `git show claude/issue-198-tenhou-double-865472:docs/design/issue-198-tenhou-double.md` で 2章・7章を確認
- 375px でのメニュー表示・バンドル増分は未実測(AC-9・AC-10 で製造・検収時に確認)

## 11. 実挙動未確認の箇所

- `md-outlined-select` を設定画面に置いたときの 375px での幅・メニュー位置、選択中の disabled option がフィールドに表示されるか。表示されない場合は 5.2 の代替手順(一時 option)に従い、それでも不可なら設計差戻し
- 小四喜形・大四喜形で三風刻が落ちること(既存の役満優先処理に依存。AC-3 (f)(h) で確認)

## 12. 後続Issueへの引き継ぎ

- #198: 7章。`HOLOJAN_RULE` に `tenhoDoubleYakuman: 'by-winning-tile'` を後発が設定
- ローカル役のセットを増やすときは `LocalYakuSet`・`LOCAL_YAKU_SET_MEMBERS`・`LOCAL_YAKU_SET_DESCRIPTIONS`・`RULE_ITEMS.localYakuSet.options` の4か所を足す

## 13. 要ヒアリング事項・設計承認時の確認事項(統括担当経由)

- U1〜U4: 回答済み(U1 併加・U2 ドロップダウン・U3 採用役の列挙・U4 画面に「ルール」を表示せず aria-label にだけ入れる)
- 設計承認時にオーナーへ確認する【設計案】(モックは統括が作成):
  - 「カスタム」を disabled の option として常に置く(5.2)
  - 「段位戦ルールに戻す」ボタンを削除する(5.2)
  - HelpScreen の追記文言(5.1)
