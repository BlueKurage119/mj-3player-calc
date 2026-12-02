# Issue #196 ルール項目の縮退(ダブル役満の統合とローカル役のセット化) 設計書

- 対象Issue: #196
- 設計担当: mj3calc-designer(Claude Opus 5.5)
- 基準コミット: main 27085cd
- 状態: 第1版(独立レビュー指摘1〜10を反映済み・設計承認待ち)

## 1. 目的と範囲

ダブル役満の個別設定4項目を「ダブル役満」1項目へ統合し、ローカル役の一括オン・オフを「ローカル役」3値のセット選択へ置き換える。`Rule` の項目数は17から14になる。

- 範囲: `Rule` の型・検証・比較、設定画面、プリセット判定、ルールのピル(#190)、ヘルプ、保存済みルールの移行(#30)、`docs/mahjong-rules.md` §3.3・§4.2 の改訂、テスト
- 範囲外: ホロじゃんセットの中身(役・プリセット)と選択肢の画面公開(#197)、天和時のダブル役満の判定(#198)、利用者プリセット(#113)

## 2. 参照資料と設計判断の根拠

| 資料 | 導いた判断 |
| --- | --- |
| `gh issue view 196` | 範囲・範囲外・確定事項(2026-12-02 オーナー判断) |
| 統括担当から受領した確定事項(2026-12-03 ヒアリング) | 命名、移行規則、既定値、項目数(下記 2.1) |
| `src/core/rule.ts` | 現行17項目、`compareRules`・`validateRule`・`RULE_KEYS` の列挙構造 |
| `src/core/rule-storage.ts` | `RULE_STORAGE_VERSION = 1`、版不一致は `resetReason: 'version'` で既定へリセット、不正項目は既定値で補完し `issues` に記録 |
| `src/ui/state/rule-persistence.ts` | `issues` が1件以上で読み込み通知が出る(`needsLoadNotice`) |
| `src/core/hora.ts`・`src/core/local-yaku.ts`・`src/core/result.ts` | ルール参照箇所(下記 5.3 の一覧) |
| `src/core/rule-items.ts`・`src/ui/settings/*` | 設定画面は `RULE_ITEMS` と `DETAIL_RULE_GROUPS` で駆動。select 項目は `ConnectedButtonGroup` で汎用描画される(`RuleItemRow.tsx` 32行目以降) |
| `src/core/rule-preset.ts` | プリセット判定は `compareRules(rule, DEFAULT_RULE)` のみ |
| `src/ui/engine/premise-rules.ts` | ピルは赤・ツモ損・北の扱いのみ。ダブル役満・ローカル役は出していない |
| `src/engine/compute.ts`・`wasm/` | エンジンは `validateRule` で形を検査し、`red`・`north` のみ参照。`wasm/` にルール項目名の参照なし(5.6 の実行記録) |
| `docs/mahjong-rules.md` §3.3・§4.2 | 改訂対象の【確定】記述 |

### 2.1 確定事項(ヒアリング済み)

出典: 1〜6 の2026-12-03確定分(命名・移行規則・UIの扱い)は Issue #196 本文には無く、統括担当のヒアリングに対するオーナー回答(2026-12-03)が出典である。Issue 本文にあるのは 2026-12-02 のオーナー判断(統合・セット化・既定値・項目数)のみ。

1. 命名: `Rule.doubleYakuman: boolean`(UI名「ダブル役満」)、`Rule.localYakuSet: 'none' | 'ichibangai' | 'holojan'`(UI名「ローカル役」)。旧 `localYaku` は廃止
2. `'holojan'` は型・選択肢として定義のみ。中身は #197
3. 旧4項目の移行: 4項目すべて `true` のときのみ `doubleYakuman = true`、1つでも `false` なら `false`
4. `localYaku: true` → `'ichibangai'`、`false` → `'none'`。`RULE_STORAGE_VERSION` を2に上げ、v1 を移行(他項目は保持)。v1以外・不明は既存のリセット経路
5. 段位戦既定は現行同様(ダブル役満あり・ローカル役なし)。純正緑一色・大七星も `doubleYakuman` の対象(なしなら役満)。`multipleYakuman` は残す
6. `docs/mahjong-rules.md` の【確定】を覆す。根拠はオーナー判断(2026-12-02)

## 3. 後続Issueが参照する命名(固定)

| 識別子 | 型 | 既定 | UI名 |
| --- | --- | --- | --- |
| `Rule.doubleYakuman` | `boolean` | `true` | ダブル役満 |
| `Rule.localYakuSet` | `LocalYakuSet` = `'none' \| 'ichibangai' \| 'holojan'` | `'none'` | ローカル役 |
| `LOCAL_YAKU_SETS` | `readonly LocalYakuSet[]` = `['none','ichibangai','holojan']` | — | — |
| `DEFAULT_DOUBLE_YAKUMAN` | `true` | — | — |
| `DEFAULT_LOCAL_YAKU_SET` | `'none'` | — | — |
| `usesIchibangaiYaku(rule)` | `(rule: Pick<Rule,'localYakuSet'>) => boolean` | — | 一番街セットの役判定を行うか |
| `RULE_STORAGE_VERSION` | `2` | — | — |

#197 はホロじゃんの役判定用に同形の述語を追加し、`RULE_ITEMS` の選択肢に `'holojan'` を加える。#198 は `doubleYakuman` を参照して天和時の判定を加える。

## 4. 型・定数(`src/core/rule.ts`)

- 削除: `DEFAULT_KOKUSHI13_DOUBLE_YAKUMAN`・`DEFAULT_SUANKO_TANKI_DOUBLE_YAKUMAN`・`DEFAULT_DAISUSHI_DOUBLE_YAKUMAN`・`DEFAULT_PURE_CHUREN_DOUBLE_YAKUMAN`・`DEFAULT_LOCAL_YAKU`
- 追加: 3章の定数・型・述語
- `Rule` の並び(`DEFAULT_RULE`・`compareRules`・`RULE_KEYS` も同順):
  `red, honbaPoint, depositPoint, ippatsu, kuitan, roundedMangan, doubleWindFu, accumlatedYakuman, multipleYakuman, doubleYakuman, north, tsumoLoss, localYakuSet, openRiichi`(14項目)
- `validateRule`:
  - `doubleYakuman` が boolean でない → `{ key: 'doubleYakuman', message: 'ダブル役満の有無を真偽値で指定してください' }`
  - `localYakuSet` が `LOCAL_YAKU_SETS` に含まれない → `{ key: 'localYakuSet', message: 'ローカル役は「none」「ichibangai」「holojan」のいずれかを指定してください' }`
  - 旧5項目の検査は削除。旧キーが余分に含まれていても issue にしない(現行どおり未知キーは無視)

## 5. 各モジュールの変更

### 5.1 `src/core/rule-items.ts`

- 確定(2026-12-03オーナー判断・首席経由): ローカル役の UI は本Issueでは**現行のスイッチのまま**とする。データは `localYakuSet` で持ち、スイッチのオン → `'ichibangai'`、オフ → `'none'` に UI 側で変換する。select 項目化・`SelectRuleKey` への追加は行わない
- `SelectRuleKey`・`NumberRuleKey` は変更しない。`SwitchRuleKey`(`Exclude<keyof Rule, …>`)は自動的に `doubleYakuman` と `localYakuSet` を含む8キーになる。コメントを「残り8項目(boolean 7項目と、スイッチで操作する localYakuSet)」に直す
- 旧4項目と `localYaku` の項目を削除し、`multipleYakuman` の直後に
  `{ key: 'doubleYakuman', kind: 'switch', label: 'ダブル役満', defaultValue: DEFAULT_RULE.doubleYakuman }`
  を、`openRiichi` の直前に
  `{ key: 'localYakuSet', kind: 'switch', label: 'ローカル役', defaultValue: DEFAULT_RULE.localYakuSet === 'ichibangai' }`
  を置く
- `'holojan'` は画面から選べない(確定 2026-12-03オーナー: 本Issueでは画面に出さない)。旧 H-2(ボタン表示名「なし/一番街」)は、スイッチ維持の判断により不要になった

### 5.2 保存済みルールの移行(`src/core/rule-storage.ts`)

- `RULE_STORAGE_VERSION = 2`
- `restoreRule` の版判定を次に変える:
  - `version === 2`: 現行どおり
  - `version === 1` かつ `rule` がオブジェクト: `migrateV1Rule(rule)` で v2 形へ変換してから、現行の補完経路(`validateRule` → 不正項目を既定で補完)に流す
  - それ以外: 現行どおり `createResetResult('version')`(`rule` が非オブジェクトの v1 は `'format'`)
- `export const migrateV1Rule = (v1: Record<string, unknown>): Record<string, unknown>`(純関数):
  1. 旧5キー(`kokushi13DoubleYakuman`・`suankoTankiDoubleYakuman`・`daisushiDoubleYakuman`・`pureChurenDoubleYakuman`・`localYaku`)と新2キー(`doubleYakuman`・`localYakuSet`。v1 に紛れ込んだ値を移行結果より優先させないため)を除いた残りを複製
  2. 旧4キーがすべて boolean なら `doubleYakuman = 4つすべて true`。1つでも boolean でなければ `doubleYakuman` を設定しない(後段の補完で既定 `true` と issue になる。壊れたデータとして通知する現行方針に合わせる。確定(2026-12-03オーナー))
  3. `localYaku === true` → `'ichibangai'`、`=== false` → `'none'`、それ以外は設定しない(補完で既定 `'none'` と issue)
- 正しい v1 データの移行は issue を生まない(読み込み通知は出ない)。移行後すぐの再保存はしない(次のルール変更時に v2 で保存される。v1 のまま再読込しても同じ結果になる)

### 5.3 計算コアのルール参照

| 箇所 | 変更 |
| --- | --- |
| `hora.ts` 221・231行(四暗刻単騎) | `rule.suankoTankiDoubleYakuman` → `rule.doubleYakuman` |
| `hora.ts` 281行(大四喜) | `rule.daisushiDoubleYakuman` → `rule.doubleYakuman` |
| `hora.ts` 365行(純正九蓮宝燈) | `rule.pureChurenDoubleYakuman` → `rule.doubleYakuman` |
| `hora.ts` 1212・1232・1252・1276行(国士十三面) | `rule.kokushi13DoubleYakuman` → `rule.doubleYakuman` |
| `hora.ts` 450・1001・1243行、`result.ts` 173行、`local-yaku.ts` 142(`ctx.rule.localYaku`)・474・561・649・751行 | `rule.localYaku` → `usesIchibangaiYaku(rule)`(142行は `usesIchibangaiYaku(ctx.rule)`) |
| `local-yaku.ts` 346行(純正緑一色) | `point: 2` → `point: ctx.rule.doubleYakuman ? 2 : 1`(同関数は `ctx` を受け取っており、シグネチャ変更不要) |
| `local-yaku.ts` 491行(大七星) | `point: 2` → `point: rule.doubleYakuman ? 2 : 1`(474行で `rule` 参照済み) |

行番号は main 27085cd 時点。`'holojan'` は本Issueでは一番街の役を判定しない(= ローカル役なしと同じ計算)。

### 5.4 UI

- `src/ui/settings/rule-groups.ts`: `yakuman` グループを `keys: ['accumlatedYakuman', 'multipleYakuman', 'doubleYakuman']` とし、`double-yakuman` サブグループを削除。`local` グループは `['openRiichi', 'localYakuSet']`(位置・見た目は現行の「ローカル役」スイッチと同じ)。`DetailRuleGroup.subgroups` の型定義は残してよい(未使用の optional)
- `src/ui/settings/rule-help.ts`【設計案】(新規ツールチップ・文言は設計担当の案): `localYaku` を削除し
  - `doubleYakuman`: `'国士無双十三面待ち・四暗刻単騎・純正九蓮宝燈・大四喜と、ローカル役の純正緑一色・大七星をダブル役満にします。オフのときは役満です。'`
  - `localYakuSet`: `'一番街ルールのローカル役をまとめてオン・オフします。'`(現行 `localYaku` のツールチップを置き換える。AC-7 の「一括でオン・オフ」とは別文言)
- `src/ui/screen/HelpScreen.tsx` 82・323行【設計案】(文言): `getRuleLabel('localYakuSet')` に変え、本文を「設定の「ローカル役」で、採用するローカル役のセットを選びます。既定はなしです。一番街を選ぶと、一番街ルールのローカル役をまとめて採用します。…(オープン立直の文は現行のまま)」とする。HelpScreen.tsx に「ダブル役満」の記述は無い(`grep -c "ダブル役満" src/ui/screen/HelpScreen.tsx` → 0)ため、ダブル役満の修正は不要
- `src/ui/state/situation-rules.ts` 63・86・168・169行: `rule.localYaku` → `usesIchibangaiYaku(rule)`
- スイッチ値の変換(置き場所): `src/ui/settings/settings-logic.ts` に純関数を2つ追加し、`RuleItemRow.tsx` の switch 分岐から使う。RuleSection・use-rule-settings・状態層は `Rule` の値だけを扱い、変換を持たない
  - `switchSelected(key: SwitchRuleKey, rule: Rule): boolean` — `localYakuSet` は `rule.localYakuSet === 'ichibangai'`、それ以外は `rule[key] as boolean`(現行の `Boolean(rule[item.key])` は文字列 `'none'` を true にするため置き換える)
  - `switchRuleValue(key: SwitchRuleKey, checked: boolean): Rule[SwitchRuleKey]` — `localYakuSet` は `checked ? 'ichibangai' : 'none'`、それ以外は `checked`
  - `'holojan'` のときスイッチはオフ表示になる(本Issueでは画面から到達しない。#197 で UI を再検討)
- 新規コンポーネントは作らない
- ルールのピル(`premise-rules.ts`): 変更なし。ダブル役満・ローカル役はピル対象外(#190 の方針「段位戦との差分の項目は出さない」を維持)。型が通ることだけ確認する
- プリセット判定(`rule-preset.ts`): コード変更なし。`DEFAULT_RULE` の変更で自動追従

### 5.5 `docs/mahjong-rules.md` の改訂(オーナー判断 2026-12-02、Issue #196)

- §3.3 表の「ダブル役満」行を次に置き換え:
  `| ダブル役満 | 【確定】国士無双十三面待ち・四暗刻単騎・純正九蓮宝燈・大四喜、およびローカル役の純正緑一色・大七星を、まとめて**ダブル役満とする**／役満とする | 変更可 |`
- §3.3 の箇条「役満の複合とダブル役満は、個別に切り替える(Issue #29 …)」を次に置き換え:
  `- 【確定】ダブル役満は対象の役をまとめて1項目で切り替える。役満の複合は別の項目で切り替える(Issue #196。オーナー判断 2026-12-02 により、Issue #29 の役ごとの個別切り替えを改めた)`
- §4.2 の箇条「ローカル役は一括でオン・オフする…」を次に置き換え:
  `- 【確定】ローカル役は「なし／一番街セット／ホロじゃんセット」から選ぶ。一番街セットは上表の役すべて。ホロじゃんセットの中身と設定画面での選択は Issue #197 で追加する。所定値は**なし**(変更可)(Issue #196。オーナー判断 2026-12-02)`
- 3行目の「更新日:」行の末尾に `、2026-12-03(Issue #196 で §3.3 のダブル役満と §4.2 のローカル役を改訂)` を追記する
- §4.2 冒頭「採用するローカル役は下表のとおり」を「一番街セットのローカル役は下表のとおり」に改め、表の「ダブル役満」行の見出しに「(ダブル役満なしのときは役満)」を添える
- 他の章でダブル役満4項目・ローカル役の一括オン・オフを前提にする記述があれば同じ方針で直す(5.6 の grep で洗い出す)

### 5.6 エンジン・WASM への影響(実行記録)

```
$ grep -rn "localYaku\|DoubleYakuman\|double_yakuman\|local_yaku" wasm src/engine --include='*.rs' --include='*.ts'
(出力なし)
$ grep -n "rule\." src/engine/compute.ts
… rule.red / rule.north のみ
```

`src/engine/compute.ts` は `validateRule` を呼ぶため、ワーカーへ渡す `Rule` が新形であれば影響なし。`src/engine/engine.test.ts` 等のテスト用ルール fixture に旧キーがあれば新キーへ直す。

## 6. テスト

既存テストの旧キー・項目数(17)を新形・14に直したうえで、次を追加・改訂する。

| ファイル | 内容 |
| --- | --- |
| `src/core/rule.test.ts` | 項目数14、`DEFAULT_RULE.doubleYakuman === true`・`localYakuSet === 'none'`、compareRules の1項目差14通り、`validateRule` が `localYakuSet: 'foo'`・`doubleYakuman: 1` を検出、`RULE_ITEMS` 14キー |
| `src/core/rule-storage.test.ts` | v1 移行: (a) 旧4項目すべて true → `doubleYakuman: true` (b) 1つだけ false → `false` (c) `localYaku: true` → `'ichibangai'`、`false` → `'none'` (d) 他項目(例 `red: 2`, `tsumoLoss: 'ron-split'`)保持 (e) 正しい v1 の `issues` が空・`reset: false` (f) 旧4項目の1つが欠落 → `doubleYakuman: true` で issue に `doubleYakuman` (g) `version: 3`・`version: 0` → `resetReason: 'version'` (h) `serializeRule` の出力 `version === 2` かつ旧5キーを含まない |
| `src/core/local-yaku.test.ts` | 既存 A6-T01〜T03(天和の国士・九蓮・四暗刻の point 設定依存)を旧キーから `doubleYakuman` へ置換。新規に、国士無双十三面・四暗刻単騎・純正九蓮宝燈・大四喜・純正緑一色・大七星の6役それぞれについて `doubleYakuman: true` で point 2、`false` で point 1 を検証(出典コメント `docs/mahjong-rules.md §3.3・§4.2`)。`localYakuSet: 'holojan'` で一番街の役が付かない |
| `golden.test.ts`・`hora-tiebreak.test.ts`・`rule-effects.test.ts` ほか旧キーを使う `src/core/*.test.ts`(`hora.test.ts` は存在しない) | 旧4項目個別 false のケースを `doubleYakuman: false` へ置換(個別の組み合わせケースは削除) |
| `src/ui/settings/rule-help.test.ts` | help 対象キーを8→9項目(`localYaku` を `localYakuSet` に置換、`doubleYakuman` を追加)とし、新文言を確認 |
| `HelpScreen.test.tsx`・`premise-rules.test.ts`・`rule-persistence.test.ts`・`app-state.test.ts`・`engine-*.test.tsx` | 旧キーの fixture・期待文言を新形へ追従 |
| `src/core/rule-preset.test.ts` | `doubleYakuman: false` または `localYakuSet: 'ichibangai'` で `'custom'` |
| `src/ui/settings/RuleSection.test.tsx`・`rule-groups.test.ts` | 「ダブル役満」スイッチが役満グループに1つ、旧4ラベルのスイッチとダブル役満の子見出しが無い。help の件数を8→9へ更新(D6-RuleSection-open-accordion)。「ローカル役」スイッチをオンにすると `localYakuSet` が `'ichibangai'`、オフで `'none'` になる |
| `src/ui/settings/settings-logic.test.ts` | `switchSelected`: `localYakuSet` が `'ichibangai'` で true、`'none'`・`'holojan'` で false、boolean 項目は値どおり。`switchRuleValue('localYakuSet', true/false)` が `'ichibangai'`/`'none'`、boolean 項目は入力どおり |
| `src/ui/state/situation-rules.test.ts` | `localYakuSet: 'ichibangai'` で燕返し・槓振りが見え、`'none'`・`'holojan'` で見えない |

## 7. 受け入れ条件

すべてワークツリーのルートで実行する。

- [ ] AC-1 静的検査: `npm run lint && npm run typecheck && npm run format:check` がすべて終了コード0
- [ ] AC-2 テスト: `npm test` が全件成功し、6章の各テストが存在する(`npx vitest run src/core/rule.test.ts src/core/rule-storage.test.ts src/core/local-yaku.test.ts src/core/rule-preset.test.ts src/ui/settings src/ui/state/situation-rules.test.ts` が成功)
- [ ] AC-3 旧識別子の除去: `grep -rnE "\blocalYaku\b|kokushi13DoubleYakuman|suankoTankiDoubleYakuman|daisushiDoubleYakuman|pureChurenDoubleYakuman|DEFAULT_LOCAL_YAKU\b|DEFAULT_(KOKUSHI13|SUANKO_TANKI|DAISUSHI|PURE_CHUREN)_DOUBLE_YAKUMAN" src` の出力が、**`src/core/rule-storage.ts` と `src/core/rule-storage.test.ts`(移行処理とその検証で旧キー名を使うため)を除いて**0件。除外は `| grep -v "src/core/rule-storage"` で行う
- [ ] AC-4 項目数: `node -e` ではなく AC-2 の `rule.test.ts` で `Object.keys(DEFAULT_RULE).length === 14` を検証していること(テスト名に「14」を含む)を `grep -n "14" src/core/rule.test.ts` で目視
- [ ] AC-5 版: `grep -n "RULE_STORAGE_VERSION = 2" src/core/rule-storage.ts` が1件
- [ ] AC-6 ドキュメント: `grep -n "Issue #196" docs/mahjong-rules.md` が3件以上(更新日行・§3.3 箇条・§4.2 箇条)、かつ `grep -n "一括でオン・オフ\|個別に切り替える" docs/mahjong-rules.md` が0件
- [ ] AC-7 ヘルプ文言: `grep -rn "一括でオン・オフ" src` が0件
- [ ] AC-8 エンジン: `grep -rnE "\blocalYaku\b|DoubleYakuman" wasm src/engine` が0件(新キー `doubleYakuman` は小文字始まりのため `DoubleYakuman` に当たらない)
- [ ] AC-9 実画面(本番ビルド): `npm run build && npx vite preview` で開き、幅375pxで設定画面を開いて詳細設定のアコーディオンを開いた状態で確認する。(1) 役満グループに「ダブル役満」スイッチが1つだけあり、旧4項目と「ダブル役満」の子見出しが無い (2) ローカルグループに「ローカル役」がスイッチ(既定オフ)として現行どおりあり、選択肢ボタン群は無い (3) 「ローカル役」スイッチをオンにするとプリセット表示が「カスタム」に変わり、手入力画面の状況に燕返し・槓振りが出る (4) DevTools コンソールで `document.documentElement.scrollWidth <= window.innerWidth` が `true`。(5) DevTools コンソールで `localStorage.setItem('mj3calc.rule', '{"version":1,"rule":{"red":2,"honbaPoint":200,"depositPoint":1000,"ippatsu":true,"kuitan":true,"roundedMangan":false,"doubleWindFu":4,"accumlatedYakuman":true,"multipleYakuman":true,"kokushi13DoubleYakuman":false,"suankoTankiDoubleYakuman":true,"daisushiDoubleYakuman":true,"pureChurenDoubleYakuman":true,"north":"nukidora","tsumoLoss":"loss","localYaku":true,"openRiichi":false}}')` を実行して再読込すると、ダブル役満オフ・「ローカル役」スイッチオン・赤ドラ「4枚」で表示され、読み込み通知が出ない
- [ ] AC-10 ホームディレクトリ名の非混入: `git diff main --name-only --diff-filter=ACMR | grep -v "docs/design/issue-196-rule-reduction.md" | xargs grep -n "/Users/"` が0件(本設計書はこの検査コマンド自身の文字列を含むため除外し、本書は目視で実パスが無いことを確認する)

## 8. 後続Issueへの引き継ぎ

- #197: ローカル役の UI(スイッチのままか、3値の選び方をダイアログにするかトグル群にするか等)は #197 で再検討する(オーナー判断 2026-12-03)。本Issueのスイッチ ↔ `localYakuSet` 変換は `settings-logic.ts` の `switchSelected`・`switchRuleValue` と `RULE_ITEMS` の `localYakuSet`(kind: 'switch')に閉じているので、UI を変えるときはここを差し替える(select 化するなら `SelectRuleKey` へ移す)。`LocalYakuSet` に既にある `'holojan'` を使い、役判定の述語を追加、`docs/mahjong-rules.md` §4.2 にセット定義を追記。`usesIchibangaiYaku` を使う燕返し・槓振り・人和の表示は、ホロじゃんセットに同役があれば条件を広げる
- #198: 天和時のダブル役満の判定は `rule.doubleYakuman` を参照する
- #113(【設計案】・採否は着手時に決定): 採用する場合、14項目・`RULE_STORAGE_VERSION = 2` を前提にする

## 9. 実挙動未確認の箇所

- なし(ローカル役はスイッチのままで画面構成が現行と同じため、375px の追加実測は不要。AC-9 (4) で確認する)

## 10. 外部事実の確認記録

外部パッケージ・外部コマンドの新規利用はない。リポジトリ内の参照調査として以下を実行した。

- `gh issue view 196` → 範囲・確定事項を取得
- `grep -rln "localYaku\|kokushi13\|RULE_STORAGE_VERSION\|suankoTankiDoubleYakuman" src wasm docs/mahjong-rules.md` → 影響ファイル34件(本書5章・6章に反映)
- 5.6 の grep → `wasm/`・`src/engine/` 本体に旧キー参照なし
