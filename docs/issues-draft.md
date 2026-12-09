# Issue化ドラフト(Epic単位)

更新日: 2026-12-09(Epic H に共有まわりの H2-1〜H2-3・H3 を追加。以前の更新: 2026-11-15 Epic H 参照・共有を新設し H1・H2 を登録、G4 ヘルプ画面を追加、v1 の範囲を更新、H1 の本場・供託・点差を H1-1・H1-2 として v2 に切り出す。v1 リリース前の照合で、G1〜G3・F3 と v2 の項目を起案し、D1-1・D4-1・D7 の追記と B3・D4・G1 の記述を実装に合わせる)

[要件](requirements.md)を実装タスクに分けた下書き。Issue を登録したら、見出しを GitHub の Issue へのリンクにする。各 Epic は親 Issue とし、項目は着手時に Sub-Issue として登録する。マイルストーンは Epic ごとに設け(「Epic A: 計算コアの三麻化」など)、親 Issue とその Sub-Issue に付ける。識別番号(A1 など)は Issue 番号とは別で、どの Epic のどの項目かを示すために使う。各項目の未決事項は、着手前のヒアリングで決める。

**Version 1 の範囲**: Epic A〜E・G・H(H1-1・H1-2 を除く)。Epic F はフェーズ1(F1・F1-1・F1-2)のみ v1 に含める(旧 F2 は F1 に統合)。v1 に含めない起案済みの Issue: [#58](https://github.com/BlueKurage119/mj-3player-calc/issues/58)・[#85](https://github.com/BlueKurage119/mj-3player-calc/issues/85)・[#105](https://github.com/BlueKurage119/mj-3player-calc/issues/105)・[#106](https://github.com/BlueKurage119/mj-3player-calc/issues/106)(オーナー判断 2026-11-15)。[#92](https://github.com/BlueKurage119/mj-3player-calc/issues/92)は後回し。

**v2 以降の項目**: F3、[牌画像のダークテーマ](https://github.com/BlueKurage119/mj-3player-calc/issues/112)、[利用者プリセットの名前付き保存](https://github.com/BlueKurage119/mj-3player-calc/issues/113)。

**起案しない項目**(オーナー判断 2026-11-15): 立直なしのときの裏ドラ欄の無効表示(#96 の範囲外)、振聴の表示(F1 の範囲外)、ランダム入力での状況役と副露・抜き北の連動した正規化(#95 の範囲外)。

## Epic 0: 基盤(初回 push 前に main で実施。Issue 化しない)

- 計算コア・手牌分解器の取り込み、React + Vite + PWA の雛形(済)
- ハーネス(CLAUDE.md・AGENTS.md・業務標準・指導文書・サブエージェント定義)の移植(済)
- Biome・型検査・テストのスクリプトと GitHub Actions の CI(済)
- 要件・ライセンス方針・この下書き(済)

## 初回 push 直後に整備するもの(Issue 化しない)

- 業務標準 06(UI・MD3 Expressive)と 07(麻雀ルール・点数計算)、麻雀ルール仕様(済)

## [Epic A: 計算コアの三麻化](https://github.com/BlueKurage119/mj-3player-calc/issues/2)

- **[A1. 点数計算のゴールデンテスト整備](https://github.com/BlueKurage119/mj-3player-calc/issues/9)**
  改修前の挙動を固定する。出典付きの牌姿と期待値(役・翻・符・点数)。以降の改修の安全網。
- **[A2. 三麻の牌構成](https://github.com/BlueKurage119/mj-3player-calc/issues/10)**
  2m〜8m の除外(入力の検証、`shantenTiles`・`chitoitsuShantenTiles` の有効牌)、残り枚数の計算、ドラ表示牌の 1m⇔9m。
- **[A3. 三麻の卓情報](https://github.com/BlueKurage119/mj-3player-calc/issues/11)**
  自風を東南西に限る。親子の判定。本場の1本場あたりの点数を設定値にする。
- **[A4. 北の扱い](https://github.com/BlueKurage119/mj-3player-calc/issues/12)**
  抜きドラ(抜いた枚数×1翻、手牌の枚数に数えない)と共通役牌(刻子・槓子で1翻、雀頭の符)。
- **[A5. 支払い計算(ツモ損3方式)](https://github.com/BlueKurage119/mj-3player-calc/issues/13)**
  ツモ損あり／北家分折半／ロン打点折半。親・子それぞれのツモとロン。未決: 端数処理。
- **[A6. ローカル役とオープンリーチ](https://github.com/BlueKurage119/mj-3player-calc/issues/14)**
  [麻雀ルール仕様](mahjong-rules.md)§4.2 の役。牌姿で判定できる役から実装する。一括でオン・オフする。八連荘は実装しない。未決: 各役の定義の出典、状況の入力が要る役(燕返し・槓振り・人和・石の上にも三年)の入力方法。

## [Epic B: ルール設定](https://github.com/BlueKurage119/mj-3player-calc/issues/3)

計算コアと保存までを担当し、UI は後続の Epic が実装する。完了時点で、CUI アプリに接続すれば支払いまで含めた必要な計算ができる状態を目指す。B1〜B4 の着手条件は、オーナーから雀魂・麻雀一番街(三麻)の段位戦・大会戦・友人戦で可変な項目と設定値・範囲をまとめたスプレッドシートが支給されていること。

- **[B1. ルール項目の拡張](https://github.com/BlueKurage119/mj-3player-calc/issues/29)**
  [麻雀ルール仕様](mahjong-rules.md)の「変更可」の項目を `Rule` で表現し、計算コアに反映する(赤ドラ・`red.m` の削除・喰い断・供託・本場など)。連風牌の雀頭の符・役満の複合・各ダブル役満も変更可にする。ルール検査の関数(本場・供託は所定の範囲内かつ200の非負の整数倍)と、UI が参照する項目・選択肢の定義。未決: 本場・供託の範囲、スプレッドシートの内容の仕様への反映。
- **[B2. ルールの保存と版管理](https://github.com/BlueKurage119/mj-3player-calc/issues/30)**
  localStorage への版番号付きの保存。欠けた項目の所定値による補完、検査を通らない値は既定ルールに戻す。保存の実装がまだなく旧データが存在しないため、旧形式からの移行は扱わない。
- **[B3. ルールプリセット](https://github.com/BlueKurage119/mj-3player-calc/issues/31)**
  「段位戦ルール」の設定値を定数で持ち(設計で1つに絞った。当初案は「雀魂段位戦」「一番街段位戦」の2つ)、現在のルールがどのプリセットに一致するか(一致しなければカスタム)を判定する。利用者が作ったプリセットの名前付き保存は v2 以降([#113](https://github.com/BlueKurage119/mj-3player-calc/issues/113))。
- **[B4. 計算結果と支払いの接続](https://github.com/BlueKurage119/mj-3player-calc/issues/32)**
  `generateResult` から `calculatePayment` を呼び、ツモ損・本場・供託を含む支払額を返す。B1 で設定にした供託・本場の額を支払額に反映する。検査を通らないときの例外の返し方。B1・B2 に依存する。

## [Epic C: デザイン基盤](https://github.com/BlueKurage119/mj-3player-calc/issues/4)

- **[C1. MD3 テーマ基盤](https://github.com/BlueKurage119/mj-3player-calc/issues/39)**
  `@material/material-color-utilities` によるトークンの生成、ライト・ダーク、色トークンの規約。
- **[C2. Material Web のラッパーと自作コンポーネント](https://github.com/BlueKurage119/mj-3player-calc/issues/40)**
  使える部品はラップ・改造し、Expressive 固有の部品(形状・モーション等)は自作する。部品の一覧はヒアリングで決める。
- **[C3. 牌画像](https://github.com/BlueKurage119/mj-3player-calc/issues/41)**
  FluffyStuff/riichi-mahjong-tiles(CC0)の取り込み。クレジット表示。

## [Epic D: 入力 UI](https://github.com/BlueKurage119/mj-3player-calc/issues/5)

- **[D1. 画面の骨格](https://github.com/BlueKurage119/mj-3player-calc/issues/51)**
  入力と結果を1ページ(縦スクロール)に収める骨格。入力側の下に結果側を置き、入力側の上部が隠れるときは要約カードを上部に固定する。結果側はバナー程度の小カードから、スクロールで展開する(2状態の切り替え。中身は Epic E)。パレット・テンキー・状況役の入力は非モーダルの底部シートで行う(シートの機構を含む。中身は D2・D3・D5)。入力状態(`useReducer` + Context)と計算(`generateResult`)の呼び出し口。ヘッダーはタイトルと3点リーダーメニュー(設定・オールクリア。`md-menu` のラッパーを含む)。ステッパー部品(積み棒・供託・抜き北で共有)。手牌カードのバケツ(手牌クリア)。`?gallery=tiles`・`?gallery=md` の分岐は開発時限定にする。バンドル予算の維持(基準は [業務標準 09](rules/09-bundle-budget-protocol.md)。計算部の `lazy` 分離、実測)。要約カードで `Tile` を使うため、牌 SVG の出力・precache を D1 で確認する。
- **[D1-1. 手牌カードの見た目と当たり判定の再設計](https://github.com/BlueKurage119/mj-3player-calc/issues/55)**
  D1 の関連 Issue。手牌カードの見た目と、ゴミ箱のタップ領域の例外(要件 §4)。
- **[D2. パレット入力](https://github.com/BlueKurage119/mj-3player-calc/issues/46)**
  底部シート内のパレット。三麻の牌だけを表示する。枚数の上限、赤牌。手牌の1行表示と並べ替え。シート内の AC(手牌クリア)と、牌を1枚ずつ消す手段。牌のタップでの削除は採用しない。
- **[D3. テンキー入力](https://github.com/BlueKurage119/mj-3player-calc/issues/47)**
  底部シート内のテンキー。mj-mighty-calc の自作部分(`Tenkey.tsx` 等)を移植する。物理キーボード対応。AC・バックスペース。D2 と入力内容を共有する。
- **[D4. 副露・抜き北・ドラ表示牌の入力](https://github.com/BlueKurage119/mj-3player-calc/issues/48)**
  ドラ・裏ドラのカード(横並び2枚)、副露の追加ボタン、抜き北(D1 のステッパーを使う)。副露はポン・明槓・暗槓(加槓は明槓と同一扱い。チーは出さない)。抜き北は北が共通役牌のルールでは無効にする。裏ドラ表示牌も入力する(当初は表裏をまとめて `dora` で渡したが、#96 で `uradora` を分け、立直のときだけ数えるように改めた)。計算コアの `Chii` 型等の削除は含まない。
- **[D4-1. スマート入力モード(仮称)](https://github.com/BlueKurage119/mj-3player-calc/issues/58)(v2)**
  牌→種類の順に選び、手牌の対子・刻子を副露へ移す入力方式。v1 に含めない(オーナー判断 2026-11-15)。
- **[D5. 状況の入力](https://github.com/BlueKurage119/mj-3player-calc/issues/49)**
  自風・場風(`ConnectedButtonGroup`)、積み棒・供託(D1 のステッパーを使う)、状況役のカードと底部シートの中身(立直などの偶然役)、要約カードの文言。ツモ／ロンは入力させない(結果側で並べて表示する)。ルールに応じた出し分け(オープン立直・燕返し・槓振り・一発なし)。抜き北へのロン・嶺上ツモの案内。
- **[D6. ルール設定画面](https://github.com/BlueKurage119/mj-3player-calc/issues/50)**
  `RULE_ITEMS` から設定画面を組み立てる。入口は D1 のヘッダーの3点リーダーメニュー「設定」。プリセットの選択と一致表示(`RULE_PRESETS`・`findRulePreset`)、起動時の `loadRule` と変更時の `saveRule` の接続。テーマ切替 UI。未決: 項目の並び順・グループ・説明文、利用者プリセットの名前付き保存を含めるか。
- **[D7. キーボードのUI監修漏れを是正する](https://github.com/BlueKurage119/mj-3player-calc/issues/73)**
  D2〜D4 の UI 監修で漏れたキーボード操作の是正。

## [Epic E: 結果表示](https://github.com/BlueKurage119/mj-3player-calc/issues/6)

- **[E1. 牌姿に応じた表示の切り替え](https://github.com/BlueKurage119/mj-3player-calc/issues/75)**
  `Result` の種類(和了形・聴牌形・それ以外・何切る)に応じた結果側の中身の振り分け。結果側の置き場の再定義(D5 で要約カードの結果欄を削除済み)、読み込み中・エラー・空の表示。
- **[E2. 和了の結果](https://github.com/BlueKurage119/mj-3player-calc/issues/76)**
  役一覧、翻・符、符の内訳、点数、ツモとロンを並べた支払いの内訳(mj-mighty-calc を参考に)。抜き北・北の表示名、役満の複合を認めないルールでの表示、設定と食い違う赤牌の注意表示。関連: [#62](https://github.com/BlueKurage119/mj-3player-calc/issues/62)(入力済み赤5の扱い)。
- **[E3. 聴牌の結果](https://github.com/BlueKurage119/mj-3player-calc/issues/77)**
  待ち牌ごとの役と打点(ツモとロン)、残り枚数。
- **[E4. 和了形・聴牌形以外の結果](https://github.com/BlueKurage119/mj-3player-calc/issues/78)**
  向聴数、有効牌の種類と枚数。打牌候補の一覧は F1。

## [Epic F: 何切る](https://github.com/BlueKurage119/mj-3player-calc/issues/7)

- **[F1. 打牌候補の一覧(v1)](https://github.com/BlueKurage119/mj-3player-calc/issues/88)**
  打牌候補ごとの向聴数、受け入れの種類と枚数(三麻の残り枚数で計算する)。聴牌・和了になる候補は、打点のレンジも表示する(旧 F2 を統合。livewing の `DiscardItem` を参考に)。要約バナー(`DiscardGlance`)を含む。含まない: 振聴の表示(河の入力が要るため、別の要件として後で扱う)、結果欄の牌のタップ操作(F1-1)。
- **[F1-1. 結果欄の牌タップによる打牌・ツモと、手牌タップによる削除](https://github.com/BlueKurage119/mj-3player-calc/issues/89)**
  F1 の関連 Issue。F1 のあと、または支障がなければ並行して実施する。結果欄の牌(何切るの打牌候補、有効牌、和了牌)のタップで、打牌・ツモを手牌に反映する。手牌の牌のタップで削除する。D1・D2 で確定していた「牌のタップでの削除は採用しない」を、オーナーの方針変更で改める(着手時に `docs/requirements.md` を改訂する)。
- **[F1-2. ランダム入力(ランダム14枚・ランダム清一色)](https://github.com/BlueKurage119/mj-3player-calc/issues/95)**
  F1 の関連 Issue。三点リーダーのメニューに「ランダム14枚」「ランダム清一色」を設け、ドラを消去した門前14枚(暗槓なし)を入力する(livewing に合わせる)。清一色は筒子か索子をランダムに選ぶ。F2 は欠番、F3 は v2 実装機能で予約済みのため、F1-2 とする。
- **[F3. 聴牌確率・和了確率・期待値(v2)](https://github.com/BlueKurage119/mj-3player-calc/issues/111)**
  クリーンルームで独自実装し、Web Worker で計算する。公開されているアルゴリズム解説や論文を出典にする。

## [Epic H: 参照・共有](https://github.com/BlueKurage119/mj-3player-calc/issues/100)

オーナー要望で追加(2026-11-15)。要件・livewing に共有機能はなく、点数表は livewing の `ScoringTable` を参考にする。

- **[H1. 点数計算表](https://github.com/BlueKurage119/mj-3player-calc/issues/101)**
  符・飜ごとのロン・ツモの点数表。親・子の切替、ルール設定(切り上げ満貫・ツモ損の方式など)との連動。入口はヘッダーのメニュー、画面は全画面(遅延読み込み)。本場・供託の反映と点差表示は v2 に持ち越し(H1-1・H1-2)。
- **[H1-1. 点数計算表への本場・供託の反映(v2)](https://github.com/BlueKurage119/mj-3player-calc/issues/105)**
  H1 の関連 Issue。Version 2 の範囲。H1 の表は本場0・供託0の申告額だけを出すので、本場込みの値と供託を足す。未決: 表示案(申告額を主・本場込みを従にする2段表示、切替タブ、本場込みのみ)、375px 幅での窮屈さへの対処、供託の見せ方、卓との連動と画面内のステッパーの要否、計算方式ラベルの色分けと操作の行の構成の再検討。
- **[H1-2. 点数計算表への点差表示(v2)](https://github.com/BlueKurage119/mj-3player-calc/issues/106)**
  H1 の関連 Issue。Version 2 の範囲。livewing の点差は四麻前提の式で、三麻(2人払い・ツモ損3方式・北家分)には流用できないため、「点差」の定義から決める。未決: 点差の定義、各家の持ち点の入力の要否、表への出し方、H1-1 との関係と着手順。
- **[H2. SNS共有向けの和了画面](https://github.com/BlueKurage119/mj-3player-calc/issues/102)**
  和了結果を共有向けの画像として生成し、共有・保存できるようにする。未決: 載せる内容と体裁、画像の生成方式とバンドルへの影響、共有の方式(Web Share API・保存)、第三者素材の権利表示(#69 との関係)。
- **[H2-1. 共有画像のデザインの刷新](https://github.com/BlueKurage119/mj-3player-calc/issues/124)**
  H2 の後続。H2 で仮に組んだ画像のデザインを刷新する。オーナーが集めているアイデアの取りまとめを受けてヒアリングに入る(オーナー判断 2026-12-09)。未決: 想定 SNS と比率、レイアウト・配色・強調、載せる情報の取捨、モックの作り方とバンドルへの影響、QR の指す先(H3 との関係)、期待値画像(H2-3)と共通にする範囲。
- **[H2-2. 共有画面](https://github.com/BlueKurage119/mj-3player-calc/issues/216)**
  画像のプレビュー、URL のコピー、和了画像・期待値画像の共有をまとめる画面。必要性の判断から始める。H3 と H2-1 の方向が見えてから着手する想定。未決: 要否、形式(ダイアログか底部シートか)、載せる操作、点差行の既存ボタンの扱い、バンドルへの影響。
- **[H2-3. 期待値計算の画像共有](https://github.com/BlueKurage119/mj-3player-calc/issues/217)**
  F3 の確率・期待値計算の結果を共有画像にする。H2-1 のデザイン確定後に着手する想定。未決: 載せる情報(前提条件・打牌候補ごとの値・グラフ)、グラフの canvas 描画とバンドルへの影響、和了画像との共通化の範囲、入口(H2-2 との関係)。
- **[H3. URLによる牌姿の共有と読み込み](https://github.com/BlueKurage119/mj-3player-calc/issues/215)**
  入力中の状態を URL にして共有し、開くと復元する。共有まわりでは最初に着手することを推奨(QR の扱いが決まり H2-1 の論点が減るため)。未決: URL に載せる範囲(ルール設定を含めるか)、表記形式、クエリかハッシュか、上書き時の確認、ルール設定の相違の扱い、URL の長さと QR の密度、PWA で開いた場合の挙動。

## [Epic G: PWA・リリース](https://github.com/BlueKurage119/mj-3player-calc/issues/8)

- **[G1. オフライン対応とインストール](https://github.com/BlueKurage119/mj-3player-calc/issues/108)**
  WASM・牌画像のプリキャッシュ、アイコン・マニフェスト、更新の扱い。プリキャッシュと通知なしの自動更新は導入済み(Epic 0)。未決: 更新の通知の要否。
- **[G2. GitHub Pages への配布](https://github.com/BlueKurage119/mj-3player-calc/issues/109)**
  GitHub Pages への自動デプロイ(配布先はオーナー判断 2026-11-15)。サブパス配信に合わせた `base` の設定。
- **[G3. v1 リリース](https://github.com/BlueKurage119/mj-3player-calc/issues/110)**
  README、版番号、受け入れ確認。アプリ内のライセンス表示は [#69](https://github.com/BlueKurage119/mj-3player-calc/issues/69) で扱う(オーナー判断 2026-11-15)。
- **[G4. ヘルプ画面](https://github.com/BlueKurage119/mj-3player-calc/issues/117)**
  現行機能の分の最小版(ルール設定の `HelpTooltip` を補う。ツモ損方式・ローカル役・抜き北・結果の見方など、見ただけでは分からない点が中心)。H2(#102)の後に起案する(オーナー判断 2026-11-15)。入口は G3 のライセンス表示画面(#69)と統合する案がある。未決: 構成と入口、キーボード操作の説明の要否。
