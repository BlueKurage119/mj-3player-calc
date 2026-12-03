# Issue #198 天和時のダブル役満の判定と和了牌の入力 設計書

- 状態: 設計(承認待ち。独立レビュー指摘を反映した改訂版)
- 設計担当モデル: Claude Opus 5.5
- 依存: #196(マージ済み。`Rule.doubleYakuman`・`RULE_STORAGE_VERSION = 2`)
- 並行: #197(ホロじゃんセットと三風刻。別worktree)

## 1. 参照資料と設計判断の根拠

### 1.1 ヒアリング確定事項(ユーザー承認済み)

1. 項目名「天和時のダブル役満」。値は「常に固定」(最大解釈)/「和了牌」(和了牌で判別)の2値(当初の呼称「常にダブル」/「和了牌で判別」を U3 で変更)。段位戦の既定=常に固定(現行どおり)。ホロじゃんプリセットは「和了牌」(プリセット追加は #197。後に完了するほうで反映)
2. 和了牌=手牌の最後の1枚(14枚目)。追加の入力UIは作らない
3. 「和了牌で判別」の対象役は国士無双・九蓮宝燈・四暗刻の3役のみ
4. ダブル役満なし(`doubleYakuman=false`)のとき: 項目を無効表示し値は保持、プリセット判定には値をそのまま含める
5. 天和と役満の複合の点数は要確認点を【未確定】として分ける
6. 範囲: 項目追加・判定ロジック・設定項目のヘルプ(ツールチップ)・`docs/mahjong-rules.md` §3.3/§4.2 改訂・テスト。範囲外: スマート入力(#58)、ヘルプ画面(`src/ui/screen/HelpScreen.tsx`。天和に関する説明が無く変更不要)
7. U1(オーナー判断 2026-12-03): `doubleYakuman=false` のとき、本項目の値を計算に**効かせない**(「常にダブル」と同じ最大解釈=現行動作)
8. U2(オーナー判断 2026-12-03): 4章の点数表は、ホロじゃん公式との照合を【未確定】のまま実装する

### 1.2 実物調査(コード)

| 調査対象 | 結果 | 設計への反映 |
| --- | --- | --- |
| `src/core/result.ts` 290〜322行 | 手牌が 3n+2 枚のとき、末尾 `last` を外して 13 枚で計算し、`hora.filter(h => compareTiles(h.horaTile, last) === 0)` で和了牌が一致する解釈だけを返す | **14枚目からの和了牌の経路は既に存在する。** `HandOptions` に項目を足さず、`hora.ts` の天和の最大解釈を設定で外すだけで「和了牌で判別」が成立する |
| `src/core/hora.ts` 216〜225行(四暗刻。式は216行) | `if (options.tenho && isDealer(table))` のとき待ちによらず `suanko-tanki` | 条件に述語を加える |
| `src/core/hora.ts` 348〜358行(九蓮。式は349行) | `isPureChuren = (options.tenho && isDealer(table)) \|\| (和了牌を除いた形が1112345678999)` | 同上 |
| `src/core/hora.ts` 1202〜1222行(国士) | `if (options.tenho) {` の中に `if (isDealer(table)) {` がネストし、常に `kokushi-13`(point `rule.doubleYakuman ? 2 : 1`)。`options.tenho && isDealer(table)` という式は**無い**。`wait13`(1191行)は13枚の形で決まる | ネスト構造を保ったまま、親分岐の内部で名前と point を切り替える(3.2) |
| 同 1224〜1265行(地和・人和) | 既に `wait13` で判定しており、最大解釈はしていない | 本設定は**親の天和だけ**に効く |
| `hora.ts` 401・970行の `options.tenho` | 天和役の付与等で、最大解釈ではない | 変更しない |
| `hora.ts` 268〜285行(大四喜)、`local-yaku.ts` 343〜354行(純正緑一色: `allTiles`)・487〜500行(大七星: `counts`) | `horaTile`・`tatsu` を参照しない | 確定事項3の「形で決まり和了牌非依存」をコードで確認。対象外 |
| `src/engine/evaluate.ts` 116行 | `tenho: false` 固定 | エンジンへの影響なし |
| `src/ui/share/share-data.ts` | ルールを保持しない | 共有データへの影響なし |
| `src/ui/state/hand-rules.ts` `sortHand`・`splitWinningTile` | 末尾(14枚目)を動かさず和了牌として分けて表示 | 状態遷移・入力UIの変更なし |
| `src/ui/expressive/ConnectedButtonGroup.tsx` 48〜67行 | 自作 `<button role="radio" disabled={opt.disabled}>` と `<Ripple disabled={opt.disabled} />` | 無効表示はこれで行う |
| `src/core/rule-storage.ts` | v2 のみ受理(v1 は `migrateV1Rule`、56〜64行の `V1_DROPPED_KEYS` で新キー混入を排除)。欠けたキーは `issues` 扱い | 版を上げ、v2 からの無通知移行を入れる(5章) |
| `src/ui/state/rule-persistence.ts` 13行 `needsLoadNotice` | `issues` があると読み込み通知 | 移行で欠損を埋めて通知を出さない |
| `src/ui/settings/settings.css` 82行 | 無効ラベル色 `color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent)`(専用トークンは無い) | 同じ式を使う |

## 2. 命名(固定。#197 が参照する)

| 識別子 | 型 | 既定 | UI名 |
| --- | --- | --- | --- |
| `TenhoDoubleYakuman` | `'always' \| 'by-winning-tile'` | — | — |
| `Rule.tenhoDoubleYakuman` | `TenhoDoubleYakuman` | `'always'` | 天和時のダブル役満 |
| `DEFAULT_TENHO_DOUBLE_YAKUMAN` | `'always'` | — | — |
| `RULE_STORAGE_VERSION` | `3`(#197 が先に版3を使用済みなら `4`。7章) | — | — |
| 選択肢ラベル | `'always'`=常に固定 / `'by-winning-tile'`=和了牌(U3。375px で項目名と同じ行に1行で収めるため) | | |

## 3. 型・API

### 3.1 `src/core/rule.ts`

- 上表の型・定数を追加。`Rule` に `tenhoDoubleYakuman` を追加、`DEFAULT_RULE` に既定値
- `RULE_KEYS`(143行付近)に `'tenhoDoubleYakuman'` を追加
- `compareRules` に `a.tenhoDoubleYakuman === b.tenhoDoubleYakuman` を追加(確定事項4)
- `validateRule` に `'always'`/`'by-winning-tile'` 以外(欠損・`undefined` を含む)を issue とする検査を追加
- 述語を追加:
  ```ts
  /** 親の天和で国士・九蓮・四暗刻を最大解釈するか */
  export const usesTenhoMaxInterpretation = (
    rule: Pick<Rule, 'doubleYakuman' | 'tenhoDoubleYakuman'>
  ): boolean => !rule.doubleYakuman || rule.tenhoDoubleYakuman === 'always';
  ```
  `doubleYakuman=false` のときは値によらず最大解釈(現行動作)とする(確定事項7)

### 3.2 `src/core/hora.ts`

- 四暗刻(216行): `options.tenho && isDealer(table)` に `&& usesTenhoMaxInterpretation(rule)` を追加。偽のときは既存の `tatsu` 判定(単騎→`suanko-tanki`、シャンポン→`suanko`)に落ちる
- 九蓮(349行): 同じく `&& usesTenhoMaxInterpretation(rule)` を追加。偽のときは和了牌を除いた形で純正を判定
- 国士(1202〜1222行): **ネストの条件は変えない**(親の天和で `if (isDealer(table))` を偽にすると子の地和分岐へ落ちるため)。親分岐の内部で `const is13 = wait13 || usesTenhoMaxInterpretation(rule)` とし、`name: is13 ? 'kokushi-13' : 'kokushi'`・`point: is13 && rule.doubleYakuman ? 2 : 1` とする。`tenho` 役 point 1 と `localYakuman` は変えない

13枚入力(天和オン・聴牌形)のときは、和了牌ごとの解釈がそれぞれ和了牌で判別された点数で並ぶ(既存の和了牌列挙のまま。T13)。

### 3.3 `src/core/rule-items.ts`

- `SelectRuleKey` に `'tenhoDoubleYakuman'` を追加
- `RULE_ITEMS` の `doubleYakuman` の直後に追加:
  `{ key: 'tenhoDoubleYakuman', kind: 'select', label: '天和時のダブル役満', options: [{ value: 'always', label: '常に固定' }, { value: 'by-winning-tile', label: '和了牌' }], defaultValue: DEFAULT_RULE.tenhoDoubleYakuman }`

### 3.4 UI

- `src/ui/settings/rule-groups.ts`: `yakuman` グループの keys を `['accumlatedYakuman', 'multipleYakuman', 'doubleYakuman', 'tenhoDoubleYakuman']` に
- `src/ui/settings/settings-logic.ts`: `isRuleItemDisabled(key: RuleItem['key'], rule: Rule): boolean` を追加。`tenhoDoubleYakuman` かつ `!rule.doubleYakuman` のとき真、他は偽
- `src/ui/settings/RuleItemRow.tsx`: select の汎用分岐で、無効のとき `choiceOptions(item)` の全要素に `disabled: true` を付けて渡す。ラベル(`.settings-row__label-group` 内のラベル文字)に無効用クラス(例 `settings-row__label--disabled`)を付ける。値は変更しない。`HelpTooltip` は無効時も操作可能のまま
- `src/ui/settings/settings.css`: 無効用クラスの色を 82行と同じ `color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent)` にする(HEX 直書きしない。06号)
- `src/ui/settings/rule-help.ts` `RULE_HELP_TEXTS.tenhoDoubleYakuman`:
  「天和のとき、国士無双・九蓮宝燈・四暗刻を十三面待ち・純正・単騎とみなすかを選びます。常に固定では最も高い読み方で計算します。和了牌では最後に入力した牌を和了牌として判別します。ダブル役満がオフのときは使いません。」(U3: ボタン文言「常に固定」「和了牌」だけでは意味が通りにくいため、両選択肢の意味=常に固定は最大解釈(現行どおり)、和了牌は和了牌で判別、をヘルプ文で補う。末文は確定事項7による)
- 新しいダイアログ・入力UIは作らない(確定事項2)。`HelpScreen.tsx` は変更しない(確定事項6)

## 4. 点数の整理(確定事項5・8)

| 手(親・天和) | 常にダブル | 和了牌で判別 |
| --- | --- | --- |
| 国士: 14枚目が対子になる牌(13枚が13種) | 国士十三面(2)+天和(1) | 同左 |
| 国士: 14枚目が単騎の牌 | 国士十三面(2)+天和(1) | 国士無双(1)+天和(1) |
| 九蓮: 14枚目を除くと1112345678999 | 純正(2)+天和(1) | 同左 |
| 九蓮: それ以外 | 純正(2)+天和(1) | 九蓮宝燈(1)+天和(1) |
| 四暗刻: 14枚目が雀頭の牌 | 単騎(2)+天和(1) | 同左 |
| 四暗刻: 14枚目が刻子の牌 | 単騎(2)+天和(1) | 四暗刻(1)+天和(1) |

- 合算は既存の役満複合の処理(`multipleYakuman`)のまま。`multipleYakuman=false` なら高いほう1つ
- アプリ上の実装方針(オーナー判断 2026-12-03): 和了牌=14枚目、天和は役満1倍のまま、合算は既存の `multipleYakuman` による。上表はこの方針による本アプリの計算結果である
- ホロじゃん公式ルールとの照合状況は【未確定】: 上表(特に「天和+役満」の合算、天和自体の倍数)が公式と一致するかは未照合。根拠はオーナー提供情報のみ(07号)
- 出典: オーナー提供(2026-12-03)のルール説明の抜粋「天和のアガリ牌は、実際に引いた14枚目の牌になります。」。和了牌=14枚目の根拠であり、点数表の公式照合ではない

## 5. 保存(`src/core/rule-storage.ts`)

- `RULE_STORAGE_VERSION = 3`(#197 が先に版3を使用済みなら 4 とし、#197 の移行関数の後に連結する)
- `restoreRule` は版 1・2・3 を受理。v1 → `migrateV1Rule` → `migrateV2Rule`、v2 → `migrateV2Rule`
- `V1_DROPPED_KEYS` に `'tenhoDoubleYakuman'` を追加(v1 への混入は捨てて既定値で補う。既存の扱いに揃える)
- `export const migrateV2Rule = (raw: Record<string, unknown>): Record<string, unknown>` は `!('tenhoDoubleYakuman' in raw)` のときだけ `'always'` を加えて返す。キーがあれば値(`undefined`・不正値を含む)はそのまま残し、`validateRule` の issue に任せる
- 理由: 版を上げずに欠損を `validateRule` に任せると、既存利用者全員に読み込み通知が出る

## 6. 「ダブル役満なし」のときの扱い(確定事項4・7)

- 無効表示・値の保持: `ConnectedButtonGroup` が disabled を持つ
- プリセット判定に含める: `compareRules` で値をそのまま比較する
- 計算上の効き: 効かせない(確定事項7)。値を効かせると点数は同じ(役満1倍)でも役名だけ変わり、無効表示と矛盾するため
- `changedDetailLabels`(`settings-logic.ts` 52〜61行): 変更しない。値をそのまま既定と比較するので、`doubleYakuman=false` でも `'by-winning-tile'` なら副テキストに「天和時のダブル役満」を含める(プリセット判定と同じ扱い)

## 7. 衝突見込み(#197)

| 箇所 | 見込み | 解消方針 |
| --- | --- | --- |
| `src/core/rule.ts`(`Rule`・`DEFAULT_RULE`・`RULE_KEYS`・`compareRules`・`validateRule`) | 両者が隣接行に追加 | 両方の追加を残す機械的な解消 |
| `src/core/rule-items.ts`・`rule-groups.ts`・`rule-help.ts` | 同上 | 同上。`yakuman` グループ末尾は本Issueの項目 |
| `src/core/rule-preset.ts` | #197 がホロじゃんプリセットを追加 | **後に完了するほう**が、ホロじゃんプリセットの `tenhoDoubleYakuman: 'by-winning-tile'` を設定し、プリセット一致テストを追加する(本Issueが後なら A10 を有効にする) |
| `src/core/rule-storage.ts` 版番号 | #197 が Rule にキーを足す場合は同じく版上げが必要 | 先にマージされたほうが 3、後のほうは 4 に上げて移行関数を連結する |
| `docs/mahjong-rules.md` §3.3・§4.2・更新日行 | 両者が追記 | 両方残す |
| 既存テスト(9章「既存テストの更新」) | キー追加で型エラー・件数不一致 | 後のほうが両キーを入れる |

## 8. `docs/mahjong-rules.md` の改訂

- §3.3 の表に行を追加: `天和時のダブル役満 | 【確定】**常に固定**(最大解釈)/和了牌(和了牌で判別) | 変更可`。注記に「『和了牌』で判別する対象は国士無双・九蓮宝燈・四暗刻の3役。和了牌は最後に入力した牌。大四喜・純正緑一色・大七星は形で決まるため対象外。ダブル役満なしのときは使わない(Issue #198)」。【確定】はアプリの設定仕様(オーナー判断)としての確定であり、ホロじゃん公式との一致ではない
- §4.2 148行を「【確定】天和は、天和時のダブル役満が『常に固定』のとき、国士無双は13面待ち、九蓮宝燈は純正九蓮宝燈、四暗刻は四暗刻単騎として扱う。『和了牌』のときは最後に入力した牌を和了牌として判定する(Issue #14・#198)」へ
- §4.2 に【未確定】として「4章の点数表がホロじゃん公式ルールと一致するか(公式未照合)」と、出典(オーナー提供 2026-12-03 の抜粋文。和了牌=14枚目の根拠)を記載
- 冒頭の更新日に Issue #198 を追記

## 9. テスト(新規 `src/core/tenho-double.test.ts` ほか)

牌の記法・`generateResult` の呼び方は `src/core/result.test.ts` の `describe('天和・地和 (A3-T1〜T3)')`(現行 470〜530行)に倣う。親・ツモ・天和オン、`DEFAULT_RULE` を基に設定だけ変える。手牌配列の**末尾**が和了牌。テストファイル冒頭に出典コメント(`docs/mahjong-rules.md` §3.3・§4.2、オーナー提供情報 2026-12-03、ホロじゃん公式とは【未確定】)を残す(07号)。

| ID | 手牌(末尾=和了牌) | 設定 | 期待(`hora[*].yaku` の役満名と point) |
| --- | --- | --- | --- |
| T1 | 19m19p19s1234567z + 1z | by-winning-tile | kokushi-13(2)・tenho(1) |
| T2 | 19m19p19s11234567z の並びで末尾 7z(残り13枚に7zなし) | by-winning-tile | kokushi(1)・tenho(1) |
| T3 | T2 と同じ | always | kokushi-13(2)・tenho(1) |
| T4 | 1112345678999p + 2p | by-winning-tile | pure-churen(2)・tenho(1) |
| T5 | 1122345678999p + 1p | by-winning-tile | churen(1)・tenho(1) |
| T6 | T5 と同じ | always | pure-churen(2)・tenho(1) |
| T7 | 111p222p333s444s5z + 5z | by-winning-tile | suanko-tanki(2)・tenho(1) |
| T8 | 111p222p333s44s55z + 4s | by-winning-tile | suanko(1)・tenho(1) |
| T9 | T8 と同じ | always | suanko-tanki(2)・tenho(1) |
| T10 | T2・T5・T8 | by-winning-tile かつ doubleYakuman=false | T2: kokushi-13(1)・tenho(1) / T5: pure-churen(1)・tenho(1) / T8: suanko-tanki(1)・tenho(1)(確定事項7) |
| T11 | T2・T5・T8 を子(地和)で | always・by-winning-tile の両方 | 両設定とも T2: kokushi(1)・chiho(1) / T5: churen(1)・chiho(1) / T8: suanko(1)・chiho(1) |
| T12 | 111z222z333z44z55z + 4z(大四喜の天和。必ず四暗刻と複合) | 両設定 | 両設定とも daisushi(2)・tsuiso(1)・tenho(1) が成立し daisushi の point は不変。複合する四暗刻は always で suanko-tanki(2)、by-winning-tile で suanko(1) |
| T13 | T8 の末尾を除いた13枚(聴牌形) | by-winning-tile | 和了牌 4s の解釈が suanko(1)・tenho(1)、5z の解釈が suanko-tanki(2)・tenho(1) |

※ point は `DEFAULT_RULE`(`doubleYakuman=true`)前提。T7〜T9・T12 は他の分解(順子)が成立しないことを製造が確認すること。成立する場合は同等の別の牌姿に替え、テスト名に牌姿を書く。T12 の `tsuiso` 等の付随役が実装上の名称と異なる場合は実際の役名に合わせ、大四喜と四暗刻の point の期待は変えない。T13 は実際の13枚入力時の `generateResult` の返し方(和了牌ごとの列挙)に合わせて検証する。

追加テスト: `rule.test.ts`(validate・compareRules・`RULE_KEYS` 経由の非オブジェクト入力の issue 件数)、`rule-storage.test.ts`(v1→最新・v2→最新でいずれも `issues` 空・`tenhoDoubleYakuman==='always'`、v1 に混入した `tenhoDoubleYakuman` は捨てられる、最新版の往復)、`settings-logic.test.ts`(`isRuleItemDisabled`、`changedDetailLabels`)、`rule-groups.test.ts`(役満グループ4項目)、`RuleSection.test.tsx`(`help-tenhoDoubleYakuman`、ボタン文言が「常に固定」「和了牌」であること、doubleYakuman オフで disabled 描画)、`rule-help.test.ts`(ヘルプ文が 3.4 の文言であること。既存テストが文言を照合している場合)。ボタン文言を `getByRole`/`getByText` 等で照合する既存・新規テストは全て「常に固定」「和了牌」を期待値にする(「常にダブル」「和了牌で判別」をボタン名として期待しない)。

既存テストの更新(キー追加・件数・版番号による。期待値の意味は変えない):
- `Rule` リテラル直書き: `src/core/result.test.ts`(51行)、`src/core/result-payment.test.ts`(78・330・372行)、`src/core/north.test.ts`、`src/core/local-yaku.test.ts`、`src/core/golden.test.ts`(89行)、`src/core/payment.test.ts`、`src/core/double-riichi-chankan.test.ts` ほか、`npm run typecheck` で検出されるもの全て。`tenhoDoubleYakuman: 'always'` を加える
- キー件数・一覧: `src/core/rule-preset.test.ts`(82〜83行 `toHaveLength(14)`→15。#197 が先にキーを足していれば16)、`src/ui/settings/rule-help.test.ts`(項目一覧)、`src/ui/settings/RuleSection.test.tsx`(`helpMatches` 件数)
- 版番号: `src/core/rule-storage.test.ts`(`invalidVersions` の `3`、`I196-S06` の `version: 3` 拒否、`I196-S07` の `version === 2`)を新しい版に合わせる

## 10. 受け入れ条件

- [ ] A1 `npm run lint` / `npm run typecheck` / `npm run format:check` / `npm test` が全て終了コード0
- [ ] A2 `npx vitest run src/core/tenho-double.test.ts` で T1〜T13 が全件成功し、テスト名に T 番号が含まれる。ファイル冒頭に 9章の出典コメントがある
- [ ] A3 `git diff main -- src/core/result.test.ts` で、`describe('天和・地和 (A3-T1〜T3)')` ブロック(main 上の 470〜530行)の期待値に変更がない。同ファイルの変更は 51行付近の `rule` リテラルへの `tenhoDoubleYakuman: 'always'` 追加のみ
- [ ] A4 `grep -n "usesTenhoMaxInterpretation" src/core/hora.ts` が import 1件+四暗刻・九蓮宝燈・国士無双の3か所の計4件。国士の箇所は `if (isDealer(table))` 分岐の内側にある。`grep -n "options.tenho" src/core/hora.ts` のその他のヒット(401・970行付近)が天和の最大解釈でないことを目視確認
- [ ] A5 `grep -n "RULE_STORAGE_VERSION = " src/core/rule-storage.ts` が `3`(#197 が先に版3を使用済みなら `4`)。`grep -n "tenhoDoubleYakuman" src/core/rule-storage.ts` で `V1_DROPPED_KEYS` と `migrateV2Rule` にヒット。`rule-storage.test.ts` に「v1 の保存値」「v2 の保存値(tenhoDoubleYakuman なし)」それぞれを読むと `issues` が空・`tenhoDoubleYakuman==='always'` のテストがあり成功
- [ ] A6 `grep -n "tenhoDoubleYakuman" src/core/rule.ts` で `Rule`・`DEFAULT_RULE`・`RULE_KEYS`・`compareRules`・`validateRule` の5か所以上がヒット
- [ ] A7 本番ビルド(`npm run build && npx vite preview`)の設定画面で次を確認する:
  1. 詳細ルール「役満」の `ダブル役満` の直後に「天和時のダブル役満」が「常に固定/和了牌」の2択で表示される
  2. 幅375pxで `document.documentElement.scrollWidth <= 375`。同行の `.settings-row__label-group` と `.connected-button-group`、および2ボタン同士の `getBoundingClientRect()` が互いに重ならない。さらに項目名と2ボタンが同一行に収まる: 有効状態・無効状態(ダブル役満オフ)の両方で、2ボタンの `top` がラベル文字の `top` と同程度(差が1行の高さ未満。目安 ±12px 以内)で、ボタン文言が折り返さない(ボタン内テキストの高さが1行分)。実測値(各ボタン幅・top差)を記録する
  3. 「和了牌」を選択した状態でダブル役満をオフにすると、2ボタンとも `disabled`、`和了牌` の `aria-checked="true"` が維持され、クリックしても値が変化しない。ラベルの `getComputedStyle(...).color` が on-surface の 38% 相当(alpha 0.38 付近)になる。ヘルプアイコンは押せる
  4. ダブル役満をオンに戻すと「和了牌」が選択されたままで、ボタンとラベルが通常表示に戻る
- [ ] A8 同画面でヘルプアイコンから 3.4 のヘルプ文が表示される
- [ ] A9 `docs/mahjong-rules.md` に 8章の改訂(§3.3 の行・§4.2 の改訂・【未確定】と出典の記載・更新日)があり、ホロじゃん公式との一致を【確定】と書いていない
- [ ] A10(`src/core/rule-preset.ts` にホロじゃんプリセットが存在する場合のみ)そのプリセットの `tenhoDoubleYakuman` が `'by-winning-tile'` で、`rule-preset.test.ts` に一致判定のテストがあり成功
- [ ] A11 ホームディレクトリ名が差分に含まれない。`git diff main | grep -nE "/Users/|/home/"` の出力が、本設計書のこの A11 行(検査コマンド自身)を除いて0行であること(0件時の grep 終了コード1は合格)。ヒットは目視で確認する

## 11. 後続Issueへの引き継ぎ

- #197: 7章のとおり。ホロじゃんプリセットに `tenhoDoubleYakuman: 'by-winning-tile'`(後に完了するほうが担当)。`Rule` にキーを足すなら保存版を上げる
- #58(スマート入力): 和了牌=手牌末尾の前提を保つこと。入力順を並べ替える仕様にする場合は和了牌を別保持する必要がある
- ホロじゃんの公式照合が済んだら 4章・§4.2 の【未確定】を更新する

## 12. 実挙動未確認

- 2択ボタンの幅375pxでの収まり(A7 で検収が実測)。統括担当の事前実測では、無効表示で2ボタン各約76pxでラベルと同一行に収まった。有効状態は未実測
- T7〜T9・T12・T13 の牌姿で他の分解が生じないこと、および T13 の返し方(製造がテスト実行で確認)
- 外部事実: 本設計は外部パッケージ・外部仕様の新規前提を持たない。disabled は `ConnectedButtonGroup`(自作 `<button>` の `disabled` 属性と、`Ripple` ラッパーへの `disabled` 受け渡し)の実装 48〜67行で確認。Material Web 由来は `Ripple`(`<md-ripple>`)のみ

## 13. ユーザー判断事項

- U1(解決済み・オーナー判断 2026-12-03): ダブル役満オフのとき、本項目の値を計算に効かせない(最大解釈=現行動作)。3.1・3.4・6章・T10・8章に反映
- U2(解決済み・オーナー判断 2026-12-03): 4章の点数表を【未確定】のまま実装する。出典はオーナー提供の情報(ルール説明の抜粋「天和のアガリ牌は、実際に引いた14枚目の牌になります。」を含む)。この抜粋は和了牌=14枚目の前提の根拠であり、複合時の点数表の公式照合ではない。この出典関係を本設計書と `docs/mahjong-rules.md` に明記する
- U3(解決済み・オーナー判断 2026-12-03 文言変更): 設定画面の2択ボタンの文言を `'always'`=「常に固定」、`'by-winning-tile'`=「和了牌」に変える。幅375pxで項目名と同じ行に1行で収めるため(統括担当の実測: 無効表示で2ボタン各約76pxでラベルと同一行)。項目名・内部値・ロジック・保存形式は変えない。意味はヘルプ文で補う。1.1・2章・3.3・3.4・8章・9章・A7・12章に反映
