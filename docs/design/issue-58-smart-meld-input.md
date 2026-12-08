# Issue #58 D4-1. スマート入力モード(仮称)設計書

- 状態: 改訂3(PR #213 の Codex 指摘 P2 を受け、シートが閉じているときのチップ列の配置を追加。オーナー確定 2026-12-08)
- 設計担当モデル: Claude Opus 5.5(`mj3calc-designer`)
- 対象 Issue: #58(本文は首席が改訂予定。本書はヒアリング確定事項を唯一の要件とする)

## 1. 参照資料と判断の根拠

### 1.1 参照資料

- 統括担当から渡されたヒアリング確定事項(§1.2)
- [docs/requirements.md](../requirements.md) §3.1(副露はポン・明槓・暗槓、加槓は明槓と同一扱い、チーはない、抜き北)・§4(タップ領域 48dp 原則)
- [docs/issues-draft.md](../issues-draft.md) D4-1
- [issue-48](issue-48-meld-north-dora.md)(副露の状態・`canSetMeld`・`MeldKindBar`・確定事項 1・4・25〜33)、[issue-12](issue-12-sanma-north.md)(抜き北)
- 既存コード: `src/core/input.ts`(`Meld`・`instantiateMeld`)、`src/ui/state/hand-rules.ts`(`meldOfKind`・`kindOfMeld`・`canSetMeld`・`maxHandLength`・`usedTiles`・`MAX_MELDS`)、`src/ui/state/app-state.ts`(`appReducer`・`STEPPER_BOUNDS.nuki=[0,4]`・`isNukiEnabled`)、`src/ui/input/MeldKindBar.tsx`、`src/ui/screen/MainScreen.tsx`(シートの中身の出し分け 284〜300 行付近)

### 1.2 ヒアリング確定事項(再検討しない)

| # | 内容 |
| --- | --- |
| H1 | 手牌が満杯になる1枚を入力したとき、可能な発声行為のボタン(ポン・明槓・暗槓・北抜き)を出す。選ぶと手牌の牌が副露(北抜きは抜き北)に移る。複数候補があり得る行為は候補を選ばせる |
| H2 | チーは鳴き種類に追加できる構造上の準備のみ。UI に出さない(requirements §3.1「チーはない」は変更しない) |
| H3 | 発火は手牌が満杯になる1枚を入れたとき。北抜き後は手牌が1枚減るので、次に満杯になったとき再表示 |
| H4 | ポン・明槓は最後に入れた牌を必ず使う。加槓は最後の牌が既存ポンと同じ牌のときのみ出し、入力上は明槓に変える。暗槓・北抜きは手牌中の可能な牌をすべて候補にする |
| H5 | 4枚揃ったときはポン・明槓・暗槓のうち該当するものを並べて出す |
| H6 | 五のポン・槓で赤を含む組と含まない組の両方があり得るときは、赤を含めるかを選ばせる |
| H7 | ボタンは次の操作(牌の追加・削除、別の入力欄への移動など)で消える |
| H8 | 「牌→種類」の入力方式は作らない |
| H9 | 北抜きの上限・牌数整合は既存の判定に従う |
| H10 | (U1)ボタンはボトムシートの外、シート上端と結果バナーの間に MD3 のチップとして置く。シートの高さは変えない |
| H11 | (U2)1段目は行為チップ(ポン・カン・北抜き)。押したとき候補が複数なら2段目で牌(赤の有無を含む)を選ばせる。候補が1つなら押下で確定 |
| H12 | (U3)明槓・暗槓・加槓はまとめて「カン」1つ。2段目の候補は副露カードと同じ積み方の牌の形で区別する。カンの候補が1つなら押下で確定 |
| H13 | (U4)設定画面のテーマ関連設定に「副露スマート入力(仮称)」のオン/オフを追加。初期値オン。既存設定の永続化方式に従う |
| H15 | (R1=案A)2段目の加槓の牌は既存の副露表示どおり4枚表向き(明槓と同じ)。横向き・重ねの描画は作らない |
| H16 | (R2=案B)設定のスイッチは `ThemeSection` の小見出し「牌」の下にそのまま置く(新しい小見出しは立てない) |
| H17 | (オーナー事前承認 2026-12-08)チップが 48dp を満たせない場合のタップ領域の例外を認める。内容は §2.7(高さ・幅・無反応帯・適用範囲)。requirements.md §4 の例外表への追記(Issue #58)を製造の作業範囲に含める |
| H18 | (PR #213 Codex P2、オーナー確定 2026-12-08)シートが閉じている状態でチップを出すべきときは、手牌シートを開かず、画面下の結果バナー(あれば)のすぐ下にチップ列を置く。バナーがなければ画面最下部。シートが開いているときは従来どおりシート上端とバナーの間。チップ列の高さ分バナーを押し上げる。画面最下部ではセーフエリア(`env(safe-area-inset-bottom)`)を確保する。2段目・戻る・確定・消去の挙動はシート開時と同じ |
| H14 | チップ列は将来 #212(立直・和了チップ)で行為を足せる汎用の器として設計する(#212 自体は範囲外) |

### 1.3 実物調査から導いた前提(既存コードの事実)

| # | 事実 | 出典 |
| --- | --- | --- |
| F1 | 手牌の上限は `maxHandLength(melds) = 14 − 3×副露数`。**抜き北は上限に影響しない**(`Input.nuki` は「手牌の枚数に数えない」) | `hand-rules.ts` 110 行、`core/input.ts` 23 行 |
| F2 | 満杯判定は `isHandFull(input)`(`hand.length >= maxHandLength`) | `hand-rules.ts` 136 行 |
| F3 | 副露は `{type:'pon'|'kan', tile, closed?}` の1牌表現。5p/5s の赤の内訳は `instantiateMeld(meld, rule.red)` が決める。ポンは `tile.red` で「赤を最大限含む/最小限含む」の2通り、**槓は常に赤をすべて含む(1通り)** | `core/input.ts` 27〜55 行 |
| F4 | 抜き北は `input.nuki`(0〜4、`STEPPER_BOUNDS.nuki`)、`isNukiEnabled(rule)`(`rule.north !== 'yakuhai'`)のときのみ変更可 | `app-state.ts` 97・119・349 行 |
| F5 | 副露は最大 `MAX_MELDS = 4` | `hand-rules.ts` 14 行 |
| F6 | 手牌への入力は `add-hand-tile`(パレット)、`add-hand-tiles`、`tenkey-commit`(手牌対象。複数枚を一度に追加し得る)。手牌シートを開いている間は追加順のまま末尾に積まれ、整列は対象を離れるとき(`sortHand`) | `app-state.ts` 315・488・562 行 |
| F7 | core の `Meld` にチーの型はない。チーを実計算に入れるには core(`input.ts`・符計算・役判定)の改修が要る | `core/input.ts` 4〜15 行 |

F1 より、確定事項 H2/H3 の「満杯」は既存の `isHandFull` そのものとする(抜き北で上限は変わらず、北抜きで手牌が1枚減るので次の1枚で再び満杯になる)。行為後の手牌枚数は次のとおり整合する(m=副露数):

| 行為 | 手牌の増減 | 行為後の手牌 / 上限 | 次の発火 |
| --- | --- | --- | --- |
| ポン | −3、副露+1 | 11−3m / 11−3m(満杯のまま) | 新たな入力がないので出ない(打牌=牌の削除で減り、次の満杯で再発火) |
| 明槓・暗槓 | −4、副露+1 | 10−3m / 11−3m | 嶺上牌の1枚で満杯→再発火 |
| 加槓(→明槓) | −1、副露数不変 | 13−3m / 14−3m | 同上 |
| 北抜き | −1、nuki+1 | 13−3m / 14−3m | 同上(H3) |

### 1.4 設計担当の判断(【設計案】。些末な実装判断を含む)

| # | 判断 | 根拠 |
| --- | --- | --- |
| A1 | 候補の列挙は純粋関数 `enumerateCallCandidates(state)` に集約し、UI・reducer の双方がこれを使う。reducer は受け取った候補が列挙結果に含まれるときだけ適用する | 表示と適用の判定を1か所にし、古い候補の誤適用を防ぐ |
| A2 | 「赤を含めるか」は**ポンの `tile.red` の2通り**として列挙する。槓は F3 により赤の選択肢が存在しないので選ばせない | H6 は「両方があり得るとき」。槓は表現上1通りしかない |
| A3 | 候補の成立条件は「`instantiateMeld` の展開牌(赤の区別込み)が手牌の部分多重集合であること」で統一する。ポン・明槓はさらに「展開牌に最後の牌(赤の区別込み)が含まれること」 | 赤の内訳を含めて実際に手牌から移せる組だけを出せる。H4 の「最後の牌を必ず使う」を赤の区別まで含めて満たす |
| A4 | 発火の「最後に入れた牌」は、発火した操作の直後の `hand[hand.length − 1]` とする(テンキーで複数枚を一度に確定して満杯になった場合も、追加後の末尾の1枚) | F6。追加順のまま末尾に積まれるため、末尾=最後に入れた牌 |
| A5 | 表示状態は `AppState.callPrompt: CallPrompt \| null` で持つ(`{ stage: null }`=1段目、`{ stage: 'pon'\|'kan' }`=2段目)。候補は毎回 state から計算する | 表示中は手牌が変わらない(H7 で変化すると消える)ので、最後の牌を別に保持する必要がない |
| A6 | `callPrompt` は、発火操作・`apply-call`・`open-call-stage`・`close-call-stage` 以外の**すべてのアクション**で `null` に戻す(`appReducer` の外側でラップ) | H7 の「次の操作」を漏れなく扱う最も単純な規則。対象外の操作を個別列挙すると漏れる |
| A7 | 発火時に候補0件、または設定 `smartMeldInput` がオフなら `callPrompt` は `null` のまま | 空のバーを出さない |
| A8 | 行為を適用してもシートは閉じず、対象は手牌のまま。`callPrompt=null` | 続けて嶺上牌・打牌を入力できる |
| A9 | 手牌から外す牌: 最後の牌を使う行為(ポン・明槓・加槓)は末尾の1枚を先に外し、残りは赤の区別込みで一致する牌を末尾側から外す。暗槓・北抜きは一致する牌を末尾側から外す | 和了牌=手牌の最後の牌(requirements §3.1)の位置関係を、使わない牌について崩さない |
| A10 | チーの準備は UI 層の型と列挙表に限る。`CallKind` に `'chi'` を含め、その列挙関数は常に `[]` を返し、表示順の配列 `VISIBLE_CALL_KINDS` に含めない。core の `Meld` は変更しない | H2。F7 によりチーの実計算は core 改修が要るため、本 Issue では UI 側の拡張点だけ用意する |

| A11 | 設定 `smartMeldInput` は既存の `AppSettings`(`src/ui/theme/theme-config.ts`、キー `mj3calc.settings`、`version: 1`)に項目を足す。**version は上げない**。欠落・不正値は既定値 `true` に落とす(既存の `restoreAppSettings` は項目ごとに既定値へ落とす方式) | version を上げると既存利用者のテーマ設定が既定に戻る。項目ごとの復元なので追加は後方互換 |
| A12 | チップ列は汎用部品 `ActionChipBar`(`src/ui/expressive/`)とし、内容(行為・2段目の候補)を知らない。行為の定義は呼び出し側の「行為提供元」配列から組み立てる | H14。#212 で立直・和了の提供元を足すだけで済む |
| A13 | シートが開いているときは、チップ列を `BottomSheet` の任意 `accessory` スロットに描画し、シート本体の上端の外側(`bottom: 100%`)に絶対配置する(fbfb28c で実装済み。`--sheet-height` はシート+accessory の高さ)。**シートが閉じているときは、新設の画面下ドック `BottomDock` に描画する**(H18。§2.6「配置」)。どちらの場合も `ActionChipBar` 自体は配置を知らない | 器(ActionChipBar)と置き場(accessory/ドック)を分けると、#212 も同じ器を両方の置き場で使える |
| A14 | 2段目は1段目のチップ列を置き換えて表示し、先頭に「戻る」チップ(1段目へ)を置く | チップ列の高さを1行分に保つ。戻る手段がないと誤タップで行為を変えられない |

## 2. 設計

### 2.1 モジュール構成

| ファイル | 変更 |
| --- | --- |
| `src/ui/state/call-candidates.ts`(新規) | 型 `CallKind`・`CallCandidate`、`enumerateCallCandidates`、`applyCallCandidate`、`groupCallCandidates`、`VISIBLE_CALL_KINDS` |
| `src/ui/state/call-candidates.test.ts`(新規) | §3 の論理テスト |
| `src/ui/state/app-state.ts` | `AppState.callPrompt`、アクション `apply-call`・`open-call-stage`・`close-call-stage`、発火・解除 |
| `src/ui/state/index.ts` | 新規 API の再エクスポート |
| `src/ui/expressive/ActionChipBar.tsx`・`action-chip-bar.css`(新規)、`expressive/index.ts` | 汎用チップ列(内容を知らない) |
| `src/ui/expressive/BottomSheet.tsx`・`bottom-sheet.css` | 任意 prop `accessory?: ReactNode` を追加(未指定時の描画は従来と同一) |
| `src/ui/expressive/BottomDock.tsx`・`bottom-dock.css`(新規)・`expressive/index.ts` | シート閉時の画面下ドック(§2.6 配置)。`--bottom-dock-height` を書く |
| `src/ui/screen/main-screen.css`・`use-sheet-height.ts`・`MainScreen.tsx` | バナー押し上げを `--sheet-height` + `--bottom-dock-height` に揃える。`BottomDock` に `CallChips` を置く |
| `src/ui/input/call-actions.ts` | `buildCallChips` の対象条件を「`inputFocus` が null または手牌」に変更 |
| `src/ui/input/call-actions.ts`(新規)・`CallChips.tsx`(新規) | 副露の行為提供元(候補→チップ定義への変換)と、`ActionChipBar` への接続 |
| `src/ui/screen/MainScreen.tsx` | `BottomSheet` の `accessory` に `CallChips` を渡す |
| `src/ui/theme/theme-config.ts` | `AppSettings.smartMeldInput: boolean`(既定 `true`)、復元・保存 |
| `src/ui/settings/ThemeSection.tsx` | 「副露スマート入力」のオン/オフ(`Switch` ラッパー) |
| `docs/requirements.md` | §4 の例外表にチップ列の行を追加、更新日行に追記(§2.7) |
| `src/ui/input/TilePalette.tsx`・`Tenkey.tsx`・`use-tenkey-keyboard.ts` | 発火アクションに `smartCall` を載せる(§2.6 の経路表) |

`src/core/` は変更しない。

### 2.2 型・関数シグネチャ(`call-candidates.ts`)

```ts
export type CallKind = 'pon' | 'minkan' | 'kakan' | 'ankan' | 'nuki' | 'chi';

export type CallCandidate =
  | { kind: 'pon'; tile: Tile }          // 5p/5s は red で赤の内訳を表す
  | { kind: 'minkan'; tile: Tile }
  | { kind: 'kakan'; meldIndex: number; tile: Tile } // tile = 既存ポンの牌
  | { kind: 'ankan'; tile: Tile }
  | { kind: 'nuki' };
// chi は候補型に含めない(列挙関数が [] を返す。実装時に追加)

/** 列挙順。chi を含めない(H2) */
export const VISIBLE_CALL_KINDS: readonly CallKind[] =
  ['pon', 'minkan', 'kakan', 'ankan', 'nuki'];

/** UI の行為グループ(H11・H12)。minkan・kakan・ankan → 'kan' */
export type CallGroup = 'pon' | 'kan' | 'nuki';
export const groupOfCall = (c: CallCandidate): CallGroup;
export const groupCallCandidates = (
  cs: CallCandidate[]
): { group: CallGroup; candidates: CallCandidate[] }[]; // 'pon','kan','nuki' の順。0件のグループは含めない

export const enumerateCallCandidates = (
  state: Pick<AppState, 'input' | 'rule'>
): CallCandidate[];

/** 候補を適用した input(成立しなければ null) */
export const applyCallCandidate = (
  state: Pick<AppState, 'input' | 'rule'>,
  c: CallCandidate
): AppInput | null;

/** 2段目に描く牌の並び。副露カードと同じ meldTiles(MeldArea.tsx)を使う */
export const candidateDisplayMeld = (c: CallCandidate): Meld | null; // nuki は null
```

内部は `Record<CallKind, 列挙関数>` の表とし、`chi` は `() => []`。同種内は牌順(`sortHand` と同じ比較)、ポンの赤違いは赤なし→赤ありの順。

### 2.3 列挙規則

前提: `isHandFull(input)` が偽、または手牌が空なら `[]`。`last = hand[hand.length−1]`。「同種」は `type` と `n` が等しいこと。「⊆手牌」は赤の区別込みの多重集合包含(A3)。

| 種類 | 条件 | 候補 |
| --- | --- | --- |
| pon | `melds.length < MAX_MELDS`。`red ∈ {false,true}`(5p/5s のときだけ両方、それ以外は `last` のみ)で `m={type:'pon', tile:{...last, red}}`、`instantiateMeld(m)` ⊆ 手牌 かつ 展開牌に `last` と完全一致する牌を含む | 成立したものすべて(赤違い2件=H6) |
| minkan | `melds.length < MAX_MELDS`。`{type:'kan', tile:代表牌, closed:false}` の展開牌 ⊆ 手牌 かつ `last` を含む | 0〜1件 |
| kakan | `melds[i].type==='pon'` かつ `melds[i].tile` と `last` が同種の i があり、手牌から `last` を1枚除いた状態で `canSetMeld(state', i, {type:'kan', tile: melds[i].tile, closed:false})` が真 | 0〜1件 |
| ankan | `melds.length < MAX_MELDS`。手牌に同種4枚の各種類で `{type:'kan', closed:true}` の展開牌 ⊆ 手牌 | 種類ごとに1件 |
| nuki | `isNukiEnabled(rule)` かつ `nuki < STEPPER_BOUNDS.nuki[1]` かつ 手牌に北 | 0〜1件 |

槓の代表牌は `red:false`(F3 により槓の展開は代表牌の赤に依らない)。

### 2.4 適用規則(`applyCallCandidate`)

| 種類 | input の変化 |
| --- | --- |
| pon / minkan / ankan | 展開牌を手牌から外す(A9)。`melds` 末尾に `{type:'pon', tile}` / `{type:'kan', tile, closed:false}` / `{type:'kan', tile, closed:true}` |
| kakan | 手牌の末尾1枚を外し、`melds[meldIndex]` を `{type:'kan', tile: 既存ポンの tile, closed:false}` に置き換える(位置不変) |
| nuki | 手牌の北を末尾側から1枚外し、`nuki + 1` |

適用前に列挙結果と `kind`・`tile`(赤込み)・`meldIndex` が一致することを確かめ、不一致なら `null`。

### 2.5 状態・アクション(`app-state.ts`)

```ts
export type CallPrompt = { stage: CallGroup | null }; // null=1段目
// AppState: callPrompt: CallPrompt | null(初期値 null、永続化しない)
// AppAction:
//   | { type: 'apply-call'; candidate: CallCandidate }
//   | { type: 'open-call-stage'; group: CallGroup }
//   | { type: 'close-call-stage' }
```

- 設定の参照: reducer は `AppSettings` を持たないため、発火アクション(`add-hand-tile`・`add-hand-tiles`・`tenkey-commit`)に任意フィールド `smartCall?: boolean` を足し、UI 側が設定値を載せて dispatch する。未指定は `false`(テスト・既存呼び出しの互換)。
- 発火: 上記アクションで `smartCall===true` かつ 処理前 `isHandFull` 偽・処理後 真、かつ 候補1件以上、**かつ `inputFocus` が `null` または `{type:'hand'}`** → `callPrompt={stage:null}`。`inputFocus` がドラ・裏ドラ・副露・状況のシートを開いている間に P4(結果欄のツモ)で満杯になった場合は立てない(チップの置き場が無いため。【確定】オーナー確定 2026-12-08)。
- `open-call-stage`: `callPrompt!==null` かつ そのグループの候補が2件以上のとき `{stage: group}`。1件以下なら state 不変(1件はチップ押下で UI が直接 `apply-call` を送る)。
- `close-call-stage`: `{stage:null}` に戻す。
- `apply-call`: `applyCallCandidate` が `null` なら state 不変。成功時は `input` 差し替え、`callPrompt=null`・`tenkeyBuffer=''`、`inputFocus` は不変。
- 解除: 上記以外のすべてのアクション後に `callPrompt=null`。既に `null` なら state の参照を変えない。`set-random-hand` は発火しない。

### 2.6 UI

**汎用チップ列 `ActionChipBar`(H14)**

```ts
export interface ActionChip {
  id: string;
  label: string;           // 表示文言(2段目の牌候補は空文字可)
  'aria-label': string;
  content?: ReactNode;     // 文言の代わり・横に描く中身(牌の並び等)
  onClick: () => void;
}
export interface ActionChipBarProps { 'aria-label': string; chips: readonly ActionChip[] }
```

- 既存ラッパー `AssistChip`(`src/ui/md/Chip.tsx`)を使い、`ChipSet` に横1行で並べる。収まらない場合は横スクロール(`overflow-x: auto`)。折り返さない(高さを1行に保つ)。
- チップ高さは MD3 の見た目 32dp。タップ領域はまず上下を拡張して 48dp を目指し、満たせない場合は §2.7 の例外による。色・形状はトークンのみ(06号)。背景は `--md-sys-color-surface-container-high` 等のトークン。
- `chips` が空なら何も描画しない。

**副露の行為提供元(`call-actions.ts`)**

- `buildCallChips(state, dispatch): ActionChip[]`。`callPrompt===null`、または `inputFocus` が `null`・`{type:'hand'}` のどちらでもないなら `[]`。**シートが閉じている(`inputFocus===null`)ときの対象は手牌とみなす**(callPrompt は手牌への入力でしか立たないため)。
- 1段目(`stage===null`): `groupCallCandidates` の各グループを1チップ。文言「ポン」「カン」「北抜き」。押下時、候補1件なら `apply-call`、2件以上なら `open-call-stage`。
- 2段目(`stage===g`): 先頭に「戻る」チップ(`close-call-stage`)、続いてグループ g の候補ごとに1チップ。中身は `candidateDisplayMeld` を `MeldArea.tsx` の `meldTiles` で展開した牌の並び(暗槓は両端が裏、明槓・加槓は4枚表、ポンは3枚。赤は牌画像で区別)を幅 20dp 程度の牌で描く。`aria-label` は「ポン 五筒 赤あり」「暗槓 一筒」「明槓 一筒」「加槓 一筒」のように種類を言い分ける(見た目はカンでも読み上げで区別できるようにする)。
- 将来 #212 は、同じ形の提供元を足して配列を連結する(本 Issue では提供元は副露の1つだけ)。

**配置(H10・H18)**:

| 状態 | 置き場 | 実装 |
| --- | --- | --- |
| シートが開いている(手牌) | シート本体の上端の外側(シート上端と結果バナーの間) | 従来どおり `<BottomSheet accessory={<CallChips />}>`(fbfb28c 実装済み。変更しない) |
| シートが閉じている | 画面最下部のドック。結果バナーがあればそのすぐ下 | 新設 `BottomDock`(`src/ui/expressive/BottomDock.tsx`・`bottom-dock.css`)。`MainScreen` で `<BottomDock>{sheetOpen ? null : <CallChips />}</BottomDock>` |

`BottomDock` の仕様:
- 汎用の置き場(中身を知らない)。`position: fixed; bottom: 0; inset-inline: 0`、横幅は `BottomSheet` と同じ最大幅・中央寄せ。下余白 `padding-bottom: env(safe-area-inset-bottom, 0px)` でセーフエリアを確保する。背景はトークン(`--md-sys-color-surface-container` 等)。
- 中身が空(`CallChips` が `[]` を返し `ActionChipBar` が何も描かない)のときは高さ 0 で、セーフエリアの余白も付けない(中身がある時だけ `padding-bottom` を付ける。`:has(> *)` か、子の有無で付けるクラスで切り替える)。
- 自身の高さを ResizeObserver で測り、ルート要素の CSS 変数 `--bottom-dock-height`(既定 `0px`)に書く。アンマウント時は `0px` に戻す。
- `BottomSheet` が書く `--sheet-height` とは別の変数にする(シートの effect が閉時に `0px` を書くため、同じ変数を共有すると上書きし合う)。シートが開いている間はドックの中身が空なので、両者が同時に非 0 になることはない。

バナーの押し上げ: 現在 `--sheet-height` を使う箇所を「`--sheet-height` + `--bottom-dock-height`」に揃える。
- `src/ui/screen/main-screen.css` の `.result-banner--attached`(531 行付近)の `bottom`、下部スペーサー(567 行付近)の `height`、160 行付近の `calc(var(--sheet-height) + …)`。
- `src/ui/screen/use-sheet-height.ts` の `getSheetHeight` は両変数の和を返す(関数名は据え置いてよい)。これにより `ResultBanner` の `isAttached`(`sheetHeight > 0`)がドック表示時も真になり、バナーはドックの上端 + `--result-banner-gap` に付く。
- ドックが空のときは従来の `.result-banner--bottom`(`bottom: max(gap, env(safe-area-inset-bottom))`)のまま。

挙動(H18): 2段目への切替・戻る・確定(`apply-call`)・消去(H7 の規則。`open-sheet` を含む任意の操作で消える)は置き場によらず同じ。`apply-call` は `inputFocus` を変えないので、シートが閉じたまま適用され、チップ列が消えてバナーは元の位置に戻る。

**設定(H13・H16)**: `ThemeSection` の小見出し「牌」の下(牌のテーマ選択の後)に、ラベル「副露スマート入力」の `Switch`。変更で `updateAppSettings` により保存。`MainScreen` は設定値を発火アクションの `smartCall` に載せる。

**`smartCall` を載せる dispatch 経路(全数。`grep -rn "'add-hand-tile'\|'add-hand-tiles'\|'tenkey-commit'" src/ui` の非テスト・reducer 以外の結果)**

| 経路 | 場所 |
| --- | --- |
| P1 パレットの牌キー | `src/ui/input/TilePalette.tsx` 82 行(`add-hand-tile`) |
| P2 画面上のテンキーの確定キー(m/p/s/z) | `src/ui/input/Tenkey.tsx` 43・56・69・82 行(`tenkey-commit`) |
| P3 物理キーボードの確定 | `src/ui/input/use-tenkey-keyboard.ts` 37 行(`tenkey-commit`) |
| P4 結果欄の牌タップ(ツモ) | `src/ui/screen/MainScreen.tsx` 100 行(`add-hand-tile`) |

`add-hand-tiles` は現時点で UI からの dispatch 元が無い(reducer 内のみ)。製造で経路が増えた場合も同様に載せる。設定値の取得は各経路で共通のフック(例: `useSmartCallFlag()`)に寄せ、経路ごとに重複実装しない。

### 2.7 タップ領域の例外(H17)

チップのタップ領域が 48dp を満たせない場合に限り、次を適用する。

| 項目 | 内容 |
| --- | --- |
| 高さ | 見た目と同じ 32dp を最低とする(縦は拡張できる範囲で拡張し、48dp を目標とする) |
| 幅 | 内容に合わせる。最低 48dp |
| 隣接間隔 | 8dp 以上を維持する(例外にしない) |
| 無反応帯 | 置かない(チップ列はシートの外にあり、上下に別のタップ対象が接しないため) |
| 適用範囲 | ボトムシート上端外側のチップ列(`ActionChipBar`)のチップに限る。他の入力欄・チップには広げない |
| 根拠 | 32dp は WCAG 2.2 の AA(24px)を満たし、AAA(44px)は満たさない |

製造は `docs/requirements.md` §4 の例外表に次の1行を追加し、更新日行に「Issue #58 で§4 にチップ列のタップ領域の例外を追加」を追記する。

> | ボトムシート上端外側のチップ列(副露スマート入力等)のチップ | 高さ 32dp 以上(目標 48dp)・幅は内容に合わせ最低 48dp | 8dp 以上を維持 | WCAG 2.2 AA(24px)を満たし AAA(44px)は満たさない。無反応帯は置かない。チップ列のみに適用し他の入力欄には広げない | #58 |

## 3. 受け入れ条件

前提: `npm run lint` / `npm run typecheck` / `npm run format:check` / `npm test` がすべて成功。テストは `call-candidates.test.ts`(論理)・`app-state.test.ts`(状態)・`ActionChipBar.test.tsx`・`CallChips.test.tsx`(UI)・`theme-config.test.ts`・`ThemeSection.test.tsx`(設定)に置く。牌の記法は `1p` 等、`0p`=赤五筒。ルールは特記なき限り赤 `p:1,s:1`・北は抜きドラ。状態テストの発火アクションは `smartCall:true` を付ける。

| # | 条件 | 実行と合格基準 |
| --- | --- | --- |
| C1 | ポン | 手牌 13 枚(`1p1p` を含む)に `1p` を `add-hand-tile` → `callPrompt` が `{stage:null}`、候補が `[{kind:'pon', tile:1p}]` のみ。`apply-call` 後、手牌 11 枚(`1p` 0枚)、`melds` 末尾 `{type:'pon', tile:1p}`、`callPrompt===null`、`inputFocus` は手牌 |
| C2 | 最後の牌を使わないポンは出ない | 手牌に `1p1p1p`、最後が `2p` で満杯 → 候補に pon/minkan が無い |
| C3 | 4枚(H5) | 手牌に `1s1s1s`、最後に `1s` で満杯 → 候補の種類が順に `pon`・`minkan`・`ankan`。`groupCallCandidates` が `pon`(1件)・`kan`(2件)。明槓の適用後、手牌 10 枚・上限 11 |
| C4 | 暗槓は最後の牌に限らない | `9s`4枚・`1p`4枚を含み最後が `5s` で満杯 → ankan 候補が `1p`・`9s` の2件 |
| C5 | 加槓 | `melds=[{pon,1p}]`、手牌 10 枚から `1p` を入れて満杯 → 候補に `kakan`(meldIndex 0)、グループは `kan`。適用後 `melds[0]` が `{type:'kan', tile:1p, closed:false}`、手牌 10 枚 |
| C6 | 赤の選択(H6) | (a) 手牌に `0p5p5p`、最後に `5p` で満杯 → pon 候補2件(`red:false`・`red:true`)。`red:false` 適用後は `0p` が1枚残り、`red:true` 適用後は `5p` が1枚残る。(b) 手牌に `0p5p`、最後に `5p` → pon 候補は `red:true` の1件 |
| C7 | 槓は赤を選ばせない | C6(a) の状況で minkan・ankan 候補は各1件 |
| C8 | 北抜き | 手牌に北があり満杯 → `nuki` 候補。適用後 `nuki`+1・手牌−1。続けて1枚入れて満杯 → 再び `callPrompt!==null`(H3) |
| C9 | 北抜きの上限・ルール(H9) | `nuki===4`、また `rule.north==='yakuhai'` のとき `nuki` 候補が無い |
| C10 | 副露上限 | `melds.length===4`(手牌2枚で満杯)→ pon/minkan/ankan が無い |
| C11 | 満杯でない入力では出ない | 手牌 12→13 枚 → `callPrompt===null` |
| C12 | テンキー | 手牌 11 枚にテンキーで3枚確定して満杯 → 末尾の牌を最後の牌として判定され `callPrompt!==null` |
| C13 | ランダム入力・設定オフでは出ない | `set-random-hand` 後 `callPrompt===null`。C1 と同じ操作を `smartCall:false`(および未指定)で行うと `callPrompt===null` |
| C14 | 次の操作で消える(H7) | `callPrompt!==null`(1段目と2段目の両方)から `remove-last-hand-tile`・`remove-hand-tile`・`open-sheet`(ドラ)・`close-sheet`・`set-sheet-mode`・`step`(nuki) をそれぞれ dispatch → `callPrompt===null` |
| C15 | 段の遷移 | C3 の状況で `open-call-stage`(kan)→ `{stage:'kan'}`。`close-call-stage` → `{stage:null}`。`open-call-stage`(pon)(1件)→ state 参照不変 |
| C16 | 不正な候補は無視 | 列挙に無い候補で `apply-call` → state 参照不変 |
| C17 | チー非表示(H2) | 順子を含む手牌で `enumerateCallCandidates` に `kind==='chi'` が無い。`VISIBLE_CALL_KINDS` に `'chi'` が無い。`grep -rn "チー" src/ui --include=*.tsx \| grep -v "\.test\.tsx"` が 0 件(テストファイル自身は除外) |
| C18 | 1段目のチップ | `CallChips.test.tsx`: C3 の状況でチップが「ポン」「カン」の2個(この順)。「ポン」押下で `apply-call`(pon)が dispatch され、「カン」押下で `open-call-stage`(kan)が dispatch される。北のみ成立時は「北抜き」1個で押下が `apply-call`(nuki)。`callPrompt===null` または対象がドラのときチップ0個 |
| C19 | 2段目のチップ | `{stage:'kan'}`(C3)で、先頭が「戻る」、続く2チップの `aria-label` が「明槓 一索」「暗槓 一索」。暗槓チップ内の牌の並びが `meldTiles` と同じく両端が裏(裏牌の要素が先頭と末尾)、明槓チップは裏牌0。`{stage:'pon'}`(C6a)の2チップは `aria-label` に「赤なし」「赤あり」を含む |
| C20 | 汎用性(H14) | `ActionChipBar.test.tsx`: 副露と無関係の任意の `chips`(例: id `x`・`y`)を渡すと2個描画され、押下で各 `onClick` が呼ばれる。`src/ui/expressive/ActionChipBar.tsx` が `../state` を import していない(`grep -n "state" src/ui/expressive/ActionChipBar.tsx` で import 行が 0 件) |
| C21 | 配置(シート開)・寸法 | 内蔵ブラウザ 375×812 で手牌シートを開き C3 の状況を作る。(a) チップ列の下端 ≤ シート本体の上端(`getBoundingClientRect`)、かつチップ列の上端 ≥ 結果バナーの下端。(b) シート本体の高さがチップ表示の前後で同じ(差 0px)。(c) 各チップのタップ領域の高さ ≥ 32(48 未満の場合は §2.7 の例外の適用として記録)、幅 ≥ 48、隣接間隔 ≥ 8。本番ビルド(`vite preview`)でも (a)〜(c) を確認 |
| C21b | 配置(シート閉・バナーあり)(H18) | 375×812 で手牌 13 枚(結果バナーが出る状態)を作りシートを閉じ、結果欄の牌タップ(P4)で C3 相当の満杯にする。(a) シートは閉じたまま(`inputFocus===null`、`.bottom-sheet--open` が無い)。(b) チップ列(ドック内)が表示され、チップ列の上端 ≥ 結果バナーの下端、かつ バナー下端とチップ列上端の差 ≤ 12px(`--result-banner-gap` 8px 程度)。(c) バナーの下端がチップ表示前より、ドックの高さ分だけ上がっている(差 = ドック高さ ± 1px)。(d) ドックの下端 = ビューポート下端(± 1px)、かつドックの計算済み `padding-bottom` が `env(safe-area-inset-bottom)` と一致する(内蔵ブラウザでは 0px。iOS 実機での非 0 の確認はオーナーの実機確認に回す)。(e) C21(c) と同じ寸法条件。本番ビルドでも確認 |
| C21c | 配置(シート閉・バナーなし)(H18) | 結果バナーが出ない状態(例: バナーを生じない手牌構成。作れない場合は `ResultBanner` を非表示にした `MainScreen` のテスト描画)でシートを閉じたままチップを出す → チップ列がビューポート最下部(ドック下端 = ビューポート下端 ± 1px)に表示され、セーフエリアの余白が付く。作れない場合は単体テスト(`BottomDock.test.tsx`)で、中身ありのとき `bottom-dock` に余白用のクラス(または `padding-bottom` に `safe-area-inset-bottom` を含む指定)が付き、中身なしのとき付かないことを確認する |
| C21d | シート閉時の挙動(H18) | `CallChips.test.tsx`: `inputFocus===null`・`callPrompt={stage:null}`(C3)でチップ「ポン」「カン」が描画され、「カン」押下で `open-call-stage`、2段目で「戻る」押下で `close-call-stage`、候補押下で `apply-call` が dispatch される(シート開時の C18・C19 と同じ結果)。`inputFocus={type:'dora'}` ではチップ 0 個。状態テスト: シート閉で P4 相当の `add-hand-tile`(`smartCall:true`)で満杯 → `callPrompt!==null` かつ `inputFocus===null` のまま。その後 `open-sheet`(手牌)で `callPrompt===null`。`inputFocus={type:'dora'}` で同じ操作をすると `callPrompt===null` |
| C21e | ドックの高さ変数 | `BottomDock.test.tsx`: 中身ありで `--bottom-dock-height` が 0px より大きくなり、中身が空になる・アンマウントで `0px` に戻る。`getSheetHeight()` が `--sheet-height` と `--bottom-dock-height` の和を返す(`use-sheet-height` のテスト)。シートを開閉しても `--bottom-dock-height` が `BottomSheet` に上書きされない |
| C22 | `BottomSheet` の回帰なし | `accessory` 未指定のとき、既存の `BottomSheet` のテストとシート関連の既存受け入れテストがすべて成功 |
| C23 | 設定 | `restoreAppSettings(null).smartMeldInput===true`。`smartMeldInput` 欠落の version 1 の保存値(theme='dark' 等)を復元すると theme は保持され `smartMeldInput===true`。不正値(文字列)は `true`。`false` を保存→復元で `false`。`ThemeSection` に「副露スマート入力」のスイッチがあり、切り替えで保存される |
| C26 | 全経路で `smartCall` が渡る | 経路 P1〜P4 それぞれについて、設定オン(既定)で手牌13枚の状態から当該経路で満杯にする1枚(または確定)を入れ、dispatch されたアクションに `smartCall:true` が含まれること、かつ C1 相当の状況でチップが描画されることをテストで確認する(P1: `TilePalette` の牌キーのクリック、P2: `Tenkey` の確定キーのクリック、P3: `useTenkeyKeyboard` に物理キー(数字→確定キー)を送る、P4: **シートを閉じた状態(`inputFocus===null`)**で結果欄の牌タップ(`tileActions.tsumo`)。P4 ではチップが `BottomDock` 内に描画されることまで確認する)。設定オフでは同じ4経路で `smartCall:false` が渡りチップが出ないこと |
| C27 | 設定の置き場所(H16) | `ThemeSection` の見出しが従来どおり「テーマ」「牌」の2つのまま(I112 のテストが成功)で、「副露スマート入力」のスイッチが「牌」の見出しの後(牌のテーマの選択肢より後)の DOM 順にある |
| C28 | requirements の例外追記(H17) | `docs/requirements.md` §4 の例外表に `#58` を根拠 Issue とするチップ列の行があり、内容が §2.7 の表と一致。更新日行に Issue #58 の追記がある |
| C29 | 加槓の牌の形(H15) | C5 の状況で2段目(または1段目で候補1件なら候補表示用の `candidateDisplayMeld`+`meldTiles`)の加槓の牌が4枚表向き(裏牌0)。横向き用のクラス・回転指定が無い |
| C24 | 色トークン | `src/ui/expressive/action-chip-bar.css` と `bottom-sheet.css` の差分に `#[0-9a-fA-F]{3,8}\b` が 0 件 |
| C25 | 既存の回帰なし | `src/core/` に差分が無い(`git diff --stat main -- src/core` が空) |

## 4. 後続 Issue への引き継ぎ

- #212(立直・和了チップ): `ActionChipBar` と `BottomSheet.accessory` をそのまま使い、行為提供元を追加する。表示状態(`callPrompt`)は副露専用なので、#212 側で別の状態を持つか汎用化するかは #212 の設計で決める。
- チー: core の `Meld` にチー型を足し、符・役・`instantiateMeld`・`usedTiles` を改修したうえで、`chi` の列挙関数と `VISIBLE_CALL_KINDS`・グループを埋める。requirements §3.1 の改訂が前提。
- 槍槓(`HandOptions.chankan`)は加槓を区別しないため連動させない。

## 5. 要確認(オーナー判断が要る点)

なし(R1・R2・タップ領域の例外は H15〜H17 で確定)。

## 6. 外部事実の確認記録

本設計は新規の外部パッケージ・外部コマンドに依存しない。使う既存部品は `src/ui/md/Chip.tsx` の `ChipSet`・`AssistChip`(`grep -n "export" src/ui/md/Chip.tsx` で存在を確認)、`src/ui/md/Switch.tsx`(`ls src/ui/md` で存在を確認)、`MeldArea.tsx` の `meldTiles`(12〜21 行を読んで暗槓の両端裏を確認)、`theme-config.ts` の `AppSettings`・`restoreAppSettings`(17〜27・77〜113 行を読んで項目ごとの既定値復元と `version: 1` を確認)。`AssistChip` のタップ領域を 48dp に広げられるか(Material Web の chip の内部構造)は**未確認**。

## 7. 実挙動未確認の箇所

- `AssistChip` の中に牌の並びを入れたときの高さ・見た目、タップ領域 48dp の確保方法(C21 で実測)。
- `BottomSheet` の外側上端への絶対配置が、シートの開閉アニメーション・結果バナーとの重なりで想定どおりになるか(C21)。
- 2段目でチップが多い場合(暗槓3種+戻る等)の 375px での横スクロールの使い勝手。

- シート閉時のドック表示・バナー押し上げの見た目(C21b・C21c)は未実測。iOS のセーフエリアが非 0 のときの余白は内蔵ブラウザでは確認できない(オーナーの実機確認に回す)。
