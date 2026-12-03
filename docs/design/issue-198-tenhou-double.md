# Issue #198 天和時のダブル役満の判定と和了牌の入力 設計書

- 状態: 設計(承認待ち)
- 設計担当モデル: Claude Opus 5.5
- 依存: #196(マージ済み。`Rule.doubleYakuman`・`RULE_STORAGE_VERSION = 2`)
- 並行: #197(ホロじゃんセットと三風刻。別worktree)

## 1. 参照資料と設計判断の根拠

### 1.1 ヒアリング確定事項(ユーザー承認済み)

1. 項目名「天和時のダブル役満」。値は「常にダブル」/「和了牌で判別」の2値。段位戦の既定=常にダブル(現行どおり)。ホロじゃんプリセットは「和了牌で判別」(プリセット追加は #197。後に完了するほうで反映)
2. 和了牌=手牌の最後の1枚(14枚目)。追加の入力UIは作らない
3. 「和了牌で判別」の対象役は国士無双・九蓮宝燈・四暗刻の3役のみ
4. ダブル役満なし(`doubleYakuman=false`)のとき: 項目を無効表示し値は保持、プリセット判定には値をそのまま含める(推奨案。検証結果は 6章)
5. 天和と役満の複合の点数は要確認点を【未確定】として分ける
6. 範囲: 項目追加・判定ロジック・ヘルプ・`docs/mahjong-rules.md` §3.3/§4.2 改訂・テスト。範囲外: スマート入力(#58)

### 1.2 実物調査(コード)

| 調査対象 | 結果 | 設計への反映 |
| --- | --- | --- |
| `src/core/result.ts` 289〜319行 | 手牌が 3n+2 枚のとき、末尾 `last` を外して 13 枚で計算し、`hora.filter(h => compareTiles(h.horaTile, last) === 0)` で和了牌が一致する解釈だけを返す | **14枚目からの和了牌の経路は既に存在する。** `HandOptions` に項目を足さず、`hora.ts` の天和の最大解釈を設定で外すだけで「和了牌で判別」が成立する |
| `src/core/hora.ts` 214〜223行(四暗刻) | `options.tenho && isDealer(table)` のとき待ちによらず `suanko-tanki` | 条件に設定を加える |
| `src/core/hora.ts` 344〜347行(九蓮) | `isPureChuren = (options.tenho && isDealer(table)) \|\| (和了牌を除いた形が1112345678999)` | 同上 |
| `src/core/hora.ts` 1201〜1220行(国士) | `options.tenho && isDealer` の分岐で常に `kokushi-13` | 同上。非最大解釈時は既存の `wait13` を使う |
| 同 1225行以降(地和・人和) | 地和・人和は既に `wait13` と待ちの形で判定しており、最大解釈はしていない | 本設定は**親の天和だけ**に効く |
| `hora.ts` 270〜284行(大四喜)、`local-yaku.ts` 349行(純正緑一色)・498行(大七星) | 牌の枚数(`allTilesCounts`)だけで判定し、`horaTile`・`tatsu` を参照しない | 確定事項3の「形で決まり和了牌非依存」をコードで確認。対象外 |
| `src/engine/evaluate.ts` 116行 | `tenho: false` 固定 | エンジンへの影響なし |
| `src/ui/share/share-data.ts` | ルールを保持しない | 共有データへの影響なし |
| `src/ui/state/hand-rules.ts` `sortHand`・`splitWinningTile` | 末尾(14枚目)を動かさず和了牌として分けて表示 | 状態遷移・入力UIの変更なし |
| `src/ui/expressive/ConnectedButtonGroup.tsx` | `options[].disabled` を受け付ける | 無効表示はこれで行う |
| `src/core/rule-storage.ts` | v2 のみ受理(v1 は移行)。欠けたキーは `issues` 扱い→ `needsLoadNotice` で読み込み通知が出る | 版を 3 に上げ、v2 からの無通知移行を入れる(5章) |

## 2. 命名(固定。#197 が参照する)

| 識別子 | 型 | 既定 | UI名 |
| --- | --- | --- | --- |
| `TenhoDoubleYakuman` | `'always' \| 'by-winning-tile'` | — | — |
| `Rule.tenhoDoubleYakuman` | `TenhoDoubleYakuman` | `'always'` | 天和時のダブル役満 |
| `DEFAULT_TENHO_DOUBLE_YAKUMAN` | `'always'` | — | — |
| `RULE_STORAGE_VERSION` | `3` | — | — |
| 選択肢ラベル | `'always'`=常にダブル / `'by-winning-tile'`=和了牌で判別 | | |

## 3. 型・API

### 3.1 `src/core/rule.ts`

- 上表の型・定数を追加。`Rule` に `tenhoDoubleYakuman` を追加、`DEFAULT_RULE` に既定値
- `compareRules` に `a.tenhoDoubleYakuman === b.tenhoDoubleYakuman` を追加(確定事項4: プリセット判定に値をそのまま含める)
- `validateRule` に `'always'`/`'by-winning-tile'` 以外を issue とする検査を追加
- 述語を追加:
  ```ts
  /** 親の天和で国士・九蓮・四暗刻を最大解釈するか */
  export const usesTenhoMaxInterpretation = (
    rule: Pick<Rule, 'doubleYakuman' | 'tenhoDoubleYakuman'>
  ): boolean => !rule.doubleYakuman || rule.tenhoDoubleYakuman === 'always';
  ```
  `doubleYakuman=false` のときは値によらず最大解釈(現行動作)とする【設計案】(6章・ユーザー判断事項 U1)

### 3.2 `src/core/hora.ts`

3か所の `options.tenho && isDealer(table)` を `options.tenho && isDealer(table) && usesTenhoMaxInterpretation(rule)` に置き換える。

- 四暗刻(214行付近): 偽のときは既存の `tatsu` 判定(単騎→`suanko-tanki`、シャンポン→`suanko`)に落ちる
- 九蓮(344行付近): 偽のときは和了牌を除いた形で純正を判定
- 国士(1201行付近): 偽のときは既存の天和分岐のまま `name: wait13 ? 'kokushi-13' : 'kokushi'`・`point: wait13 && rule.doubleYakuman ? 2 : 1` とする(`tenho` 役 point 1 と `localYakuman` は変えない)

13枚入力(天和オン・聴牌形)のときは、和了牌ごとの解釈がそれぞれ和了牌で判別された点数で並ぶ(既存の和了牌列挙のまま)。

### 3.3 `src/core/rule-items.ts`

- `SelectRuleKey` に `'tenhoDoubleYakuman'` を追加
- `RULE_ITEMS` の `doubleYakuman` の直後に追加:
  `{ key: 'tenhoDoubleYakuman', kind: 'select', label: '天和時のダブル役満', options: [{ value: 'always', label: '常にダブル' }, { value: 'by-winning-tile', label: '和了牌で判別' }], defaultValue: DEFAULT_RULE.tenhoDoubleYakuman }`

### 3.4 UI

- `src/ui/settings/rule-groups.ts`: `yakuman` グループの keys を `['accumlatedYakuman', 'multipleYakuman', 'doubleYakuman', 'tenhoDoubleYakuman']` に
- `src/ui/settings/settings-logic.ts`: `isRuleItemDisabled(key: RuleItem['key'], rule: Rule): boolean` を追加。`tenhoDoubleYakuman` かつ `!rule.doubleYakuman` のとき真、他は偽
- `src/ui/settings/RuleItemRow.tsx`: select の汎用分岐で、無効のとき `choiceOptions(item)` の全要素に `disabled: true` を付けて渡す。ラベルは既存の無効表示トークン(MD3 の disabled は on-surface 38%)で薄くする。色は HEX 直書きせず既存トークンを使う(06号)。値は変更しない
- `src/ui/settings/rule-help.ts` `RULE_HELP_TEXTS.tenhoDoubleYakuman`:
  「天和のとき、国士無双・九蓮宝燈・四暗刻を、最後に入力した牌を和了牌として十三面待ち・純正・単騎かどうか判別します。常にダブルでは最も高い読み方で計算します。ダブル役満がオフのときは使いません。」
- 新しいダイアログ・入力UIは作らない(確定事項2)

## 4. 点数の整理(確定事項5)

| 手(親・天和) | 常にダブル | 和了牌で判別 |
| --- | --- | --- |
| 国士: 14枚目が対子になる牌(13枚が13種) | 国士十三面(2)+天和(1) | 同左 |
| 国士: 14枚目が単騎の牌 | 国士十三面(2)+天和(1) | 国士無双(1)+天和(1) |
| 九蓮: 14枚目を除くと1112345678999 | 純正(2)+天和(1) | 同左 |
| 九蓮: それ以外 | 純正(2)+天和(1) | 九蓮宝燈(1)+天和(1) |
| 四暗刻: 14枚目が雀頭の牌 | 単騎(2)+天和(1) | 同左 |
| 四暗刻: 14枚目が刻子の牌 | 単騎(2)+天和(1) | 四暗刻(1)+天和(1) |

- 合算は既存の役満複合の処理(`multipleYakuman`)のまま。`multipleYakuman=false` なら高いほう1つ
- 【確定】(コード上の仕様として): 上表は本アプリの計算結果の定義。天和は役満1倍のまま変えない
- 【未確定】ホロじゃんの公式ルールが上表(特に「天和+役満=ダブル」になること、天和自体の倍数)と一致するか。オーナー提供情報のみで公式照合は未実施(07号)。`docs/mahjong-rules.md` にもこの区別のまま書く。オーナー提供の出典として、ルール説明の抜粋「天和のアガリ牌は、実際に引いた14枚目の牌になります。」を §4.2 に明記する(和了牌=14枚目の根拠であり、点数表の公式照合ではない)

## 5. 保存(`src/core/rule-storage.ts`)

- `RULE_STORAGE_VERSION = 3`
- `restoreRule` は版 1・2・3 を受理。v1 → `migrateV1Rule` → `migrateV2Rule`、v2 → `migrateV2Rule`
- `export const migrateV2Rule = (raw: Record<string, unknown>): Record<string, unknown>` は `tenhoDoubleYakuman` が無ければ `'always'` を加えて返す(あれば保持)
- 理由: 版を上げずに欠損を `validateRule` に任せると、既存利用者全員に読み込み通知(`needsLoadNotice`)が出る

## 6. 「ダブル役満なし」のときの扱いの検証(確定事項4)

- 無効表示・値の保持: 問題なし(`ConnectedButtonGroup` が disabled を持つ)
- プリセット判定に含める: `compareRules` で値をそのまま比較する。段位戦(always)の利用者が `doubleYakuman` をオフにしても `tenhoDoubleYakuman` は動かせないので、プリセット一致判定は意図どおり
- 計算上の効き: 値を保持するだけで計算に効かせると、点数は同じ(どれも役満1倍)でも**役名だけが変わる**(例: 国士十三面/国士無双)。無効表示と矛盾するので、`doubleYakuman=false` のときは「常にダブル」と同じ最大解釈(現行動作)にする【設計案】→ U1

## 7. 衝突見込み(#197)

| 箇所 | 見込み | 解消方針 |
| --- | --- | --- |
| `src/core/rule.ts`(`Rule`・`DEFAULT_RULE`・`compareRules`・`validateRule`) | 両者が隣接行に追加 | 両方の追加を残す機械的な解消 |
| `src/core/rule-items.ts`・`rule-groups.ts`・`rule-help.ts` | 同上 | 同上。`yakuman` グループ末尾は本Issueの項目 |
| `src/core/rule-preset.ts` | #197 がホロじゃんプリセットを追加 | **後に完了するほう**が、ホロじゃんプリセットの `tenhoDoubleYakuman: 'by-winning-tile'` を設定し、プリセット一致テストを追加する。#198 が先にマージされた場合は #197 の担当、#197 が先なら本Issueの製造で追加する(その場合は受け入れ条件 A10 を有効にする) |
| `src/core/rule-storage.ts` 版番号 | #197 が Rule にキーを足す場合は同じく版上げが必要 | 先にマージされたほうが 3、後のほうは 4 に上げて移行関数を連結する。#197 が Rule にキーを足さないなら衝突なし |
| `docs/mahjong-rules.md` §3.3・§4.2・更新日行 | 両者が追記 | 両方残す |
| 既存テスト(`rule.test.ts`・`rule-storage.test.ts`・`settings-logic.test.ts` の Rule リテラル) | キー追加で型エラー | 後のほうが両キーを入れる |

## 8. `docs/mahjong-rules.md` の改訂

- §3.3 の表に行を追加: `天和時のダブル役満 | 【確定】**常にダブル**(最大解釈)/和了牌で判別 | 変更可`。注記に「和了牌で判別は国士無双・九蓮宝燈・四暗刻の3役。和了牌は最後に入力した牌。大四喜・純正緑一色・大七星は形で決まるため対象外。ダブル役満なしのときは使わない(Issue #198)」
- §4.2 148行を「【確定】天和は、天和時のダブル役満が『常にダブル』のとき、国士無双は13面待ち、九蓮宝燈は純正九蓮宝燈、四暗刻は四暗刻単騎として扱う。『和了牌で判別』のときは最後に入力した牌を和了牌として判定する(Issue #14・#198)」へ
- 4章の【未確定】(ホロじゃん公式との一致)を §4.2 に【未確定】として記載
- 冒頭の更新日に Issue #198 を追記

## 9. テスト(新規 `src/core/tenho-double.test.ts` ほか)

牌の記法・`generateResult` の呼び方は `src/core/result.test.ts` 480〜525行の天和テストに倣う。親・ツモ・天和オン、`DEFAULT_RULE` を基に設定だけ変える。手牌配列の**末尾**が和了牌。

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
| T10 | T2・T5・T8 | by-winning-tile かつ doubleYakuman=false | always・doubleYakuman=false と結果が等しい(U1 の設計案) |
| T11 | T2・T5・T8 を子(地和)で | 両設定 | 両設定で結果が等しい |
| T12 | 東東東南南南西西西北北北 + 白白 相当の大四喜(天和) | 両設定 | 両設定で結果が等しい |

※ T7〜T9 は他の分解(順子)が成立しないことを製造が確認すること。成立する場合は同等の別の牌姿に替え、テスト名に牌姿を書く。

その他: `rule.test.ts`(validate・compareRules)、`rule-storage.test.ts`(v1/v2→v3 移行で通知なし・v3 往復)、`settings-logic.test.ts`(`isRuleItemDisabled`)、`rule-groups.test.ts`(役満グループ4項目)、`RuleSection.test.tsx`(`help-tenhoDoubleYakuman` と、doubleYakuman オフで disabled 描画)。既存の天和テスト(`result.test.ts` 483〜522行)は既定 always で無変更のまま通ること。

## 10. 受け入れ条件

- [ ] A1 `npm run lint` / `npm run typecheck` / `npm run format:check` / `npm test` が全て終了コード0
- [ ] A2 `npx vitest run src/core/tenho-double.test.ts` で T1〜T12 が全件成功し、テスト名に T 番号が含まれる
- [ ] A3 `git diff main -- src/core/result.test.ts` で既存の天和テスト(483〜522行)の期待値が変わっていない
- [ ] A4 `grep -n "options.tenho && isDealer(table)" src/core/hora.ts` の全ヒットが同じ行(または直後の行)で `usesTenhoMaxInterpretation(rule)` と組になっている(人和判定などの他用途のヒットがあれば、それが天和の最大解釈でないことを目視で確認)
- [ ] A5 `grep -n "RULE_STORAGE_VERSION = 3" src/core/rule-storage.ts` が1件。`rule-storage.test.ts` に「v2 の保存値(tenhoDoubleYakuman なし)を読むと `issues` が空・`tenhoDoubleYakuman==='always'`」のテストがあり成功
- [ ] A6 `grep -n "tenhoDoubleYakuman" src/core/rule.ts` で `Rule`・`DEFAULT_RULE`・`compareRules`・`validateRule` の4か所以上がヒット
- [ ] A7 本番ビルド(`npm run build && npx vite preview`)で設定画面の詳細ルール「役満」に「天和時のダブル役満」が「常にダブル/和了牌で判別」の2択で表示され、幅375pxで行内の折り返しによる重なり・横スクロールがない(`document.documentElement.scrollWidth <= 375`)。ダブル役満をオフにするとボタンが disabled になり値が保持され、オンに戻すと元の値が選択されている
- [ ] A8 同画面でヘルプアイコンから 3.4 のヘルプ文が表示される
- [ ] A9 `docs/mahjong-rules.md` に 8章の改訂(§3.3 の行・§4.2 の改訂・【未確定】の記載・更新日)があり、ホロじゃんとの一致を【確定】と書いていない
- [ ] A10(#197 が先にマージされた場合のみ)ホロじゃんプリセットの `tenhoDoubleYakuman` が `'by-winning-tile'` で、`rule-preset.test.ts` に一致判定のテストがあり成功
- [ ] A11 ホームディレクトリ名が差分に含まれない(`git diff main | grep -n "/Users/"` が0件)

## 11. 後続Issueへの引き継ぎ

- #197: 7章のとおり。ホロじゃんプリセットに `tenhoDoubleYakuman: 'by-winning-tile'`(後に完了するほうが担当)。`Rule` にキーを足すなら保存版を上げる
- #58(スマート入力): 和了牌=手牌末尾の前提を保つこと。入力順を並べ替える仕様にする場合は和了牌を別保持する必要がある
- ホロじゃんの公式照合が済んだら 4章・§4.2 の【未確定】を更新する

## 12. 実挙動未確認

- 2択ボタンの幅375pxでの収まり(A7 で検収が実測)
- T7〜T9 の牌姿で他の分解が生じないこと(製造がテスト実行で確認)
- 外部事実: 本設計は外部パッケージ・外部仕様の新規前提を持たない(Material Web の disabled は既存コンポーネント `ConnectedButtonGroup` の実装 48〜67行で確認)

## 13. ユーザー判断事項

- U1: ダブル役満オフのとき、本項目の値を計算に効かせず「常にダブル」と同じ最大解釈(役名が国士十三面等になる現行動作)にしてよいか。効かせる場合は、無効表示なのに役名だけ変わる
- U2(解決済み・オーナー判断 2026-12-03): 4章の点数表を【未確定】のまま実装する。出典はオーナー提供の情報(ルール説明の抜粋「天和のアガリ牌は、実際に引いた14枚目の牌になります。」を含む)。この抜粋は和了牌=14枚目の前提の根拠であり、複合時の点数表の公式照合ではない。この出典関係を本設計書と `docs/mahjong-rules.md` に明記する
