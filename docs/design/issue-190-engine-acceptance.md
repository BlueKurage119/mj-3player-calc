# Issue #190 設計書: 計算画面の候補ごとの受け入れ(M種 N枚)と、向聴数・ルールの表示

- 状態: **第6版(設計承認済み。承認者: オーナー、2026-12-01)**。第5版までの内容は設計承認済み(承認者: オーナー、2026-11-30)で、製造・検収(全項目合格)を経て PR #193 になっている。第6版はその PR の中で直すための追加の設計
- 改訂記録: 第6版の設計承認(2026-12-01)オーナーが第6版を承認。V7・V8 を合否の条件から外して記録項目とし、push 後に PR #193 へ「PR 相当」のコメントを `@codex review` 付きで投稿することを R6-6 に確定として記載。§5.5 V7・V8・V10、§7、§8 の2を直した(統括が反映)。製造は mj3calc-builder(Sonnet)、検収は直列で mj3calc-inspector(Sonnet)
- 改訂記録: 第6版の追記3(確認レビュー反映)(2026-12-01)第6版の確認レビュー(AGY Neon)の指摘 P1-1〜P3-4 を反映。V7 (b) の記録を scrollTo の 100ms 後から始める(V8 も同じ)、赤なしの設定で使う手を C-03 の 0p を 5p に替えた手(C-03n)にする(V6〜V8)、R6-6 をオーナーの確定と【設計案】(未検証のまま push してよいか)に書き分けて §8 に確認事項を足す、測定中に hidden になったことの検知、C-02 の逆発注での報告の中身、対応表 A2〜A5 の参照、V7 (a) の掃引の終わりの条件、§7 の消し忘れ(§1.2 R6-6、§5 冒頭、§5.5 前提・V6〜V8・V10、§7、§8)
- 改訂記録: 第6版の追記2(2026-12-01)レビュー P1-1 にオーナーが回答(「推奨どおり」)。R6-6 を足し、§5.5 前提・V7・V8・V10 と §7 の【未確定】を確定の形に直した(統括が反映)。これで回答待ちの項目はない
- 改訂記録: 第6版の追記(2026-12-01)レビュー P2-1 にオーナーが回答(「ピルだけ」)。R6-2 を確定として書き、§3.1・§7 を直し、§8 の確認事項を解消済みにした(統括が反映)
- 改訂記録: 第6版の改訂(レビュー反映)(2026-12-01)第6版の独立レビュー(AGY Neon)の指摘のうち P0-1・P1-2・P2-2〜P2-4・P3-1〜P3-5 と、P1-1 のうち hidden によらず成り立つ手順の直し(`requestAnimationFrame` の待ちを `setTimeout` に替える)を反映(§1.2 R6-1、§2 E9、§3.1、§3.7.2、§3.10 T2-2、§5 冒頭、§5.4 B3、§5.5 V1・V5・V7〜V9、§6、§7)。P1-1 の hidden のときの合否の扱いと P2-1(R6-2 と §8)は、オーナーの回答待ちで未反映
- 改訂記録: 第6版(2026-12-01)検収 M3-3 で見つかった固定の境目の往復(ルールのピルの折り返しによるカードの縮み)を直すため、オーナーの確定(§1.2 の第6版の表)を反映。ルールのピルを赤・ツモ損・共通役牌の3種だけにし(差分の6項目は出さない)、ツモ損のピルの表記を「北家折半」「ロン折半」に短くする。§1.2・§1.3・§1.4・§3.1・§3.7・§3.10・§5・§7・§8 を改訂し、§3.7.3 を廃止。製造の起点は PR #193 の HEAD `594eefa`
- 改訂記録: 第5版の追記2(2026-11-30)設計承認を記録。#162(PR #192)が製造前に `main` へマージされた(`d8ba36a`)ため、製造ブランチを `d8ba36a` から切った。§4 の rebase の工程はなくなり、「rebase 時・rebase 後」と書いた作業はすべて製造の中で行う(§4 冒頭の注記)。設計の中身は変えていない
- 改訂記録: 第5版の追記(2026-11-30)確認レビュー(AGY Neon)の軽微な指摘 P2-1・P3-1〜P3-3 を統括が反映(T1-5 の例示の手、表記の名残、checking のフィールド、A12 の対象ファイル)。設計の中身は変えていない
- 改訂記録: 第5版(2026-11-30)第4版の再レビュー(AGY Neon)の指摘 P0-1〜P3-4 を反映(T1-5 をコアの和了の結果から待ちを組む形に、#162 の `engine-view-announce.test.tsx` を変更対象・§4・A1 に追加、A1 の書き直し、§3.8 を `docs/mahjong-rules.md` §2b の現行と同文に、H4-2 の聴牌時の北の理由を §3.3 に、ピルの順の型・表をそろえて複合ルールの順序テストを追加、T1-7 の2分割、A8・A10・A12・B6・M3-1 の補足など)。P3-5 は統括の判断で対応不要。#162 の PR #192(`584dbe3`)の実際の変更点と、rebase 後のフィクスチャに `onCheckDone` と `rule` がそろうことを §4 に追記
- 改訂記録: 第4版(2026-11-30)オーナー回答を反映(H4 を確定: H4-1=A・H4-2=A'。§3.3 の確定値を埋め、H4-1=B だけの記述〔`hasYakuWin`・`tempaiRequiresYaku`・T1-5b・`evalCache` の分岐〕を削除。「多倍役満なし」の組み合わせを確定。§3.8 を確定の文案に書き直し〔P3-4 の表現を採用〕。A1 等で `docs/mahjong-rules.md` の §3.8 の節の追加だけを許す。§8 は解消)
- 改訂記録: 第3版(2026-11-30)オーナー回答を反映(H1=A で確定し §3.4.3 を削除、ツモ損は所定値と違うときだけ出す、「多倍役満なし」は役満まわり5項目のどれかが所定値と違うとき出す〔組み合わせの表記は §3.7.3 の設計案〕、喰い断は副露がなくても出す、ヘルプは変えない、ピルの並びの確定)。H4 は未確定のまま
- 改訂記録: 第2版(2026-11-30)独立レビュー(AGY Neon)の指摘 P0-1〜P3-5 を反映(コメントの「Issue 190」表記、`AppHeader.test.tsx` の追加、`nukiEnabled` の廃止、受け入れの計算を探索のループ内へ移して `evalCache` を使う形、M1・M3 の手と条件、B3 の対照実験、A9・A11 の検査式など)。P3-4(§3.8 の文案)は統括の指示により未変更
- 第1版(2026-11-30)初版
- 設計担当モデル: Claude Opus 5.5(`mj3calc-designer`)
- 基準: `main` `c5cab8b`(#167・#187 マージ済み)。製造の起点は `main` `d8ba36a`(#162 マージ済み。§4 冒頭の注記)
- 製造ブランチ(統括が設計承認後に切る): `feature/issue-190-engine-acceptance`
- 製造の着手条件: 設計承認。H4 は確定済み(§1.2・§3.3)。`docs/mahjong-rules.md` への §3.8 の追記は統括が設計書と同じブランチで行い、製造担当は触らない
- **第6版の製造**: `mj3calc-builder`(Sonnet)が、同じブランチ `feature/issue-190-engine-acceptance`(PR #193)の `594eefa` の上に追加のコミットをする。新しいブランチは切らない。着手条件は第6版の設計承認(統括がこの設計書をコミットした後)。変更してよいファイルは §3.1 の「第6版の変更ファイル」の表だけ

## 1. 参照資料と確定事項

### 1.1 参照資料

| 資料 | 使ったところ |
| --- | --- |
| GitHub Issue #190 本文「確定済みのオーナー判断」(Q1-1〜Q2-3) | §1.2 の前提 |
| ヒアリング資料(統括保管)H1〜H8 | §1.2・§3 の全体 |
| 予備調査(首席保管)§6 | 1列目の寸法(§3.5)、ルール項目の分類(§3.7) |
| `docs/rules/02`・`06`・`07`・`09` 号 | 権限境界、色トークン・監修、ルールの確定事実の扱い、初回 JS の計測 |
| `docs/requirements.md` 45・48 行 | 「向聴数、有効牌の種類と枚数」「受け入れの種類と枚数(三麻の残り枚数)」の既存要件 |
| `docs/mahjong-rules.md` §2(北)・§2a(牌山) | 抜きドラの扱い。「受け入れ」「有効牌」の定義は設計時の main(`c5cab8b`)には**ない**(統括が §2b として追記済み。§3.8) |
| `docs/design/issue-138-engine.md`・`issue-139-ui.md`・`issue-167-per-remaining-ev.md`・`issue-187-engine-screen-wait.md` | エンジンの山(u0)の定義、候補表の構成、並列検収の書式 |
| `src/engine/compute.ts`・`types.ts`・`evaluate.ts`、`wasm/engine/src/lib.rs` | u0・赤の基準(`redBaselineOf`)・候補の列挙・`calc_shanten_sanma` |
| `src/ui/engine/EngineResult.tsx`・`EnginePremise.tsx`・`EngineView.tsx`・`engine.css`・`chart-series.ts` | 候補表・前提のカード・固定(sticky)の仕組み |
| `src/ui/result/slots.tsx`(`ShantenBody`・`TempaiBody`・`summarizeAcceptance`)、`result.css` | 13枚のカードの部品 |
| `src/ui/screen/SummaryCard.tsx`(`SummaryStatusRow`)、`main-screen.css` | 前提のカードの1行目 |
| `src/core/rule.ts`(`DEFAULT_RULE`)・`rule-items.ts`(選択肢名) | ルール表示の対応表(§3.7) |
| #162 のヒアリング票(首席保管 `issue-162-hearing.md`) | #162 と重なるファイルの見込み(§4) |
| (第6版)`docs/requirements.md` 91 行「画面幅は 375px 以上を対象(推奨幅)とし、320px は非推奨とする」、統括の実測(§1.3.1)、`594eefa` の `premise-rules.ts`・`premise-rules.test.ts`・`engine-view.test.tsx`(190-T3-5)・`EngineScreen.test.tsx`(190-T4-1)・`EnginePremise.tsx`・`engine.css`・`EngineView.tsx`(`data-stuck`) | R6-3 の幅の条件、§3.7・§3.10・§5.5 |

### 1.2 ヒアリング済みの確定事項(前提。再検討しない)

Issue 本文(2026-11-30):

- Q1-1: 山の数え方は計算画面に合わせる(捨てた牌は山に数えない)
- Q1-2: 受け入れはすべての候補に表示する(向聴戻しを含む)
- Q1-3: 「M種N枚」はチップの中に入れない。チップの横に、チップと同じくらいの大きさで書く
- Q1-4: 表記は F1 と同じ
- Q1-5: 受け入れでのソートは設けない
- Q1-6: 13枚入力は主画面の「向聴数・有効牌」のカードを3数値の下に引用する
- Q2-1: 向聴数は候補表の見出しの、ソートボタンの左の空きに置く。13枚入力は Q1-6 のカードで足りる
- Q2-2: ルールは前提のカードに表示する
- Q2-3: 常に出すのは北の扱い・ツモ損・赤ドラ。それ以外は段位戦ルールとの差分
- Rust のエンジンは変えない(Worker の TS 側で求める)

ヒアリング(2026-11-30 オーナー回答):

| 番号 | 確定内容 |
| --- | --- |
| H1 | A: Worker の値を `ShantenBody`・`TempaiBody` に渡す。H1=A で確定(案B〔コアの値〕は不採用。2026-11-30 オーナー回答) |
| H2 | A: 13枚のカードの牌の列で、赤五を主画面と同じく赤と非赤に分ける。種類数は赤を区別しない |
| H3 | A: 13枚の聴牌は `TempaiBody` を引用し、待ちの牌と枚数を出す。点数は出さない |
| H4 | 受け入れの定義は提案どおり確定(2026-11-30 オーナー回答)。H4-1=A(聴牌の候補は、役の有無を問わず和了形になる牌をすべて数える)。H4-2=A'(抜きドラ設定では向聴を下げる北を数えない。北を引くと抜くエンジンに合わせるため、という理由を定義に書く。他実装の出典では確定できないので、オーナーの仕様判断として確定)。`docs/mahjong-rules.md` への追記(§3.8)は統括が行う。H4-2 の読み方(向聴を下げる北だけを除き、聴牌の候補の北待ちは H4-1 に従って数える)は、オーナーが了承(2026-11-30、原文「H4は一旦それでよいものとします。今後、計算エンジンの扱いをどうするかは検討すべきです。」) |
| H5 | A: 向聴戻しの行だけ2段(上「向聴戻し」チップ、下「M種N枚」)。それ以外は牌の右に1段。表記は「8種 24枚」(半角スペース)。文字はチップと同じくらいの大きさで、チップの中には入れない |
| H6 | 14枚入力では、候補表の見出しの1列目の空きに、打牌後の最小向聴を「1向聴」「聴牌」と置く。読み上げの対象にする |
| H7-1 | C: 前提のカードの1行目に詰め、入らなければ折り返す。**固定状態ではツモ損と北の扱いだけを出す** |
| H7-2 | 共通役牌のときは「北 n」の代わりに「共通役牌」 |
| H7-3 | 表記の例「赤なし」「赤4」「北家分折半」「ロン打点折半」。赤2枚(所定値)は「赤2」。ツモ損あり(所定値)の表記は例にない |
| H7-4 | 差分の例「喰い断なし」「切り上げ満貫」「数え役満なし」「連風2符」「ローカル役あり」「多倍役満なし」。一発・オープン立直・本場・供託は出さない。常に出すのは北・ツモ損・赤。すべて所定値と同じときプリセット名は出さない |
| H8 | 13枚入力のカードは計算後だけ表示する(3数値の下に全幅)。牌のタップと「計算」ボタンは出さない |

追加のオーナー回答(2026-11-30。第2版 §8 の3〜7 への回答):

| 番号 | 確定内容 |
| --- | --- |
| 旧Q3(ツモ損) | ツモ損が所定値(`'loss'`。ツモ損あり)のときはピルを出さない。北家分折半・ロン打点折半のときだけ出す(固定中も出す)。Q2-3・H7-4 の「常に出す」のうち、ツモ損はこの回答で「所定値と違うとき」に改める |
| 旧Q4(多倍役満) | 「多倍役満なし」は、役満まわりの5項目(役満の複合・国士無双十三面待ち・四暗刻単騎・大四喜・純正九蓮宝燈)のうち一つでも `DEFAULT_RULE` と違えば出す。表記はオーナーの例「多倍役満なし」に合わせる(組み合わせごとの表記は §3.7.3 の表。第4版で確定) |
| 第3版 §8 Q1(多倍役満の組み合わせ) | 役満の複合とダブル役満の4種の計5項目のうち一つでも「なし」(所定値と違う)があれば「多倍役満なし」と出す。Y1〜Y4 のすべてで「多倍役満なし」(§3.7.3) |
| 旧Q5(喰い断) | 「喰い断なし」は副露がなくても出す |
| 旧Q6(ヘルプ) | ヘルプに受け入れの数え方の説明は足さない |
| 旧Q7(並び) | ピルの並びは「赤 → ツモ損 → 差分の項目 → 共通役牌 / 北 n(右端)」(第6版で差分の項目がなくなり「赤 → ツモ損 → 共通役牌 / 北 n」) |

第6版の確定事項(2026-12-01。オーナーの判断を首席経由で受けた。再検討しない):

| 番号 | 確定内容 |
| --- | --- |
| R6-1 | 前提のカードに出すルールのピルは、赤・ツモ損・北の扱い(共通役牌 / 北 n)の3種だけにする。差分の6項目(喰い断なし・切り上げ満貫・数え役満なし・連風2符・ローカル役あり・多倍役満なし)は出さない(案A)。Q2-3 の後半(「それ以外は段位戦ルールとの差分」)、H7-4 の「差分の例」、旧Q4・第3版 §8 Q1(多倍役満)、旧Q5(「喰い断なし」は副露がなくても出す)の表示は、この確定で廃止する。オーナーの原文:「A案で、ツモ損なしの場合を「北家折半」「ロン折半」で縮約するのはどうでしょうか。」 |
| R6-2 | ツモ損のピルの表記を短くする: `'north-split'`(北家分折半)→「北家折半」、`'ron-split'`(ロン打点折半)→「ロン折半」。H7-3 で確定した表記を、オーナー自身が変えたものとして扱う。短くするのは**計算画面のピルだけ**で、設定画面・点数表・ヘルプ・`src/core/rule-items.ts` の既存のラベルは変えない。範囲はオーナーが確定した(2026-12-01、首席経由。原文「ピルだけ」。第6版レビュー P2-1)(§3.1 の「同じ表記を使うほかの場所」) |
| R6-3 | 推奨幅は 375px(出典: `docs/requirements.md` の【確定】「画面幅は 375px 以上を対象(推奨幅)とし、320px は非推奨とする」)。375px 以上で、ルールのすべての組み合わせのピルが、固定前に1行に収まることを必須にする。360px・320px は参考値として記録する |
| R6-4 | 固定中の扱い(H7-1)は変えない。赤は隠し、ツモ損・共通役牌・北 n は出す |
| R6-5 | 背景: 検収 M3-3 で、固定に入る境目で指を止めると `data-stuck` と scrollY が約1秒周期で自走して往復した。原因の一つは、固定前にピルが2〜3行に折り返し、固定でピルを隠すとカードが 24〜48px 縮むこと。430px で牌が 4px 縮むことによる往復は #190 より前(`BASE` `d8ba36a`)からあり、範囲外 |
| R6-6 | **オーナーの確定**: 固定の往復の観察(§5.5 V7・V8)は、内蔵ブラウザのペインが表示された状態(displayed)で測ることを必須にする。表示できなかった項目は「未検証」として残し、合格に数えない。未検証の項目は、C-02 の逆発注として、オーナーが実機で確かめる。オーナーの原文:「推奨どおり」(2026-12-01、首席経由。第6版レビュー P1-1)。**オーナーの確定(設計承認時。2026-12-01)**: V7・V8 は合否の条件から外す(記録項目)。測れたら結果を記録し、ペインを表示できず測れなければ「未検証」と書く。どちらの場合も、オーナーが実機で確かめる(C-02 の逆発注)。ほかの項目がすべて合格したら push し、PR #193 に「PR相当コメント」(04号 59 行。PR 本文と同じ構成で、V7・V8 の扱いは「受け入れ条件の検証結果」に書く。`@codex review` を付ける。2026-12-01 オーナー補足「PR相当コメントとは検収業務標準に書かれている、PR本文と同等のコメントのことです。」)を投稿する。V7・V8 を合否から外したので、AGENTS.md の「全項目が通過した場合のみ PR」と 04号の例外にはあたらない。オーナーの原文:「追加変更の承認をします。サブエージェント式で製造再開、（固定の往復確認を除き、）検収合格後PR相当コメントを`@codex review`をつけて投稿してください。」(2026-12-01、首席経由。設計承認) |

### 1.3 実測(設計担当が実行)

環境: macOS、Node(worktree の `node_modules`)、`main` `c5cab8b`。`npm run build:wasm` → `npm run build` を実行した(生成物の `wasm/*/pkg/`・`dist/` は `.gitignore` の対象で、作業ツリーの差分にならない)。実行前の `uptime` の1分平均は 1.97。

| # | 測ったもの | 結果 |
| --- | --- | --- |
| D1 | 初回 JS(09号の計測方法) | `dist/index.html` の `<script type="module" src>` は `assets/index-DumC7EYb.js` の1本、`modulepreload` はなし。`gzip -9 -c … \| wc -c` を2回 → **131,369 B**(2回とも同値) |
| D2 | 計算画面の遅延チャンク | `assets/EngineScreen-CwvJRETg.js` **11,766 B**(gzip -9) |
| D3 | Worker が読む計算の遅延チャンク | `invalid-remaining-draws` を含む `assets/compute-B9h-mLv-.js` **16,407 B**(gzip -9)。`worker-*.js` は 256 B |

未測定(実挙動未確認): 受け入れの計算の所要時間、360・375・430px での寸法(テキスト幅の実測は Browser pane がローカルファイルを静止画でしか開けず、実行できなかった)。これらは検収で測る(§5 M1・M3)。

#### 1.3.1 統括の実測(第6版。本番ビルド、PR #193 の HEAD `594eefa`。設計担当は再実測していない)

| # | 測ったもの | 結果(px) |
| --- | --- | --- |
| W1 | 赤のピルの幅 | 赤なし 52、赤2・赤4 35.7 |
| W2 | ツモ損のピルの幅 | 北家分折半 76、ロン打点折半 88、**北家折半 64、ロン折半 64** |
| W3 | 北の扱いのピルの幅 | 共通役牌 64、北 0 は 39 |
| W4 | (参考)差分のピルの幅 | 喰い断なし 76、切り上げ満貫 88、数え役満なし 88、連風2符 59.7、ローカル役あり 99.6、多倍役満なし 88 |
| W5 | ピルの間隔 | 6 |
| W6 | 1行に使える幅(`.summary-card__counters` の幅。場風・自風の「東場・東家」70.5px の右側) | 360px: 225.5、375px: 240.5、430px: 295.5。320px は未実測(画面幅の差から推定すると約 185.5) |

**1行に収まることの計算(設計担当が W1〜W6 から出し直した)**: 第6版で前提のカードに並ぶピルは、多くて3つ(赤・ツモ損・北の扱い)で、間隔は2つ。各種の最大は、赤 52(赤なし)、ツモ損 64(北家折半・ロン折半とも)、北の扱い 64(共通役牌。北 n は 39)。

| 組み合わせ(18通りの表示のうち) | 幅 | 360px(225.5) | 375px(240.5) | 430px(295.5) | 320px(推定 185.5) |
| --- | --- | --- | --- | --- | --- |
| 最長: 赤なし・北家折半(またはロン折半)・共通役牌 | 52 + 64 + 64 + 6×2 = **192** | 余り 33.5 | 余り 48.5 | 余り 103.5 | **6.5 はみ出す**(折り返す) |
| 赤2(赤4)・折半・共通役牌 | 35.7 + 64 + 64 + 12 = 175.7 | 入る | 入る | 入る | 余り 9.8 |
| 赤なし・折半・北 n | 52 + 64 + 39 + 12 = 167 | 入る | 入る | 入る | 余り 18.5 |
| 固定中の最長: 折半・共通役牌(赤は隠す) | 64 + 64 + 6 = 134 | 入る | 入る | 入る | 入る |

- 375px 以上では18通りすべてが1行に入る(最長でも余り 48.5px)。360px も入る(参考)。320px では最長の2通り(赤なし × 北家折半・ロン折半 × 共通役牌)だけが2行に折り返す見込み(参考。推定値に基づく)
- 1行に入れば、固定でピル(赤)を隠してもカードの高さは変わらない(ピルの高さはどれも同じ)。往復の原因のうちピル由来のものがなくなる
- 第5版の最長(赤なし・ロン打点折半・差分6項目・共通役牌)は 52 + 88 + 499.3 + 64 + 6×8 = 751.3px で、375px では4行になっていた
- 「北 n」の n は 0〜4 の1桁なので、W3 の「北 0」の幅で代表させる(数字の幅の差は 1px 未満の見込み。実挙動未確認。§5.5 V5 の実物の測定で「北 4」も測って確かめる)

### 1.4 主要な設計判断と根拠

| 判断 | 根拠 |
| --- | --- |
| 受け入れは `src/engine/acceptance.ts`(新規)で、候補ごとに `calc_shanten_sanma` を引いて求める | Rust を変えない(確定)。候補は最大14、牌は27種なので呼び出しは最大 14×27 = 378 回。`compute.ts` は既に同じ関数で候補の向聴を求めている |
| 山の枚数は `compute.ts` の `u0` をそのまま使う | Q1-1。`u0` は打牌前の手牌(14枚)・副露・ドラ表示牌・抜き北を引き、裏ドラ表示牌を引かない。捨てた牌は手牌側に数えられているので、山に戻らない |
| Worker は牌ごとの枚数 `TileAvailability[]` だけを返し、種類数・枚数は UI で `summarizeAcceptance` が数える | H2(種類数は赤を区別しない)と F1 の数え方を1か所(`summarizeAcceptance`)にそろえる。`ShantenBody`・`TempaiBody` がそのまま受け取れる型 |
| H4-2 の北の除外は `AcceptancePolicy.excludeNukiNorth` の1つの真偽値にする(確定値 `true`)。H4-1 は役の判定をしない(方針の項目を持たない) | H4-1=A・H4-2=A'(2026-11-30)。除外を引数で切り替えられるので、T1-4 で両方の挙動を検証できる |
| `EngineView.tsx` は変えない。ルールは `EnginePremiseProps` に `rule` を足して渡し、`nukiEnabled` はやめて `EnginePremise` の中で `isNukiEnabled(rule)` から求める | `EngineView` は `premise` をそのまま展開して `EnginePremise` に渡している。#162 と重なるファイルを減らす(§4)。`nukiEnabled` と `rule.north` を両方持つと食い違った状態を型で防げない(レビュー P2-3) |
| コード(`src/` 配下)のコメントでは Issue を「Issue 190」と書き、`#190` と書かない | 既存テスト U-12(`engine-view.test.tsx` 274〜286 行)が `src/ui/engine/` 配下と `EngineScreen.tsx` の全文に `/#[0-9a-fA-F]{3,8}\b/` が現れないことを検査しており、`#190` はこれに当たる(レビュー P0-1) |
| `SummaryStatusRow` に省略可能な `extra` を足し、1行目の北のピルの前にルールのピルを入れる | H7-1 C(1行目に詰める)。主画面は `extra` を渡さないので変わらない |
| (第6版)ピルを減らし表記を短くする変更は `premise-rules.ts` の中だけで行い、`EnginePremise.tsx`・`engine.css`・`SummaryCard.tsx` は変えない。折り返しの CSS(`flex-wrap: wrap`)も残す | R6-1・R6-2。`EnginePremise` は `premiseRuleLabels` の戻り値をそのまま並べるので、関数の出力が変われば画面も変わる。CSS を残すのは、非推奨幅(320px)で最長の組み合わせがはみ出さず折り返すため(§1.3.1) |
| (第6版)短い表記は `premise-rules.ts` に計算画面用の定数として持ち、`rule-items.ts` を参照しない | R6-2(計算画面のピルだけ短くする)。`rule-items.ts` のラベルは設定画面・点数表・ヘルプが共有しているので変えない |
| 13枚のカードの CSS は `result.css` を `EngineResult.tsx` から明示的に import する | `slots.tsx` は `result.css` を import していない(`ResultBody.tsx` 等が import)。本番ビルドの CSS 欠落(G-11)を避ける。初回の CSS には既に含まれるため、重複は Vite がまとめる(実挙動未確認。§5 M3 で確認) |

## 2. 外部事実の確認記録

| # | 事実 | 実行したコマンドと結果 | 状態 |
| --- | --- | --- | --- |
| E1 | `wasm-pack`・`cargo` がある | `which wasm-pack cargo` → 両方あり。`npm run build:wasm` が成功(rc=0) | 確認済み |
| E2 | `npm run build` が `main` `c5cab8b` で通る | rc=0。ログ末尾に `dist/sw.js` | 確認済み |
| E3 | `pkg/`・`dist/` は git の対象外 | `.gitignore` に `dist/`、`wasm/engine/.gitignore` に `pkg/`。ビルド後の `git status --porcelain` は空 | 確認済み |
| E4 | `calc_shanten_sanma` は `Mode::all()`(一般形・七対子・国士)で、和了形なら負の値を返す | `wasm/engine/src/lib.rs` 131〜139 行を読んだ。`compute.ts` の「14枚入力で既に和了形なら対象外(`s0 < 0`)」の判定がこれを使っている | コードで確認(実行はしていない) |
| E5 | 赤五の残り枚数の材料 | `compute.ts` の `redBaselineOf` の `availableRed`(ルールの赤の枚数 − 見えている赤。見えている牌は裏ドラ表示牌を除く) | コードで確認 |
| E6 | 主画面の赤五の並び | `src/core/tile/index.ts` の `compareTiles`: 同じ五は非赤が先、赤が後 | コードで確認 |
| E7 | #162 の設計書 | 統括が 2026-11-30 に、#162 の worktree `.claude/worktrees/issue-162-check-anim-04b80d` の `docs/design/issue-162-check-anim.md` を読んだ。冒頭に「状態: 設計承認済み(承認者: オーナー、2026-11-30)」。7.1 の変更ファイルに新規 `src/ui/engine/engine-view-announce.test.tsx`(162-V3)がある | §4 に反映。**#162 は設計承認済み(2026-11-30)** |
| E8 | 文字幅(「27種 108枚」等) | Browser pane で一時 HTML を開いたが、ローカルファイルは静止画表示でスクリプトを実行できなかった | **未確認**(見積もりは §3.5) |
| E9 | (第6版)ツモ損の長い表記を使う場所 | `594eefa` で `git grep -l -E "北家分折半\|ロン打点折半" -- . ':!docs/design'` → 19ファイル: `src/core/rule-items.ts`・`rule.ts`(コメント)・`payment.test.ts`(テスト名)、`src/ui/engine/premise-rules.ts`・同 test、`engine-view.test.tsx`、`src/ui/result/hora-summary.ts`・`hora/format.ts`(コメント)と各 test、`src/ui/scoring-table/scoring-table.test.ts`、`src/ui/screen/ScoringTableScreen.test.tsx`・`scoring-table.css`(コメント)、`src/ui/settings/RuleSection.test.tsx`・`settings-logic.test.ts`、`docs/` の4ファイル。`getTsumoLossLabel`(`ScoringTableScreen.tsx` 43 行)・`HelpScreen.tsx`・`RuleSection.tsx` は `RULE_ITEMS` からラベルを引く。`git grep -n -E "北家折半\|ロン折半"` は0件 | 確認済み(§3.1 の表) |
| E10 | (第6版)`BASE` を作り直す手順の前提 | `git diff --stat d8ba36a HEAD -- wasm` → 空(Rust は変わっていないので `wasm/*/pkg` を複写して使える)。`.gitignore` の1行目は `node_modules/`(末尾に `/`)なので、シンボリックリンクの `node_modules` は無視されず未追跡になる(§5.5 の後始末で先にリンクを消す理由) | 確認済み |

## 3. 変更対象と仕様

### 3.1 変更ファイル

| ファイル | 種別 | 内容 |
| --- | --- | --- |
| `src/engine/types.ts` | 修正 | `CandidateStat.acceptance` を追加 |
| `src/engine/acceptance.ts` | 新規 | 受け入れの計算(§3.3) |
| `src/engine/acceptance.test.ts` | 新規 | §3.10 |
| `src/engine/compute.ts` | 修正 | 候補ごとに `acceptanceOf` を呼ぶ。`EngineComputeMeta.acceptanceMs` |
| `src/ui/engine/EngineResult.tsx` | 修正 | 候補行の「M種 N枚」(§3.5)、見出しの向聴(§3.6)、13枚のカード(§3.4)。`import '../result/result.css'` |
| `src/ui/engine/EnginePremise.tsx` | 修正 | `rule` を受け取り、ルールのピルを出す。`nukiEnabled` をやめ、`isNukiEnabled(rule)` から求める(§3.7) |
| `src/ui/engine/premise-rules.ts` | 新規 | ルール → ピルの表記の純関数(§3.7) |
| `src/ui/engine/premise-rules.test.ts` | 新規 | §3.10 |
| `src/ui/screen/SummaryCard.tsx` | 修正 | `SummaryStatusRow` に省略可能な `extra?: React.ReactNode` |
| `src/ui/screen/EngineScreen.tsx` | 修正 | `premise` の `nukiEnabled: isNukiEnabled(app.rule)` の行を `rule: app.rule` に替える。`isNukiEnabled` がこのファイルで使われなくなったら、17 行目の `import { isNukiEnabled, useAppDispatch, useAppState } from '../state'` から外す |
| `src/ui/engine/engine.css` | 修正 | §3.4〜§3.7 のスタイル(**末尾に1つのブロックとして追記する**。§4) |
| `CandidateStat` を直書きしているテスト(`engine-view.test.tsx`・`chart-series.test.ts`・`engine-run.test.ts`・`EngineScreen.test.tsx`) | 修正 | 型の必須項目 `acceptance` の追加に伴うフィクスチャの更新と、§3.10 のテスト。`engine.test.ts` には `CandidateStat` の直書きがないので変えない |
| `src/ui/engine/engine-view-announce.test.tsx`(#162 が新設。#190 の製造時点の main にはない) | rebase 時に修正 | #162 のマージ後に rebase するときだけ直す: `premise` の `nukiEnabled` を `rule` に替える(§3.7.1 と同じ扱い)。`CandidateStat` を直書きした `sampleCand`(34 行付近)に `acceptance` を足す。期待値は変えない(§4) |
| `EnginePremiseProps` の `premise` を直書きしているテスト(`engine-view.test.tsx` 42・353・369 行付近、`src/ui/screen/AppHeader.test.tsx` 313 行付近の `<EngineView>` の `premise`) | 修正 | `nukiEnabled` を消して `rule` を足す(§3.7.1 の扱い) |

**第6版の変更ファイル**(起点 `594eefa`。これ以外のファイルは変えない):

| ファイル | 種別 | 内容 |
| --- | --- | --- |
| `src/ui/engine/premise-rules.ts` | 修正 | 3種だけを出す。ツモ損の表記を「北家折半」「ロン折半」にする。`key` の型を3つにする。差分の6項目の判定と `YAKUMAN_VARIANT_KEYS` を消す(§3.7.2) |
| `src/ui/engine/premise-rules.test.ts` | 修正 | 190-T2-1〜T2-3 を書き直す(§3.10) |
| `src/ui/engine/engine-view.test.tsx` | 修正 | 190-T3-5 を書き直す(§3.10)。ほかのテストは変えない |

第6版で変えないもの: `EnginePremise.tsx`・`engine.css`(折り返しと固定時の非表示の規則はそのまま)・`SummaryCard.tsx`・`EngineScreen.tsx`・`EngineScreen.test.tsx`(190-T4-1 の期待値「赤2」「共通役牌」は第6版でもそのまま成り立つ)・`src/core/`・`docs/mahjong-rules.md`。

**同じ表記を使うほかの場所(第6版では変えない。R6-2)**: ツモ損の「北家分折半」「ロン打点折半」は次で使われている(§2 E9 の `git grep`)。これらは**変えない**。第6版の後は、**計算画面のピルだけ**が「北家折半」「ロン折半」になり、ほかの画面と表記が違う(オーナー確定 2026-12-01「ピルだけ」。R6-2)。

| 場所 | 使い方 |
| --- | --- |
| `src/core/rule-items.ts` 86・87 行(`RULE_ITEMS` の `tsumoLoss` の選択肢) | ラベルの正本。下の3画面がここから引く |
| 設定画面(`src/ui/settings/RuleSection.tsx` が `RULE_ITEMS` を描く) | 選択肢の名前 |
| 点数表の画面(`src/ui/screen/ScoringTableScreen.tsx` の `getTsumoLossLabel`) | 方式の表示名 |
| ヘルプ(`src/ui/screen/HelpScreen.tsx` が `RULE_ITEMS` のラベルを引く) | ルール項目の説明 |
| `src/core/rule.ts`・`src/ui/result/hora-summary.ts`・`src/ui/result/hora/format.ts`・`src/ui/screen/scoring-table.css` | コメントだけ |
| テスト(期待値): `RuleSection.test.tsx`・`settings-logic.test.ts`・`ScoringTableScreen.test.tsx` | 設定画面・点数表の表示の期待値 |
| テスト(テスト名・コメントだけ): `src/core/payment.test.ts`・`scoring-table.test.ts`・`hora-summary.test.ts`・`hora/format.test.ts` | ルールの名前として書いているだけ |
| `docs/mahjong-rules.md`・`docs/requirements.md`・`docs/issues-draft.md`・`docs/license-policy.md` | ルールの名前 |

変えないもの: `wasm/`・`src/ui/engine/EngineView.tsx`・`src/ui/result/slots.tsx`・`src/core/`・`src/engine/engine.test.ts`・ヘルプ(変えない。§3.9)・`docs/mahjong-rules.md`(統括が §3.8 の節を設計書と同じブランチで追記する。製造担当は触らない)。

**コメントの表記(必須)**: `src/` 配下のコード・CSS のコメントと文字列には `#190` と書かず、「Issue 190」と書く(既存テスト U-12 の `/#[0-9a-fA-F]{3,8}\b/` に当たるため。対象は少なくとも `src/ui/engine/` 配下と `src/ui/screen/EngineScreen.tsx`。ほかのファイルも同じにそろえる)。テストの名前の頭の `190-` はこの規則に当たらない。

### 3.2 型

```ts
// src/engine/types.ts
import type { Tile, TileAvailability } from '../core/tile';

export interface CandidateStat {
  // …既存…
  /**
   * 受け入れ(Issue 190)。山に残る枚数が1枚以上の牌だけ。牌の添字の昇順で、五は非赤 → 赤の順
   * (赤と非赤は別の要素)。種類数・合計は UI で summarizeAcceptance が数える
   */
  acceptance: TileAvailability[];
}
```

`EngineComputeMeta` に `acceptanceMs: number`(全候補の受け入れの計算にかかった ms の合計。`performance.now()` の差)を足す。`elapsedMs` には従来どおり受け入れの計算も含まれる。

### 3.3 受け入れの計算(`src/engine/acceptance.ts`)

```ts
export interface AcceptancePolicy {
  /**
   * H4-2: 抜きドラ設定で、向聴を下げる北を数えない(エンジンは北を引くと抜くため)。
   * 聴牌の候補の北待ちは数える(H4-1: 役の有無を問わず和了形になる牌はすべて数える)
   */
  excludeNukiNorth: boolean;
}

/** H4 の確定値(2026-11-30 オーナー回答。§3.3 の表) */
export const ACCEPTANCE_POLICY: Readonly<AcceptancePolicy> = Object.freeze({
  excludeNukiNorth: true
});

export interface AcceptanceArgs {
  /** 打牌後の13枚(13枚入力はその手)の枚数配列 */
  counts: TileCounts;
  /** counts の向聴(0〜3) */
  shanten: number;
  /** compute.ts の u0 */
  u0: ArrayLike<number>;
  /** redBaselineOf(...).availableRed */
  availableRed: { p: number; s: number };
  nukiMode: boolean;
  policy: AcceptancePolicy;
  /** calc_shanten_sanma(Uint8Array.from(c), meldsM) を包んだもの */
  shantenOf: (counts: TileCounts) => number;
}

export function acceptanceOf(args: AcceptanceArgs): TileAvailability[];
```

手順:

1. 三麻の牌の添字 `i`(`isSanmaIndex`)を昇順に見る。`u0[i] === 0` なら飛ばす(このとき手の中の枚数は4未満であることも保証される)
2. `counts` に `i` を1枚足した配列の向聴 `s'` を `shantenOf` で求め、`s' < shanten` でなければ飛ばす(聴牌の候補では `s'` が負=和了形。役の有無は見ない。H4-1=A)
3. 方針による除外: `shanten > 0` かつ `nukiMode` かつ `policy.excludeNukiNorth` かつ `i` が北の添字 → 飛ばす(H4-2=A'。聴牌の候補〔`shanten === 0`〕の北待ちは除外しない)
4. 枚数 `u = u0[i]`。五p(添字13)・五s(添字22)は `red = min(u, availableRed[suit])`、`nonRed = u − red` とし、`nonRed > 0` なら非赤、`red > 0` なら赤の要素を、この順に出す。ほかは `countsIndexToTile(i)` と `u`

`compute.ts` からの呼び方: 探索のグループのループ(`for (const [sRef, group] of searchGroups)`)の中で、`solve` の後、`group` の各候補の `statsByCandIdx[cand.index]` を作るところで `acceptanceOf` を呼び、`acceptance` に入れる。`availableRed` は既にある `redBase.availableRed`、`nukiMode` は既にある `nukiMode`。`shantenOf` は `c => calc_shanten_sanma(Uint8Array.from(c), meldsM)`。呼び出しの前後を `performance.now()` で測って `meta.acceptanceMs` に足す。並べ替え(14枚の期待値順)は従来どおりループの後。

**H4 の確定値(2026-11-30 オーナー回答)**

| 論点 | 確定した案 | 実装 | 根拠 |
| --- | --- | --- | --- |
| H4-1 聴牌の候補 | A: 役の有無を問わず、和了形になる牌をすべて数える(F1 の待ちと同じ) | 手順2の `s' < shanten` だけで決まる。役の判定はしない(方針の項目も持たない) | オーナーの確定(2026-11-30)。取り込み元の livewing/mahjong-calc(本リポジトリの F1。`src/core/tile/shanten.ts` の `waitingTiles`)の待ちと同じく形だけで数える。参考(首席保管の受け入れの数え方の調査。設計担当は直接確かめていない): 他の先行実装も形だけで数えるとされる |
| H4-2 抜きドラの北 | A': 抜きドラ設定では、向聴を下げる北を受け入れに数えない。聴牌の候補の北待ちは H4-1 に従って数える | `excludeNukiNorth: true`。手順3の1行だけが効く(`shanten > 0` のときだけ北を除く) | **オーナーの仕様判断(2026-11-30。読み方もオーナーが了承)**。理由: 計算画面の受け入れは和了率・聴牌率と並ぶ数字なので、エンジンの扱いに合わせる。エンジンは、聴牌していないときに北を引くと常に抜いて補充する(`wasm/engine/src/dp.rs` 223〜229 行、`search.rs` の非聴牌の遷移から北を除く分岐)ので、北では向聴が下がらない。聴牌しているときは、役のある和了になる北は抜かずに和了し(`dp.rs` 169〜178 行の `v > 0.0`)、役のない北待ちのときだけ抜いて補充する(179〜186 行)。そのため聴牌の候補の北待ちは数える(役のない北待ちも H4-1 に従って数える)。参考(首席保管の受け入れの数え方の調査。設計担当は直接確かめていない): 先行する他の実装は北を形どおり数えるとされ、他実装の出典では確定できない |

- 13枚の聴牌のカード(`TempaiBody`)の待ちも `acceptance` を出すので、役のない待ちも出る(H4-1=A)
- `acceptance.test.ts` では、H4-2 の除外を `excludeNukiNorth` の引数で明示して `true`・`false` の両方を検証する(§3.10 T1-4)。確定値 `ACCEPTANCE_POLICY` を確かめるのは T1-6

### 3.4 13枚入力のカード(H1=A・H2・H3・H8)

#### 3.4.1 置き場所と部品

`EngineResult` の13枚入力の分岐で、`<EngineSummary …/>` の直後に置く。計算後(`run.status === 'done'`)だけ描かれる(`EngineResult` 自体が done のときだけ描かれる)。

```tsx
<div className="engine-acceptance">
  {current.shanten === 0 ? (
    <TempaiBody tileAvailabilities={current.acceptance} />
  ) : (
    <ShantenBody shanten={current.shanten} tileAvailabilities={current.acceptance} />
  )}
</div>
```

- `onTsumo`・`onOpenEngine` は渡さない(H8。牌のタップと「計算」ボタンを出さない)
- 見出し(`ShantenBody` の `N向聴`+`M種 N枚`、`TempaiBody` の `聴牌`)は部品のまま。`TempaiBody` で山に残る待ちがないときは部品のとおり「和了牌なし」
- `ShantenBody`・`TempaiBody` は `src/ui/result/slots.tsx` から import する(export 済み。`slots.tsx` は初回 JS に既にある)

#### 3.4.2 スタイル

```css
.engine-acceptance {
  padding: 0.75rem;
  background-color: var(--md-sys-color-surface-container);
  border-radius: var(--md-sys-shape-corner-medium);
}
```

`.engine-summary__item` と同じ背景・角丸・余白にそろえる。`.engine-result` の中で `.engine-summary` の下に全幅で並ぶ(`.engine-result` の既存の gap に従う)。牌の大きさは `result.css` の `.result-body { --tile-width: 1.5rem }`(主画面と同じ 24×32px)。


### 3.5 14枚の候補行(H5)

`.engine-candidates__tile` の中を次の構成にする(縦線・牌は従来どおり)。

```tsx
<span className="engine-candidates__tile">
  <span className="engine-candidates__mark" … />
  {discard ? <Tile tile={discard} /> : null}
  <span className="engine-candidates__info" data-back={back ? 'true' : 'false'}>
    {back ? <span className="engine-candidates__chip">向聴戻し</span> : null}
    <span className="engine-candidates__acceptance tabular-nums">
      {kinds}種 {total}枚
    </span>
  </span>
</span>
```

- `back` は従来の `isShantenBack(candidate, candidates)`。`kinds`・`total` は `summarizeAcceptance(candidate.acceptance)`
- 表記は `${kinds}種 ${total}枚`(半角スペース1つ。`ShantenBody` と同じ)。0件なら「0種 0枚」

```css
/* 1列目(6.5rem)の中に収める。文字があふれたときに __info の scrollWidth > clientWidth で検知できるようにする */
.engine-candidates__tile {
  min-width: 0;
}

.engine-candidates__info {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
  min-width: 0;
}

.engine-candidates__acceptance {
  font-family: var(--md-sys-typescale-label-small-font);
  font-size: var(--md-sys-typescale-label-small-size);
  line-height: var(--md-sys-typescale-label-small-line-height);
  white-space: nowrap;
  color: inherit;
}
```

- `.engine-candidates__tile { min-width: 0; }` は既存の規則を書き換えず、末尾のブロックに同じセレクタの規則として足す(§4)。グリッドの項目の既定の `min-width: auto` のままだと、文字が 104px を超えたとき1列目そのものが広がり、`__info` の `scrollWidth === clientWidth` になってあふれを見逃す(レビュー P2-2)
- 文字の大きさはチップと同じ `label-small`(11px・行高 16px)。色は行の色を継ぐ(上位5行の染めの `--tint-fg` を含む)
- 寸法の見積もり(実挙動未確認): 1列目 104px − 縦線 4px − 牌 28px − gap 4px×2 = **64px** が `__info` の幅。「27種 108枚」は漢字 11px×2 + 数字 6.6px×5 + 空白 約 3px ≈ 58px で入る見込み。2段の高さは 16 + 2 + 16 = 34px で、行の中身の高さ 40px(`min-height: 3rem` − 上下の余白 8px)に収まり、行の高さは変わらない見込み
- 入らなかったときの扱いは検収で判断せず、統括に報告する(§5 M3-2。設計を改訂して決める)

### 3.6 14枚の見出しの向聴(H6)

`EngineCandidates` の見出しの1列目 `<span aria-hidden="true" />` を次に替える。

```tsx
<span className="engine-candidates__shanten">{shantenLabel(minShanten)}</span>
```

- `minShanten = Math.min(...candidates.map(c => c.shanten))`。`shantenLabel(0) = '聴牌'`、`n ≥ 1` は `${n}向聴`。関数は `EngineResult.tsx` 内に置いてよい
- `aria-hidden` を付けない(読み上げの対象)
- スタイル: `.engine-candidates__sort` と同じ `label-medium` の4項目(font・size・line-height・weight)、`color: var(--md-sys-color-on-surface-variant)`、`padding-inline-start: 0.5rem`(縦線 4px + gap 4px。牌の左端にそろえる)

### 3.7 ルールの表示(H7)

#### 3.7.1 配置

- `EnginePremiseProps` に `rule: Rule` を足し、**`nukiEnabled` をやめる**。`EnginePremise` の中で `isNukiEnabled(rule)`(`src/ui/state/app-state.ts`。初回 JS に既にある)から求め、`SummaryStatusRow` の `nuki` に渡す(`isNukiEnabled(rule) ? nuki : undefined`。従来と同じ)。`EngineScreen` は `nukiEnabled: isNukiEnabled(app.rule)` の行を `rule: app.rule` に替える
- テストのフィクスチャの扱い(期待値は変えない):
  - `engine-view.test.tsx` 42 行付近(`view()` の既定値)と 353 行付近: `nukiEnabled: true` を `rule: DEFAULT_RULE` に替える(`DEFAULT_RULE.north` は `'nukidora'` なので同じ意味)
  - `engine-view.test.tsx` 369 行付近(「共通役牌モード(nukiEnabled=false)では北の表示自体を出さない」): `nukiEnabled: false` を `rule: { ...DEFAULT_RULE, north: 'yakuhai' }` に替える。期待値(`抜き北` と `北 ` を含まない)はそのまま成り立つ(「共通役牌」のピルは `北 ` を含まない)。テスト名の「(nukiEnabled=false)」は「(rule.north='yakuhai')」に直してよい
  - `src/ui/screen/AppHeader.test.tsx` 313 行付近の `<EngineView … premise={{ … nukiEnabled: true }}>`: `nukiEnabled: true` を `rule: DEFAULT_RULE` に替える
- `SummaryStatusRow` に `extra?: React.ReactNode` を足し、`.summary-card__counters` の中で、積み棒・供託(`showCounters`)の後、北のピルの前に描く
- `EnginePremise` は `premiseRuleLabels(rule)` の各要素を `extra` に次の形で並べる

```tsx
<span
  className="summary-card__pill engine-premise__rule"
  data-keep-stuck={item.keepWhenStuck ? 'true' : 'false'}
>
  <span className="summary-card__count">{item.label}</span>
</span>
```

- 並び(確定。2026-11-30。第6版で差分の項目を除く): 赤ドラ → ツモ損(所定値と違うときだけ)→ 共通役牌(共通役牌の設定のときだけ)→ 北 n(抜きドラの設定のとき。従来のピル)。北は従来どおり右端。共通役牌と北 n は同時に出ない
- 固定中に残るのは、ツモ損のピル(出ているとき)と、共通役牌のピルまたは「北 n」だけ(R6-4 で変えない)。所定値のルールではツモ損のピルが出ないので、固定中は「北 n」だけになる
- 第6版で、ピルは多くて3つになり、375px 以上では固定前も1行に収まる(§1.3.1 の計算)。下の CSS は第6版でも変えない(折り返しの規則は 320px で最長の組み合わせを折り返すために残す)
- 折り返し(H7-1 C)と固定時の非表示:

```css
.engine-premise .summary-card__status {
  align-items: flex-start;
}
.engine-premise .summary-card__winds {
  flex: none;
}
.engine-premise .summary-card__counters {
  flex: 1 1 0;
  min-width: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
  row-gap: 0.25rem;
}
.engine-premise__rule {
  white-space: nowrap;
}
.engine-card[data-stuck="true"] .engine-premise__rule[data-keep-stuck="false"] {
  display: none;
}
```

- ピルの色は既存の `.engine-premise .summary-card__pill`(通常・固定中の2通り)に従う。新しい色は足さない

#### 3.7.2 表記の対応表(`src/ui/engine/premise-rules.ts`)

第6版で3種だけにした(R6-1・R6-2)。

```ts
export interface PremiseRuleLabel {
  // 並び(出力順)と同じ順に書く: 赤 → ツモ損 → 北の扱い(共通役牌)
  key: 'red' | 'tsumoLoss' | 'north';
  label: string;
  /** 固定状態でも出すか(H7-1: ツモ損と共通役牌だけ true) */
  keepWhenStuck: boolean;
}
export function premiseRuleLabels(rule: Rule): PremiseRuleLabel[];
```

| 項目(**この表の行の順が出力の順**) | 出す条件 | 選択肢 → 表記 | `keepWhenStuck`(固定中) | 根拠 |
| --- | --- | --- | --- | --- |
| 赤ドラ `red` | 常に | `0`(赤なし)→「赤なし」、`1`(2枚)→「赤2」、`2`(4枚)→「赤4」 | `false`(隠す) | H7-3 の例(第6版で変えない) |
| ツモ損 `tsumoLoss` | 所定値(`'loss'`)と違うとき | `'north-split'`→**「北家折半」**、`'ron-split'`→**「ロン折半」**。`'loss'`(ツモ損あり)は出さない | `true`(出す) | 表記は R6-2(2026-12-01。H7-3 の表記をオーナーが変えた)。所定値のとき出さないのは 2026-11-30 オーナー回答 |
| 北の扱い `north` | `'yakuhai'` のとき | 「共通役牌」。`'nukidora'` は表の要素を出さず、従来の「北 n」のピル | `true`(出す) | H7-2 |
| 喰い断・切り上げ満貫・数え役満・連風牌の雀頭・ローカル役・役満まわりの5項目(役満の複合・国士無双十三面待ち・四暗刻単騎・大四喜・純正九蓮宝燈) | **出さない**(第6版) | — | — | R6-1(2026-12-01) |
| 一発・オープン立直・本場・供託 | 出さない | — | — | H7-4(エンジンの計算に使わない) |

- 関数の仕様: 戻り値は、`red` の要素(常に1つ)、`tsumoLoss` の要素(0か1つ)、`north` の要素(0か1つ)をこの順に並べた配列。長さは1〜3。差分の6項目の値は戻り値に影響しない(引数の `rule` のそれらの項目を見ない)
- 所定値との比較は従来どおり `rule.tsumoLoss !== DEFAULT_RULE.tsumoLoss`・`rule.north !== DEFAULT_RULE.north` で書き、所定値をコードに再度直書きしない
- 製造で消すもの: 喰い断〜役満まわりの6つの `if` と、定数 `YAKUMAN_VARIANT_KEYS`。`TSUMO_LOSS_LABELS` の値を短い表記に替える。関数の JSDoc の「赤 → ツモ損 → 差分 → 共通役牌」を「赤 → ツモ損 → 共通役牌」に直し、差分の項目を出さないことを1行書く(このとき長い表記「北家分折半」「ロン打点折半」と差分の6項目の名前〔喰い断・切り上げ満貫・数え役満・連風・ローカル役・多倍役満〕を、コメントを含めて `premise-rules.ts` の中に書かない。§5.5 V1 の grep が `premise-rules.ts` 全体を見るため。書きたいときは「`rule-items.ts` の名称を計算画面用に縮めたもの」「段位戦ルールとの差分の項目」と書く)
- すべて所定値のときは「赤2」と「北 n」だけになり、プリセット名は出さない(H7-4)
- 表示の組み合わせ: 赤3通り × ツモ損3通り × 北の扱い2通り = **18通り**。旧差分の6項目(役満まわりの5項目は「すべて所定値 / すべて `false`」の2通りに束ねて1項目と数える)の有無(64通り)を掛けたルールの組み合わせは 1,152通りだが(役満まわりの5項目を独立に数えた組み合わせや、一発・本場などの対象外の項目は含まない。役満まわりの5項目の個別の検証は T2-2)、表示は18通りのどれかになる(§3.10 T2-3 で全数を確かめる)
- UI 文言(監修の対象): 「赤なし」「赤2」「赤4」「北家折半」「ロン折半」「共通役牌」「聴牌」「N向聴」「M種 N枚」(第6版で「北家分折半」「ロン打点折半」「喰い断なし」「切り上げ満貫」「数え役満なし」「連風2符」「ローカル役あり」「多倍役満なし」を計算画面から外す)

#### 3.7.3 (第6版で廃止)「多倍役満なし」の組み合わせごとの表記

第6版(R6-1)で「多倍役満なし」のピルを出さなくなったため、この節(第4版で確定した Y0〜Y4 の表と `key: 'yakumanVariants'`)は廃止する。第5版までの内容は git の履歴(`594eefa` の本設計書)で参照できる。

### 3.8 `docs/mahjong-rules.md` への追記の文案(確定。統括が設計書と同じブランチで追記する。製造担当は書かない)

§2a(牌山)の後に、次の節を足す。統括が `docs/mahjong-rules.md` に追記済みの §2b(44〜49 行)と一字一句同じにしてある(どちらかを直すときは両方を直す)。

```markdown
## 2b. 受け入れ(確率・期待値の計算画面)

- 【確定】確率・期待値の計算画面の「受け入れ」は、打牌後の13枚(13枚入力はその手)に、山に残る牌を1枚加えたとき、向聴数(一般形・七対子・国士無双の最小)が下がる牌とする(Issue #190。オーナー確定 2026-11-30)
- 【確定】種類数は赤五と通常の五を区別しない。枚数は、各牌4枚(うち五筒・五索の赤はルールの赤の枚数、非赤はその残り)から、打牌前の手牌・副露・ドラ表示牌・抜き北を引いた数とする。捨てた牌は山に数えない。裏ドラ表示牌は引かない(Issue #190。主画面の有効牌とは数え方が違うことがある。最小向聴の打牌では捨てた牌の扱いで枚数は変わらず、差が出るのは向聴戻しの候補)
- 【確定】聴牌の候補(打牌後0向聴)の受け入れは、役の有無を問わず、和了形になる牌すべてとする(Issue #190。オーナー確定 2026-11-30。取り込み元の livewing/mahjong-calc の待ちと同じく、形だけで数える)
- 【確定】抜きドラの設定では、向聴を下げる北を受け入れに数えない。計算画面のエンジンは、聴牌していないときに北を引くと抜いて補充するため(Issue #138)、北では向聴が下がらないことに合わせる。聴牌の候補の北待ちは、前項に従って数える。エンジンも聴牌では、役のある和了になる北を抜かずに和了する(Issue #138)。主画面の有効牌は、北を形どおり数える(Issue #190。オーナーの仕様判断 2026-11-30。読み方はオーナーが了承 2026-11-30)
```

- 根拠は、オーナーの確定と仕様判断、取り込み元の livewing/mahjong-calc、#138 のエンジン仕様だけにした(レビュー P1-1)。ほかの実装についての調査(首席保管)は、§3.3 に「参考」として残した

### 3.9 ヘルプ

変えない(確定。2026-11-30 オーナー回答。受け入れの数え方の説明は足さない)。

### 3.10 テスト

テストの名前の頭に `190-` を付ける。

| ID | ファイル | 内容 |
| --- | --- | --- |
| T1-1 | `acceptance.test.ts` | **コアとの一致(独立の実装を出典にする。07号)**: 13枚入力の手(1〜3向聴を各1以上、七対子の向聴が最小になる手を1つ、五p・五s を含み赤の設定が 2枚 の手を1つ。副露なし・抜き北なし・裏ドラなし・北を含まない手)を、**ルールを `{ ...DEFAULT_RULE, north: 'yakuhai' }`(赤の手だけ `red` も明示)にして**(抜きドラの設定では H4-2=A' のとき北の扱いがコアと分かれ、北を持たない手でも七対子・国士の有効牌に北が入りうるため。抜きドラの北は T1-4 で検証する)、`computeEngine` の `candidates[0].acceptance` が、主画面のコアの結果(`src/core/result.ts` の `generateResult` の向聴の結果の `tileAvailabilities` から `count > 0` だけを取ったもの)と、牌と枚数・並びまで一致する。コメントに「出典: コアの有効牌(livewing 由来の独立実装)」と書く |
| T1-2 | 同上 | **捨てた牌は山に数えない**: 14枚入力の各候補 `d` の `acceptance` が、「`d` を除いた13枚を手、ドラ表示牌に `d` を足した」13枚入力の `acceptance` と一致する(ドラ表示牌は山から引かれるが受け入れの判定には効かないため、同じ山になる)。少なくとも2つの14枚の手(`BENCH_HANDS_14` の C-03・C-09)で。受け入れは `remainingDraws` に依存しないので、所要を抑えるため `remainingDraws: 1`・`diffSlack: 0` でよい |
| T1-3 | 同上 | **三麻の不変条件(07号)**: T1-1・T1-2 のすべての結果に、萬子の 2〜8 が現れない。どの要素も `count ≥ 1` |
| T1-4 | 同上 | **H4-2(北の除外)の引数の両方**: 抜きドラの設定で北1枚を含む1向聴以上の13枚の手について、`acceptanceOf` を `excludeNukiNorth: true` で呼ぶと北が含まれず、`false` で呼ぶと北が含まれる |
| T1-5 | 同上 | **聴牌の候補は役の有無を問わず和了形の牌すべて(H4-1=A)**。主画面のコアは、13枚の聴牌では役の有無によらず `generateResult` が `{ type: 'hora-shanten', info: { type: 'hora', hora } }` を返す(`type: 'tempai'` は入力途中のときだけで、`computeEngine` の対象外)。そこでコアの和了の結果から待ちを組んで照らす: (1) 副露ありで役のない聴牌の13枚(例: ポン 1m、手 `123p789p22s78s`、待ち 6s・9s。五を含まない手にして赤の分け方を避ける)を、`riichi: 'none'` の状況・`{ ...DEFAULT_RULE, north: 'yakuhai' }` で `generateResult` に通し、`info.type === 'hora'` で全要素が役なし(`isNoYaku`)であることを確かめる。`info.hora` の和了牌を重複なく集め、各牌の山の残りを `tileAvailableCount`(見えている牌は手牌・副露・ドラ表示牌)で求めた `TileAvailability[]`(`count > 0` だけ、`compareTiles` の順)を期待値とし、同じ手・同じルールの `computeEngine`(`remainingDraws: 1`)の `candidates[0].acceptance` と牌・枚数・並びまで一致する。牌姿と、役がないことの根拠(`docs/mahjong-rules.md` §4 の該当行)をコメントに書く (2) 北の単騎待ち: 抜きドラの設定(`DEFAULT_RULE`)で、ポン 1m、手 `123p456p789s4z`(北の単騎。北以外では和了形にならない)の13枚を `computeEngine` に通し、`acceptance` が北1種だけ(枚数は 4 − 手の北1枚 = 3)になる(聴牌の候補の北待ちは除外しない)。この手が実際に `computeEngine` で `type: 'ok'` になることを先に確かめ、ならなければ同じ条件を満たす別の手に替えて、その旨をコメントに書く |
| T1-6 | 同上 | `ACCEPTANCE_POLICY` が `{ excludeNukiNorth: true }`(§3.3 の確定値)と一致する |
| T1-7 | 同上 | 赤の分け方(2つに分ける): (a) 非赤と赤が両方とも山に残る手(赤の設定 2枚〔`red: 1`〕で手に赤五p なし、または赤の設定 4枚〔`red: 2`〕で手に赤五p 1枚)で、五p が受け入れになる手について、五p の要素が「非赤 → 赤」の順に2つに分かれ、赤の要素の枚数が `availableRed.p`、非赤が `u0[13] − availableRed.p` に一致する (b) 赤の設定 2枚で手に赤五p 1枚(`availableRed.p = 0`)の手について、五p の要素が非赤の1つだけで、赤の要素が出ない |
| T2-1 | `premise-rules.test.ts` | (第6版で書き直す)§3.7.2 の表の出す3行の全選択肢を1つずつ、`toEqual` で要素(`key`・`label`・`keepWhenStuck`)まで検証する(`DEFAULT_RULE` から1項目だけ変えた Rule)。`DEFAULT_RULE` そのままでは `[{ key: 'red', label: '赤2', keepWhenStuck: false }]`。`red: 0`→「赤なし」、`red: 2`→「赤4」。**短い表記**: `tsumoLoss: 'north-split'` で2番目の要素が `{ key: 'tsumoLoss', label: '北家折半', keepWhenStuck: true }`、`'ron-split'` で `{ key: 'tsumoLoss', label: 'ロン折半', keepWhenStuck: true }`。`north: 'yakuhai'` で `{ key: 'north', label: '共通役牌', keepWhenStuck: true }`。一発・オープン立直・本場・供託を変えても `[赤2]` のまま(第5版の該当部分を残す) |
| T2-2 | 同上 | (第6版で書き直す。第5版の Y0〜Y4 の検証は消す)**差分の6項目を変えてもピルが出ない**: `DEFAULT_RULE` から次の各1項目だけを変えた Rule のそれぞれで、`premiseRuleLabels` の戻り値がリテラル `[{ key: 'red', label: '赤2', keepWhenStuck: false }]` と `toEqual` で一致する(期待値を `premiseRuleLabels(DEFAULT_RULE)` の呼び出しで作らない。05号): `kuitan: false`、`roundedMangan: true`、`accumlatedYakuman: false`、`doubleWindFu: 2`、`localYaku: true`、`multipleYakuman: false`・`kokushi13DoubleYakuman: false`・`suankoTankiDoubleYakuman: false`・`daisushiDoubleYakuman: false`・`pureChurenDoubleYakuman: false`(役満まわりは5項目それぞれ1つずつ)。あわせて、これら10項目をすべて変えた Rule でも同じ。どの結果の `key` も `'red'`・`'tsumoLoss'`・`'north'` のいずれか |
| T2-3 | 同上 | (第6版で書き直す)**全組み合わせ(1,152通り)の出力と順(完全一致)**: 赤(`0`・`1`・`2`)× ツモ損(`'loss'`・`'north-split'`・`'ron-split'`)× 北の扱い(`'nukidora'`・`'yakuhai'`)× 差分の6項目の各「所定値 / 所定値と違う値」(64通り。役満まわりは「5項目すべて所定値 / 5項目すべて `false`」の2通りで1項目と数える)を入れ子のループで作り、各 Rule の `premiseRuleLabels(rule).map(x => x.label)` が、期待値 `[赤の表記, ...(ツモ損が 'loss' でなければ [短い表記]), ...(北が 'yakuhai' なら ['共通役牌'])]` と完全に一致する。期待値の表記はテストの中に文字で直書きする(`{0: '赤なし', 1: '赤2', 2: '赤4'}`・`{'north-split': '北家折半', 'ron-split': 'ロン折半'}`。`premise-rules.ts` の定数を import しない)。数えた組み合わせが 1,152 であることも `expect` で確かめる。代表として `{ ...DEFAULT_RULE, red: 2, tsumoLoss: 'north-split', kuitan: false, roundedMangan: true, accumlatedYakuman: false, doubleWindFu: 2, localYaku: true, multipleYakuman: false, north: 'yakuhai' }` が `['赤4', '北家折半', '共通役牌']` になることを、ループとは別の `expect` で書く |
| T3-1 | `engine-view.test.tsx` | 14枚: 各行に `M種 N枚`(半角スペース)が1つずつあり、値が `acceptance` から数えた種類数・合計(赤と非赤の五は1種)と一致する |
| T3-2 | 同上 | 向聴戻しの行は `.engine-candidates__info[data-back="true"]` の中にチップ → 受け入れの文字の順。ほかの行はチップがなく `data-back="false"` |
| T3-3 | 同上 | 見出しの1列目が `engine-candidates__shanten` で、最小向聴 1 なら「1向聴」、0 なら「聴牌」。`aria-hidden` を持たない |
| T3-4 | 同上 | 13枚: 1向聴以上なら `data-result-kind="shanten"`、0向聴なら `data-result-kind="tempai"` が `.engine-acceptance` の中に1つあり、`.engine-summary` より後にある。`button` 要素・「をツモ」の aria-label・「計算」の文字がその中にない。計算前(`run.status` が `idle`・`running`)には `.engine-acceptance` がない |
| T3-5 | 同上 | (第6版で書き直す)前提: 所定値のルール(`rule: DEFAULT_RULE`)で「赤2」と「北 n」がこの順に並び、ツモ損のピルはない。`tsumoLoss: 'north-split'` で「赤2」「北家折半」「北 n」の順。`rule: { ...DEFAULT_RULE, north: 'yakuhai' }` で「北 n」(`aria-label="抜き北 …"`)がなく「共通役牌」がある。赤には `data-keep-stuck="false"`、ツモ損・共通役牌には `"true"`。**複合ルール**: `{ ...DEFAULT_RULE, tsumoLoss: 'ron-split', kuitan: false, localYaku: true, north: 'yakuhai' }` で、ピルの文字の並びが `['赤2', 'ロン折半', '共通役牌']` と完全に一致し、`data-keep-stuck` が `[false, true, true]`。**差分のピルが画面に出ない**: 差分の6項目をすべて変えた Rule(T2-2 の10項目をすべて変えたもの)でピルの並びが `['赤2', '北 0']` と完全に一致し、前提のカードの HTML(`extractPills` と同じく `<section class="engine-premise"…</section>` を切り出したもの)に `engine-premise__rule` のクラスを持つ要素がちょうど1つ(赤)だけある |
| T3-6 | 同上(CSS を文字列で読む既存の流儀) | `engine.css` に §3.5〜§3.7 の規則がある(`.engine-card[data-stuck="true"] .engine-premise__rule[data-keep-stuck="false"]` に `display: none`、`.engine-premise__rule` に `white-space: nowrap`、`.engine-candidates__acceptance` に `label-small` の3トークン、`.engine-candidates__tile` の追加の規則に `min-width: 0`、`.engine-premise .summary-card__counters` に `flex-wrap: wrap`) |
| T4-1 | `EngineScreen.test.tsx` | 画面から `EnginePremise` に `rule` が渡り、設定を共通役牌にすると「共通役牌」が出る |

**第6版での 190- のテストの扱い**(`594eefa` にある 190- のテストに対して):

| テスト | 扱い |
| --- | --- |
| 190-T2-1(`premise-rules.test.ts`) | **変える**。差分の6項目の `expect`(喰い断なし〜ローカル役あり)を消し、ツモ損の期待値を短い表記にする(上の表) |
| 190-T2-2(同) | **中身を替える**。Y0〜Y4 の検証(`assertYakumanOff`・`doubleKeys` を含む)を**消し**、差分の6項目でピルが出ないことの検証にする。テスト名は「190-T2-2: 差分の6項目を変えてもピルが出ない」の趣旨に直す |
| 190-T2-3(同) | **変える**。9要素の完全一致を消し、1,152通りの全数の検証と3要素の代表の検証にする。テスト名も直す |
| 190-T3-5(`engine-view.test.tsx`) | **変える**。「北家分折半」「ロン打点折半」の期待値を短い表記にし、複合ルールの期待値から差分のピルを除き、差分のピルが出ないことの検証を足す |
| 190-T1-1〜T1-7、190-T3-1〜T3-4・T3-6、190-T4-1 | **変えない**(T3-6 は CSS の規則の検査で、第6版は CSS を変えない。T4-1 の期待値 `['赤2', '共通役牌']` はそのまま成り立つ) |

消すテストはない(T2-2 は ID を残して中身を替える)。190- のテスト名の数は第6版の前後で同じ。

既存のテスト: `CandidateStat` のフィクスチャに `acceptance: []`(または検証に使う値)を足す。`premise` のフィクスチャは §3.7.1 のとおり `nukiEnabled` を `rule` に替える。既存の期待値は変えない(受け入れの追加で順位・確率・期待値は変わらない)。既存テスト U-12(色の直書きなし)はそのまま通ること(§3.1 のコメントの表記)。

## 4. 並行する #162 との関係

> **注記(設計承認時、2026-11-30)**: #162 は PR #192 として `d8ba36a` で `main` にマージ済みで、マージ後の `main` の該当ファイルは `584dbe3` と同じ内容である(統括が `git diff --stat 584dbe3 d8ba36a` が空であることを確かめた)。製造ブランチは `d8ba36a` から切るので、**rebase の工程はない**。この節と §3.1・§5 で「rebase 時」「rebase 後」と書いた作業(`engine-view-announce.test.tsx`・`AppHeader.test.tsx` 等のフィクスチャの更新、`162-` のテスト数の確認、必ず通すコマンド)は、**製造の中で行う**。`162-` のテスト数は `origin/main` と `HEAD` で比べる。下の「未マージ」「競合したら」の記述は、設計時の状況として残す

- #162(計算完了のチェック演出と reduced-motion)は別の統括が並行して設計・製造する。**製造は並行**(どちらも AGY に委託する予定)
- 検収は **#162 を先に行う**。#162 のマージ後に、#190 のブランチを `main` に rebase して競合を直す(Sonnet が担当)。その後に #190 を検収する(§5 の前提)
- #162 の設計書(`docs/design/issue-162-check-anim.md`)は**設計承認済み(2026-11-30)**。その 7章・8章と照らした(統括が確認)。#162 の変更: 新部品 `CompletionCheck`(`src/ui/expressive/`)、`circular-progress.css` の reduced-motion、`engine-run.ts` の新しい状態 `checking`、`use-engine-run.ts` の `finishCheck`、`EngineView.tsx` の計算中ブロック・`onCheckDone`、`engine.css` の `.engine-screen__elapsed` の直後への `.engine-screen__status` の追記、`EngineScreen.tsx` の `onCheckDone` の1行、新規テスト `src/ui/engine/engine-view-announce.test.tsx`(162-V3。happy-dom で `EngineView` を描画し、props の既定値を自前で持つ)、関連テスト。#162 は `EngineResult.tsx`・`chart-series.ts`・`src/engine/**` を変更禁止にしている
- **#162 の実際の変更(PR #192、ブランチ `feature/issue-162-check-anim`、HEAD `584dbe3`。未マージ。設計担当が `git diff --stat c5cab8b 584dbe3` と `git show 584dbe3:<ファイル>` で確かめた)**:
  - `engine-run.ts` の `EngineRunState` に `status: 'checking'`(`candidates`・`elapsedMs`・`key`・`waitedMs` を持つ)が加わる
  - `EngineViewProps` に `onCheckDone: () => void`(必須)が加わる
  - 読み上げ領域 `<p role="status" aria-live="polite" className="engine-screen__status">` が、計算中ブロック(`engine-screen__running`。チェックの `CompletionCheck` を含む)のすぐ後ろにある
  - `EngineView.tsx` の `../expressive` からの import 行が、Biome の整形で複数行に折り返されている(`CircularProgress`・`CompletionCheck`・`ConnectedButtonGroup`)
  - 新しいテスト `src/ui/engine/engine-view-announce.test.tsx` がある。`CandidateStat` を直書きした `sampleCand`(34 行付近)と、`premise: { …, nukiEnabled: true }`(56 行付近)・`onCheckDone: noop`(65 行付近)を持つ既定の props がある
  - そのほか: `engine.css` に 11 行の追加、`use-engine-run.ts`・`EngineScreen.tsx`(1 行)・`AppHeader.test.tsx`(1 行。`onCheckDone`)・`engine-view.test.tsx`・`engine-run.test.ts`・`EngineScreen.test.tsx` の変更、`src/ui/expressive/` の新部品とテスト
- **rebase 後のフィクスチャ(必須)**: #190 の側で `EngineView` を描画するテストのフィクスチャ(`src/ui/screen/AppHeader.test.tsx`・`src/ui/engine/engine-view.test.tsx` の `view()` の既定値・`src/ui/engine/engine-view-announce.test.tsx`)では、**`onCheckDone`(#162)と `rule`(#190。`nukiEnabled` は消す)の両方がそろう**こと。どちらかが欠けると `npm run typecheck` が通らない。`engine-view-announce.test.tsx` の `sampleCand` には `acceptance` を足す(`acceptance: []` でよい。#162 のテストの期待値は変えない)
- **`checking` のあいだは結果(候補表・13枚のカード)を出さない**(#162 の前提)。#190 の表示はすべて `EngineResult` の中にあり、`EngineResult` は `run.status === 'done'` のときだけ描かれるので、この前提は自然に満たされる。#190 は `run.status` で分岐する処理を足さない

重なりうるファイルと、競合を直すときの方針:

| ファイル | #190 の変更 | 競合時の方針 |
| --- | --- | --- |
| `src/ui/engine/engine.css` | 末尾に §3.4〜§3.7 の規則を1つのブロック(先頭に `/* Issue 190: 受け入れ・向聴・ルールの表示 */`。`#` を付けない。§3.1)で追記する。既存の規則は書き換えない(§3.5 の `.engine-candidates__chip` も変えない) | **両方の変更を残す**。#162 の追記は `.engine-screen__elapsed` の直後で、#190 はファイルの末尾なので、位置は重ならない見込み。競合したら #162 の規則は main のまま、#190 のブロックをファイルの末尾に置き直す。同じセレクタを両方が変えていたら、手で直さず統括に報告する |
| `src/ui/engine/EngineView.tsx` | **変えない** | 競合しないはず。競合したら #190 側が誤って触れているので、main(#162)の内容を採る。注(#162 の統括からの連絡): #162 は `EngineView.tsx` の import 行を、Biome の整形で複数行に折り返した。#190 は `EngineView.tsx` に触れないので競合しない |
| `src/ui/engine/EngineResult.tsx` | §3.4〜§3.6 | #162 は変更禁止にしているので、競合しない |
| `src/ui/engine/engine-view.test.tsx` | 190- のテストの追加、フィクスチャの `acceptance` | **両方のテストを残す**。`cand`・`done` 等の共通のヘルパーを #162 が変えていたら #162 の形を採り、`acceptance` を足し直す。#162 は `view()` の既定値の `onCancel: noop` の直後に `onCheckDone: noop` を足し、ファイルの末尾に `describe` を足す。#190 は `view()` の既定値のその隣に項目を足さない。末尾の `describe` が競合したら、両方を残す |
| `src/ui/screen/EngineScreen.tsx` | `premise` の `nukiEnabled` の行を `rule: app.rule` に替える | #162 は `onCancel={engine.cancel}` の直後に `onCheckDone={engine.finishCheck}` を足す。箇所が離れているので、競合したら両方の行を残す |
| `src/ui/screen/AppHeader.test.tsx` | 313 行付近の `<EngineView>` の `premise` の `nukiEnabled: true` を `rule: DEFAULT_RULE` に替える(§3.7.1) | #162 も同じ `<EngineView>` の呼び出しに必須の `onCheckDone` を足す。**両方を残す**(`premise` は #190 の形、`onCheckDone={noop}` は #162 の形)。どちらかを落とすと `npm run typecheck` が通らない |
| `src/ui/screen/EngineScreen.test.tsx` | フィクスチャ・T4-1 | #162 は末尾に `describe` を足す。競合したら両方を残す |
| `src/ui/engine/engine-view-announce.test.tsx` | #190 の製造時点ではない(#162 の新規) | rebase 後に、`premise` の `nukiEnabled` を `rule`(`DEFAULT_RULE` など同じ意味の値)に替え、`CandidateStat` を直書きした `sampleCand` に `acceptance` を足す。#162 のテストの期待値・件数は変えない。直さないと `npm run typecheck` と A7 が通らない |
| `src/ui/engine/engine-run.test.ts` | フィクスチャの `acceptance` | #162 は末尾に 162-R1〜R4 を足す。競合したら両方を残し、#162 のテストのフィクスチャにも `acceptance` を足す(型の必須項目のため) |

rebase 後に必ず通すコマンド(すべて成功すること。worktree に `wasm/*/pkg/` がなければ先に `npm run build:wasm`): `npm run lint` → `npm run typecheck` → `npm run format:check` → `npm test` → `npm run build`。さらに `git diff origin/main...HEAD --stat` に §3.1 にないファイル(統括のコミット分の `docs/design/issue-190-engine-acceptance.md`・`docs/mahjong-rules.md` を除く)がないこと、`git diff origin/main...HEAD -- src/ui/engine/EngineView.tsx` が空であることを確かめる。#162 のテストを消したり期待値を変えたりしていないことを、次の削除行で目視する(削除行が #190 のフィクスチャ更新〔`acceptance` の追加に伴う行の組み替え、`nukiEnabled` → `rule`〕だけであること):

```sh
git diff origin/main...HEAD -- src/ui/engine/engine-view.test.tsx src/ui/screen/EngineScreen.test.tsx src/ui/engine/engine-run.test.ts src/ui/screen/AppHeader.test.tsx src/ui/engine/engine-view-announce.test.tsx | perl -ne 'print if /^-(?!--)/'
```

あわせて `162-` で始まるテスト名の数が rebase の前後(`origin/main` と `HEAD`)で同じことを確かめる: `for r in origin/main HEAD; do git grep -c -E "162-[A-Z]+[0-9]" $r -- src | awk -F: '{s+=$NF} END {print s+0}'; done`(2つの数が等しく、0 でない)。

## 5. 受け入れ条件

> **第6版の再検収(2026-12-01)**: §5.1〜§5.4 は第5版の検収の手順(全項目合格済み)として残す。第6版の追加のコミットに対しては、**§5.5 の手順だけを直列で行う**(並列検収にしない)。第5版の各項目の扱いは次の表のとおり(全項目を1つずつ照らした)。
>
> | 第5版の項目 | 第6版の扱い |
> | --- | --- |
> | A1(変更ファイルの範囲) | 影響あり。V1 (1)(2) で `V6BASE..HEAD` について再検査する |
> | A2〜A5(型・受け入れの計算・`compute.ts`・`EngineResult.tsx`) | 影響なし。第5版の結果を使う(対象ファイルが変わらないことは V1 (1) の変更ファイルの一覧で確かめる。V1 (2) の対象パスには `src/engine/`・`EngineResult.tsx` は含まれない) |
> | A6(`premise-rules.ts`) | 影響あり。V1 (3)(4) で再検査する |
> | A7(`SummaryCard.tsx`・`EnginePremise.tsx`・`nukiEnabled`) | 影響なし。第5版の結果を使う(V1 (2) で両ファイルの差分が空であることを確かめる) |
> | A8(色の HEX・`#190` の直書き) | 影響あり。V1 (6) で `V6BASE..HEAD` の追加行について再検査する |
> | A9(`engine.css`) | 影響なし。第5版の結果を使う(V1 (2) で差分が空であることを確かめる) |
> | A10(Material Web の生タグ) | 影響なし。第6版は `.tsx` の非テストファイルを変えない(V1 (1)) |
> | A11(ホームディレクトリ名) | 影響あり。V1 (7) で `V6BASE..HEAD` の全ファイルの追加行について再検査する |
> | A12(テストの存在と既存の期待値) | 影響あり。V3 で再検査する |
> | A13(コミットの書式・署名) | 影響あり。V2 で第6版のコミットについて再検査する |
> | M1・M2(Worker の所要・初回 JS) | 影響なし。第6版は `src/engine/`・`wasm/`・初回 JS のファイルを変えない。第5版の記録を使う |
> | M3-1 (i)(ii)(候補行・13枚のカード) | 影響なし。第5版の結果を使う |
> | M3-1 (iii)(前提のカード) | 影響あり。V5・V6 に置き換える |
> | M3-2(最長の表記) | 影響なし。第5版の記録を使う |
> | M3-3(固定の振動) | 影響あり。V7・V8 に置き換える |
> | M4(後始末) | 影響あり。V9 に置き換える |
> | B1(lint・typecheck・format・test) | 影響あり。V3 で再実行する |
> | B2(190- のテストの通過) | 影響あり。V3 で再実行する |
> | B3(テストの有効性) | 影響あり。V4 に読み替える(下の B3 の行の注記) |
> | B4(ログの開始・終了の対応と M3 の照合) | 影響あり。V9 で V5〜V8 のログについて行う |
> | B5(三麻の不変条件) | 影響なし。第5版の結果を使う(受け入れの計算と表示は変わらない) |
> | B6(PR 本文) | 第5版の記載はそのまま。第6版の結果は V10 で PR に追記する |

### 5.1 共通の前提

- 検収の時点で #162 はマージ済みで、#190 のブランチは rebase 済み(§4)。基準は `origin/main`(以下 `BASE`)
- **並列検収(試行2回目)を適用する。** 理由: 測定(本番ビルド・vite preview で3つの画面幅・Worker の所要)が重く時間がかかる一方、レビューの項目の多く(差分の内容・grep・型)は `git show`/`git diff` だけで確かめられ、作業ツリーに触れない。両者は資源も作業ツリーも取り合わない
- (a) 検収担当が測定と並行して行う。**`git show`・`git diff`・`git log` だけを使う**(作業ツリーのファイルを読む `npm` 系・`vitest`・`biome` は使わない)
- (b) 測定担当が完了を報告した後に、検収担当が行う。測定担当の完了報告には、作業ツリーを戻したこと、`git diff --stat` と `git status --porcelain` が空であることを含める
- **人工的な負荷はかけない**(この Issue の測定は負荷を要しない)。統括は測定担当を呼ぶ前に、首席の了承を1回取る(測定の内容: 本番ビルド・vite preview での実測・Worker の所要の計測)。測定担当は M1 の前に、ロードアベレージの条件(1分平均 30 以下。超えていたら 30 以下になるまで最大 30 分待つ。`sysctl -n vm.loadavg | awk '{print $2}'`)だけを守る。もし測定担当が負荷のプロセスを起動する事情が生じた場合は、自分が起動した PID だけを止め、`pkill`・`pgrep -x` は使わない
- LOGDIR: 測定担当は Issue ごとに新しく作る: `LOGDIR="$(mktemp -d "${TMPDIR:-/tmp}/issue190-XXXXXX")"`。**絶対パスを報告に書く**。各項目の開始・終了に `@@start <ID>`・`@@end <ID>` の行と `uptime` をログに書く(テストの出力と重ならない目印)
- ログや出力の加工は `perl` か `awk` で書く(BSD と GNU の `sed` の差を避ける)
- 下の表の中のコマンドの `\|` は Markdown の表の都合で書いたもので、実行するときは `|` と読む(シェルのパイプも、`perl` の正規表現の「または」も同じ)
- 「grep が0件」の条件は、対象のパスと除外を各項目に書く。差分を検査するときは追加行(`^\+` で、`+++` の見出しを除く)だけを `perl` で見る。A11(ホームディレクトリ名)は設計書を含むすべてのファイルを対象にし、除外しない

### 5.2 (a) 測定と並行してよい読み取り専用の項目(検収担当)

| ID | 実行すること | 合格 |
| --- | --- | --- |
| A1 | `git diff --stat BASE...HEAD` と `git diff BASE...HEAD -- docs/mahjong-rules.md \| perl -ne 'print if /^[-+](?![-+]{2})/'` と `git log --format=%h%x09%an%x09%s BASE..HEAD -- docs/` | (1) 変更ファイルが §3.1 の表の範囲(`src/ui/engine/engine-view-announce.test.tsx` の rebase 時の修正を含む)に収まる (2) `wasm/`・`src/core/`・`src/ui/result/slots.tsx`・`src/ui/engine/EngineView.tsx` を含まない (3) 統括のコミット分として `docs/design/issue-190-engine-acceptance.md` と `docs/mahjong-rules.md` は含まれてよい。ただし `docs/mahjong-rules.md` の変更は §3.8 の節(`## 2b.`)の追加だけで、perl の出力に削除行(`-` で始まる行)がなく、追加行が §3.8 の文案の各行と空行だけ (4) `docs/` に触れたコミットが統括のコミットだけ(製造担当のコミットは `docs/mahjong-rules.md` に触れていない) |
| A2 | `git show HEAD:src/engine/types.ts` | `CandidateStat` に `acceptance: TileAvailability[]` があり、§3.2 の意味のコメントがある |
| A3 | `git show HEAD:src/engine/acceptance.ts` | §3.3 の `AcceptancePolicy`・`ACCEPTANCE_POLICY`・`acceptanceOf` があり、`ACCEPTANCE_POLICY` の値が §3.3 の表の確定値と一致する。手順1〜4 のとおり(u0 が 0 の牌を飛ばす、`s' < shanten`、方針の除外、五の赤と非赤の分け方) |
| A4 | `git show HEAD:src/engine/compute.ts` と `git diff BASE...HEAD -- src/engine/compute.ts` | 探索のグループのループの中(`solve` の後)で `acceptanceOf` に `u0`・`redBase.availableRed`・`nukiMode` を渡し、`statsByCandIdx` の各要素の `acceptance` に入れている(§3.3)。役の判定(`evaluateTempaiForm`・`evalCache` の参照)を受け入れの計算に足していない(H4-1=A)。`meta.acceptanceMs` を足している。探索・`solve`・確率・期待値の計算の行を変えていない |
| A5 | `git show HEAD:src/ui/engine/EngineResult.tsx` | §3.4.1(13枚のカード、`onTsumo`・`onOpenEngine` なし)、§3.5(`__info`・`__acceptance`・`summarizeAcceptance`)、§3.6(`__shanten`、`aria-hidden` なし)、`import '../result/result.css'` |
| A6 | `git show HEAD:src/ui/engine/premise-rules.ts` | §3.7.2 の表の全行と一致する(表記の文字・出す条件・`keepWhenStuck`)。所定値の比較が `DEFAULT_RULE` を参照している。**第6版**: `key` の型が `'red' \| 'tsumoLoss' \| 'north'` の3つだけで、ツモ損の表記が「北家折半」「ロン折半」、差分の6項目の判定と `YAKUMAN_VARIANT_KEYS` がない(§5.5 V1 で確かめる) |
| A7 | `git diff BASE...HEAD -- src/ui/screen/SummaryCard.tsx`、`git show HEAD:src/ui/engine/EnginePremise.tsx`、`git grep -n nukiEnabled HEAD -- src/ui/engine src/ui/screen/EngineScreen.tsx src/ui/screen/AppHeader.test.tsx` | `SummaryCard.tsx` は `extra` を足しただけで、既存の要素・クラス・aria-label を変えていない。`EnginePremiseProps` に `rule` があり、北の表示を `isNukiEnabled(rule)` で決めている。`git grep` は0件(`nukiEnabled` が計算画面から消えている。主画面の `HoraDetail` 等は対象外) |
| A8 | `git diff BASE...HEAD -- src/ui/engine/ src/ui/screen/EngineScreen.tsx ':(exclude)src/**/*.test.*' \| perl -ne 'print if /^\+(?!\+\+)/ && /#[0-9a-fA-F]{3,8}\b/'` | 0件(色の HEX の直書きなし。06号。既存テスト U-12 と同じくテストファイルは除外する。コメントの `#190` もここで検出される。§3.1 のとおり「Issue 190」と書いてあれば当たらない) |
| A9 | (1) `git diff BASE...HEAD -- src/ui/engine/engine.css \| perl -ne 'print if /^-(?!--)/'` (2) `git diff BASE...HEAD -- src/ui/engine/engine.css \| perl -ne 'print if /^\+(?!\+\+)/ && /[0-9]px\|[0-9]ms\|cubic-bezier\|rgba?\(/'` (3) `git show HEAD:src/ui/engine/engine.css \| perl -ne 'print "$.: $_" if /Issue 190/'` | (1) 0件(既存の行を消していない。§4) (2) 0件(px・ms・cubic-bezier・rgb の直書きなし。寸法は rem とトークン) (3) 1件以上で、その行以降がファイルの末尾まで #190 の規則だけ(追加は末尾の1ブロック) |
| A10 | `git diff BASE...HEAD -- 'src/**/*.tsx' ':(exclude)src/**/*.test.tsx' \| perl -ne 'print if /^\+(?!\+\+)/ && /<md-/'` | 0件(Material Web の生タグなし。06号。テストファイルは除外) |
| A11 | `git diff BASE...HEAD \| perl -ne 'print if /^\+(?!\+\+)/ && index($_, $ENV{HOME}) >= 0'` | 0件(ホームディレクトリ名の混入なし。設計書・docs を含む全ファイルの追加行が対象で、除外しない。設計書に書かれた文字列 `$HOME` は展開後の値と一致しないので当たらない) |
| A12 | `git show HEAD:src/engine/acceptance.test.ts`・`HEAD:src/ui/engine/premise-rules.test.ts`、`git diff BASE...HEAD -- src/ui/engine/engine-view.test.tsx src/ui/screen/EngineScreen.test.tsx src/ui/engine/engine-view-announce.test.tsx src/ui/engine/engine-run.test.ts src/ui/engine/chart-series.test.ts src/ui/screen/AppHeader.test.tsx` | §3.10 の T1-1〜T4-1 がそれぞれあり、T1-1 に出典のコメントがある。既存のテストの期待値の行を変えていない。例外は §3.1・§3.7.1 で許したものだけ: フィクスチャへの `acceptance` の追加、`premise` の `nukiEnabled` → `rule` の置き換え、テスト名の「(nukiEnabled=false)」→「(rule.north='yakuhai')」。**第6版**: T2-1〜T2-3・T3-5 が §3.10 の第6版の書き直しどおり(§5.5 V3 で確かめる) |
| A13 | `git log --format='%s%n%b' BASE..HEAD` | コミットの書式・署名が 01号どおり |

### 5.3 測定担当の項目(作業ツリーを使う。終わったら戻す)

| ID | 実行すること | ログ | 合格 / 記録 |
| --- | --- | --- | --- |
| M1 | **Worker の所要(受け入れの計算の増分)**。ロードアベレージの条件を確かめてから、一時テストファイル `src/engine/__tmp190_bench.test.ts` を作り、`computeEngine` を `onMeta` 付きで呼び、各回の `meta.acceptanceMs` と `elapsedMs` を `@@m1 {JSON}` の形で1行ずつ出す。条件は画面の「概算」と同じ `engineOptionsOf({ detailed: false, … })`(`src/ui/engine/engine-request.ts`: `tegawari: true, backtrack: true, diffSlack: 0, oneShantenSlack: true`)、`DEFAULT_RULE`、`remainingDraws: 18`。手と回数: `BENCH_HANDS_14` の C-03(14枚・向聴1と2の候補が混在)5回、C-09(14枚・3向聴、候補が最も多い)3回、`BENCH_HANDS` の S2-07(13枚)5回(入力の作り方は `engine.test.ts` の `benchSpecToInput` に倣う)。各 `it` に第3引数で `120_000` の期限を付ける(設計時の記録で C-03 概算は約 1.4 秒、C-09 概算は約 0.85 秒/回。`docs/research/issue-139-ui-build-record.md`)。「詳しく」(`diffSlack: 1`)は測らない: `acceptanceOf` は候補の13枚と `u0` だけで決まり `diffSlack` に依存せず、C-09 の詳しくは1回約 51 秒かかるため。`npx vitest run src/engine/__tmp190_bench.test.ts > "$LOGDIR/M1.log" 2>&1`。終わったらファイルを消す | `M1.log`。`@@m1` の行を `perl` で集めて中央値を求め、`M1-summary.txt` に書く | **記録**: 手ごとの `acceptanceMs` と `elapsedMs` の中央値、比率。目安(見積もり。実挙動未確認)は C-03・C-09 で `acceptanceMs` の中央値 50 ms 以下。超えたら不合格にせず統括に報告する |
| M2 | **初回 JS(09号)**。`npm run build:wasm`(未ビルドなら)→ `npm run build > "$LOGDIR/M2-build.log" 2>&1`。`dist/index.html` の `<script type="module" src>`・`modulepreload` の JS を `gzip -9 -c <file> \| wc -c` で測り合計する。あわせて `EngineScreen-*.js` と、`invalid-remaining-draws` を含む `compute-*.js` を測る | `M2.txt` | **記録**: 基準値は、rebase 後の `BASE`(#162 のマージ後の `origin/main`)を同じ方法で測った値とする(設計時の値は 131,369 B。§1.3 D1。#162 の分だけ変わりうる)。目標値は「その基準値 + 100 B」(積算した増分 +100 B: `SummaryStatusRow` の `extra` のみ。`slots.tsx` の部品は既に初回 JS にある)、実測値、増分、目標値との差。超過は不合格にしない。遅延チャンクの増分(見積もり: EngineScreen +1,500 B 前後、compute +500 B 前後)も記録する |
| M3-1 | **本番ビルドでの画面の実測**。M2 のビルドのまま、`npx vite preview --port <空いている番号> --strictPort` を自分でバックグラウンドで起動する(`npm run preview` は使わない。`npm` の子として `vite` が残ることがあるため)。起動後に `lsof -t -iTCP:<番号> -sTCP:LISTEN` で LISTEN している PID を控えて `M3-server.txt` に書く。ブラウザで `http://localhost:<番号>/mj-3player-calc/`(本番ビルドの base)を開いて計算画面へ進み、画面幅 360・375・430px で次を測る(`getBoundingClientRect` の値を `M3.json` に書く): (i) **14枚 C-03**(手 `23p067p34567s1z`〔`0p` は赤五筒〕、ポン 7z、ドラ表示牌 2s。`bench/engine/hands.ts` のコメントのとおり打牌後の向聴は 1 と 2 が混在し、向聴2 の 5p・6p・7p・5s が向聴戻しの行になる)の結果で、向聴戻しの行と通常の行の `.engine-candidates__row` の高さ、`.engine-candidates__info` の `scrollWidth`・`clientWidth`、`.engine-candidates__tile` の `right` と同じ行の最初の `.engine-candidates__value` の `left`、`.engine-candidates__shanten` の文字 (ii) **13枚 S2-07**(2向聴)の結果と、**13枚の聴牌** `11m123789p12379s`(8s のカンチャン待ち。`EngineScreen.test.tsx` の `HAND_13_TEMPAI`)の結果で、`.engine-acceptance` の位置(`.engine-summary` の下端より下)と幅(`.engine-result` と同じ)、中の `data-result-kind`(前者 `shanten`・後者 `tempai`)、牌の幅・高さ、`×n` の表示 (iii) 前提のカードの1行目の高さを、所定値のルールと、差分が5項目以上あるルール(設定画面でツモ損を北家分折半・喰い断なし・切り上げ満貫・数え役満なし・連風2符)で、スクロール前と固定中それぞれ。固定中は、縦にスクロールできる 14枚 C-03 の結果を表示した状態で、前提のカードがヘッダーの下に固定されるまでスクロールして測る(**第6版では (iii) を §5.5 V5・V6 に置き換える**) | `M3.json`・`M3-server.txt`・スクリーンショット | (i) 全幅で、行の高さが 48px(`min-height`)で戻しの行と通常の行が同じ。`__info` の `scrollWidth ≤ clientWidth`、`__tile` の `right` ≤ `__value` の `left`。戻しの行が4行ある。見出しに「1向聴」 (ii) 2向聴は見出し「2向聴」と「M種 N枚」、聴牌は見出し「聴牌」と待ちの牌・`×n`。牌が 24×32px、`result-body` のスタイル(見出しの書体・牌の間隔)が主画面の結果欄と同じに見える (iii) 所定値のルールでは、スクロール前は「赤2」「北 n」だけ、固定中は「北 n」だけが見える。差分のあるルールでは、固定中は赤・差分のピルが `display: none` で、「北家分折半」と「北 n」だけが見える。スクロール前は折り返しても全ピルが見え、ピルの中で文字が2行に割れず、カードの外にはみ出さない(第5版の基準。第6版では (iii) の合格は §5.5 V5・V6 による) |
| M3-2 | **最長の表記**。M3-1 の 360px の画面で、開発者ツールから任意の1行の `.engine-candidates__acceptance` の文字を一時的に「27種 108枚」に書き換え(DOM の一時変更。コードは変えない)、`__info` の `scrollWidth`・`clientWidth` と、`__tile` の `right`・同じ行の最初の `__value` の `left` を測る | `M3.json` | **記録**。`scrollWidth > clientWidth`、または `__tile` の `right` > `__value` の `left` なら不合格にせず、値を統括に報告する(§3.5) |
| M3-3 | 固定の振動の確認。375px で、ルールのピルが2行に折り返す設定にして、前提のカードが固定に入る境目の前後でゆっくりスクロールし、`.engine-card` の `data-stuck` の変化を記録する | `M3-stuck.log` | 境目を一方向に越えるときに `data-stuck` が1回だけ変わる(行き来しない)(第5版の基準。**第6版では §5.5 V7・V8 に置き換える**) |
| M4 | 後始末 | `M4.txt` | 一時テストファイルを消し、`M3-server.txt` に控えた PID だけを `kill` で止め、`lsof -t -iTCP:<番号> -sTCP:LISTEN` が空になったことを記録した(`pkill`・`pgrep -x` は使わない)。`git diff --stat` と `git status --porcelain` が空(`dist/`・`pkg/` は対象外)。LOGDIR の絶対パスを報告する |

### 5.4 (b) 測定の完了報告を受けてから行う項目(検収担当)

| ID | 実行すること | 合格 |
| --- | --- | --- |
| B1 | `npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test` | すべて成功 |
| B2 | `npx vitest run src/engine/acceptance.test.ts src/ui/engine/premise-rules.test.ts src/ui/engine/engine-view.test.tsx src/ui/screen/EngineScreen.test.tsx` の出力に、§3.10 の 190- の各テストが通過として現れる | T1-1〜T4-1 がすべて通過。既存の U-12 も通過(第6版では §5.5 V3 で再実行する) |
| B3 | **テストの有効性(05号)**。(1) **対照実験を先に行う**: `acceptance.ts` と `premise-rules.ts` の先頭に、意味を変えないコメント行(`// 190-control`)をそれぞれ1行足し、`npx vitest run src/engine/acceptance.test.ts src/ui/engine/premise-rules.test.ts` を実行して全件通過(SURVIVED)を確かめ、戻す。(2) 本番の判定: `acceptance.ts` の手順2の比較を一時的に `s' <= shanten` に変えて `npx vitest run src/engine/acceptance.test.ts` を実行し T1-1 が失敗することを確かめ、戻す。`premise-rules.ts` の「赤2」を一時的に別の文字にして `npx vitest run src/ui/engine/premise-rules.test.ts` で T2-1 が失敗することを確かめ、戻す。各段の後に `git diff --stat` を記録する | (1) 全件通過 (2) 2つとも失敗(KILLED)。戻した後に `git diff --stat` が空。対照実験を省いた判定は無効(05号)(第6版では §5.5 V4 に読み替える: `acceptance.ts` は第6版で変わらないので、その変異は再実行しない。`premise-rules.ts` の「赤2」の変異は、変異A〔短い表記を長い表記に戻す〕・変異B〔差分のピルを足し直す〕に替える。対照実験は先に行う) |
| B4 | 測定担当のログ(M1〜M4)を `perl -ne 'print if /^@@(start|end)/'` で開始・終了の対応を確かめ、M3 の値を設計の見積もり(§3.5)と照らす | M3-1・M3-3 が合格。M1・M2・M3-2 の記録が揃っている |
| B5 | 07号の三麻の不変条件: T1-3 の通過(B2)と、M3-1 の画面で萬子の 2〜8 が受け入れ・カードに現れないこと | 現れない |
| B6 | PR 本文に、09号の項目(基準値・実測値・増分・目標値との差。目標値を超えた場合は、超過量と、意図しない取り込みがないかを調べた原因)、M1 の中央値、M3 の実測値、#162 の rebase の結果(§4 のコマンドの成否)を書く | 書いてある |

### 5.5 第6版の再検収(直列。検収担当 Sonnet)

前提:

- **直列で行う**(測定担当と検収担当を並べない)。理由: 第6版の差分は `premise-rules.ts` と2つのテストだけで、測ることは前提のカード(V5・V6)と固定の往復(V7・V8)だけなので短い。並べると、BASE の一時 worktree とプレビューのサーバーの後始末を2者で分け合う手間の方が大きい。1人の検収担当(Sonnet)が V1〜V10 を順に行う
- 記号: `V6BASE` = `594eefa`(第6版の起点。第5版で検収に合格した HEAD)、`BASE` = `d8ba36a`(#190 より前の `main`。固定の往復の対照)。`origin/main` は使わない(進んでいる可能性があるため)
- 統括は検収担当を呼ぶ前に、首席の了承を1回取る(内容: 本番ビルド、vite preview を2つ〔HEAD・BASE〕、BASE の一時 worktree)。人工的な負荷はかけない。ロードアベレージの条件は §5.1 と同じ
- LOGDIR は新しく作る(`LOGDIR="$(mktemp -d "${TMPDIR:-/tmp}/issue190v6-XXXXXX")"`)。絶対パスを報告に書く。各項目の開始・終了に `@@start <ID>`・`@@end <ID>` と `uptime` を書く。ログの加工は `perl` か `awk`
- ブラウザは内蔵ブラウザ(Browser pane)を使う。**V5〜V8 の各項目の始めに `tabs_context` を呼び、ペインが表示されている(displayed)ことを確かめて記録する。あわせて `javascript_tool` で `document.visibilityState` を記録する。hidden だったときは、そのことを該当項目の記録に必ず書く**(背景のページではタイマーが間引かれ、`requestAnimationFrame` は発火しないため、V7・V8 の観察が変わりうる)。**V7・V8 は、ペインが表示された状態(displayed)で測ることを必須にする(R6-6。オーナー確定 2026-12-01)。** 表示できなかったとき、または測定中に hidden になったときは、その項目を「未検証」とし、合格に数えない。未検証の項目は、C-02 の逆発注としてオーナーが実機で確かめるので、統括に報告する。待ちの手順は、hidden でも止まらないように `requestAnimationFrame` を使わず `setTimeout` だけで書く(V7)。**表示の条件は、`tabs_context` が displayed で、かつ `document.visibilityState === 'visible'` であること(両方)**。測定中に hidden になったことの検知は V7 の手順の (0) による
- **手 C-03n**: 赤なしの設定では赤五筒(`0p`)を入力できない(`src/ui/input/TilePalette.tsx` の赤のボタンが無効になり、`src/ui/state/hand-rules.ts` がテンキーの `0` を拒む)。また、赤の設定を変えると手牌の入力が初期化される(`src/ui/state/app-state.ts` の `set-rule` の `redChanged`)。そこで、赤なしの設定で測る V6・V7・V8 では、C-03 の `0p` を `5p` に替えた手 **C-03n**(手 `23567p34567s1z`、ポン 7z、ドラ表示牌 2s)を、**ルールを設定した後に**主画面から入力する。赤五は牌の形に影響しないので、向聴(打牌前1、打牌後は1と2が混在)・候補の数・向聴戻しの行(5p・6p・7p・5s の4行)・縦にスクロールできることは C-03 と同じ。V6〜V8 が C-03 の性質に頼っているのは「結果があり、縦にスクロールできて前提のカードが固定に入る」ことだけで、赤五の有無には頼っていない。V5 はルールが所定値(赤2)なので、C-03(`0p` を含む)のままでよい画面幅は `resize_window` の幅・高さ指定(375×812、430×932、360×800、320×640)で変え、終わったら `preset: "desktop"` に戻す
- 下の表の中の `\|` は Markdown の表の都合で、実行するときは `|` と読む
- 「grep が0件」の条件は、各項目に対象と除外を書いた。テストファイルは、否定の検証のために長い表記や差分の項目の名前を含みうるので、V1 の grep の対象にしない

| ID | 実行すること | 合格 / 記録 |
| --- | --- | --- |
| V1 | **差分の範囲と静的な検査**。(1) `git diff --stat V6BASE..HEAD` (2) `git diff V6BASE..HEAD -- src/ui/engine/EnginePremise.tsx src/ui/engine/engine.css src/ui/screen src/core wasm docs/mahjong-rules.md` (3) `git show HEAD:src/ui/engine/premise-rules.ts \| perl -ne 'print "$.: $_" if /北家分折半\|ロン打点折半\|喰い断\|切り上げ\|数え役満\|連風\|ローカル役\|多倍役満\|YAKUMAN_VARIANT_KEYS\|yakumanVariants/'`(対象は `premise-rules.ts` の1ファイルだけ。コメントも含む。テストファイルは対象外) (4) `git show HEAD:src/ui/engine/premise-rules.ts` を全文読む(第6版の後は 40 行前後) (5) `git grep -n -E "北家分折半\|ロン打点折半" HEAD -- src/core/rule-items.ts` (6) **色の HEX・`#番号`の検査**: `git diff V6BASE..HEAD -- src ':(exclude)src/**/*.test.*' \| perl -ne 'print if /^\+(?!\+\+)/ && /#[0-9a-fA-F]{3,8}\b/'`(対象は `src/` 配下の追加行だけ。テストファイル〔`*.test.*`〕は除外する〔既存テスト U-12 と同じ〕。`docs/` は対象外で、設計書の追加行にある `#190`・`#193`・`#113` などの Issue・PR 番号は検査しない) (7) **ホームディレクトリ名の検査**: `git diff V6BASE..HEAD \| perl -ne 'print if /^\+(?!\+\+)/ && index($_, $ENV{HOME}) >= 0'`(全ファイルの追加行。設計書・docs・テストを含み、除外しない) | (1) 変更ファイルが §3.1 の「第6版の変更ファイル」の3つと、統括のコミット分の `docs/design/issue-190-engine-acceptance.md` だけ (2) 空 (3) 0件 (4) `PremiseRuleLabel` の `key` の型のメンバーが `'red'`・`'tsumoLoss'`・`'north'` の3つだけ(複数行に折り返されていても全メンバーを読む)。ツモ損の表記の定数が「北家折半」「ロン折半」。§3.7.2 の関数の仕様どおり (5) 2件(86・87 行。`rule-items.ts` は変わっていない) (6) 0件 (7) 0件 |
| V2 | `git log --format='%h%x09%an%x09%s%n%b' V6BASE..HEAD` | 製造担当のコミットの書式・署名が 01号どおり。`docs/` に触れたコミットが統括のコミットだけ(`git log --format=%h V6BASE..HEAD -- docs/` と照らす) |
| V3 | **テスト**。`npm run lint`・`npm run typecheck`・`npm run format:check`・`npm test`。続けて `npx vitest run src/ui/engine/premise-rules.test.ts src/ui/engine/engine-view.test.tsx src/ui/screen/EngineScreen.test.tsx > "$LOGDIR/V3.log" 2>&1`。テスト名の数: `for r in V6BASE HEAD; do git grep -h -o -E "190-T[0-9]+-[0-9]+" $r -- src \| sort -u \| wc -l; done`。テストの差分: `git diff V6BASE..HEAD -- src/ui/engine/premise-rules.test.ts src/ui/engine/engine-view.test.tsx` | すべて成功。`V3.log` に 190-T2-1〜T2-3・T3-1〜T3-6・T4-1 と既存の U-12 が通過として現れる。テスト名の数の2つが等しい。テストの差分が §3.10 の「第6版での 190- のテストの扱い」の表のとおり(`engine-view.test.tsx` の変更行が 190-T3-5 の `it` の中だけ。T2-3 に `1152` を確かめる `expect` がある) |
| V4 | **テストの有効性(05号)**。(1) 対照実験を先に: `premise-rules.ts` の先頭に `// 190-control` を1行足し、`npx vitest run src/ui/engine/premise-rules.test.ts src/ui/engine/engine-view.test.tsx` が全件通過することを確かめ、戻す (2) 変異A: `premise-rules.ts` の「北家折半」を一時的に「北家分折半」に替えて同じコマンドを実行し、戻す (3) 変異B: `premise-rules.ts` の `return` の直前に `if (rule.kuitan !== DEFAULT_RULE.kuitan) labels.push({ key: 'red', label: '喰い断なし', keepWhenStuck: false });` を一時的に足して同じコマンドを実行し、戻す。各段の後に `git diff --stat` を記録する | (1) 全件通過 (2) T2-1・T2-3・T3-5 が失敗 (3) T2-2・T2-3・T3-5 が失敗。戻した後に `git diff --stat` が空。対照実験を省いた判定は無効 |
| V5 | **固定前のピルが1行に収まる(R6-3)**。`npm run build:wasm`(`wasm/*/pkg` がなければ)→ `npm run build > "$LOGDIR/V5-build.log" 2>&1` → `npx vite preview --port <空いている番号P> --strictPort` を自分でバックグラウンドで起動し、`lsof -t -iTCP:P -sTCP:LISTEN` の PID を `$LOGDIR/servers.txt` に書く。`http://localhost:P/mj-3player-calc/` で、ルールは所定値のまま、14枚 C-03(§5.3 M3-1 (i) の手)を計算し、結果を出す(スクロールしない。`data-stuck="false"` を確かめる)。画面幅 375・430・360・320 のそれぞれで、`javascript_tool` で次を行う: `.engine-premise .summary-card__counters` の子を控え、子を**ピルの複製**で置き換える(赤の表記は `.engine-premise__rule` の要素を `cloneNode(true)` して `.summary-card__count` の文字を替える。ツモ損・共通役牌も同じ。北 n は既存の北のピルを複製し、文字を「北 0」と「北 4」の2通りにする)。赤3通り(赤なし・赤2・赤4)× ツモ損3通り(なし・北家折半・ロン折半)× 北の扱い(共通役牌・北 0・北 4)の 27 の並びを1つずつ入れ、各子の `getBoundingClientRect().top` を整数に丸めた値の種類数(=行数)と、`counters` の `clientWidth`、子の幅の合計を記録する。最後に控えた子に戻し、ページを再読み込みする | `V5.json`。**合格: 375px と 430px で 27 の並びすべての行数が 1**。360px・320px は参考値として記録する(§1.3.1 の見込み: 360px はすべて1行、320px は「赤なし・折半・共通役牌」の2並びだけ2行)。`counters` の幅を §1.3.1 W6 と照らして記録する。**全組み合わせとの対応**: ルールの全組み合わせは 赤3 × ツモ損3 × 旧差分の6項目の有無64(役満まわりの5項目は「すべて所定値 / すべて `false`」の2通りに束ねて1項目と数える。5項目の個別は T2-2)× 北/共通役牌2 = 1,152通りだが、差分の6項目はピルを出さない(T2-2・T2-3 で全数を確認済み。V3)ので、表示は 3 × 3 × 2 = 18通りになる。V5 の 27 の並びはこの18通り(北 n を北 0・北 4 の2通りで測る)を覆う。V3 と V5 がともに合格なら 1,152通りすべてで1行に収まる |
| V6 | **実物での確認(複製を使わない)**。V5 のサーバーで、設定画面を 赤なし・ツモ損 北家分折半(設定画面の名前のまま)・北の扱い 共通役牌、加えて差分の6項目をすべて所定値と違う値(喰い断なし・切り上げ満貫あり・数え役満なし・連風2符・ローカル役あり・役満の複合なし)にする。設定を終えてから主画面で 14枚 C-03n(§5.5 前提。赤の設定を変えると手牌は消えるので入れ直す)を入力し、計算画面で計算して、375px で (a) スクロール前 (b) 前提のカードが固定されるまでスクロールした後、のそれぞれで `.engine-premise__rule` の要素の文字と `getComputedStyle(...).display`、`.engine-premise .summary-card__status` の高さ、ピルの `top` の種類数を測る。あわせて設定画面のツモ損の選択肢の名前を読む | `V6.json`・スクリーンショット2枚。(a) 見えるピルの文字が `['赤なし', '北家折半', '共通役牌']` の順で、`top` の種類数が 1、差分の6項目のピルがない (b) `display` が `none` でないピルが `['北家折半', '共通役牌']` だけ。(a)(b) の `summary-card__status` の高さの差が 0.5px 以下。設定画面の名前は「北家分折半」「ロン打点折半」のまま(R6-2) |
| V7 | **固定の往復(375px。記録項目。R6-6 により合否の条件から外す)**。V6 のルールのまま、375×812 で 14枚 C-03n の結果を出す。待ちはすべて `setTimeout` で書き、`requestAnimationFrame` は使わない(hidden で止まらないように)。(0) **hidden の検知**: 測定の前に `tabs_context` が displayed で `document.visibilityState === 'visible'` であることを記録し、`document.addEventListener('visibilitychange', …)` で状態の変化をすべて時刻つきで記録する。(a)(b) の記録の各行にも `document.visibilityState` を付ける。測定の終わりに、変化の記録が空で、各行がすべて `visible` であることを確かめる。1回でも `visible` 以外が出たら、その項目(V7、または V8 の HEAD・BASE のどちらか)は R6-6 の「未検証」とする。(a) **一方向の掃引**: `window.scrollTo(0, 0)` して 500ms 待ち、`data-stuck="false"` を確かめる。そこから `y = 0, 1, 2, …` と1px ずつ `window.scrollTo(0, y)` し、各位置で 100ms 待ってから、目標の `y`、実際の `window.scrollY`、`.engine-card` の `data-stuck` を記録する。掃引の終わりは、`data-stuck` が最初に `"true"` になった記録の**目標の `y`** に 40 を足した位置まで(`y` がページの下端 `document.documentElement.scrollHeight − innerHeight` に達したら、そこで打ち切る)。ページの下端まで一度も `"true"` にならなかったら、(a) は不合格(固定に入らない)とし、値を記録して統括に報告する。**`S` は、`data-stuck` が最初に `"true"` になった記録の `window.scrollY` の値(目標の `y` ではない)とする**(境目でスクロールの位置の補正が働くと両者がずれうるため。ずれた場合は両方を記録する) (b) **放置**: `S−3`〜`S+3` の7位置のそれぞれについて、**毎回** `window.scrollTo(0, 0)` → 500ms 待って `data-stuck="false"` を確かめる(前の位置の状態を引き継がない)→ `window.scrollTo(0, 目標の位置)` → **100ms 待つ(固定の判定〔`IntersectionObserver`〕と再描画が反映されるのを待つ)** → そこから 5 秒間、100ms ごとに `data-stuck` と `window.scrollY` と `document.visibilityState` を記録する(**最初の記録は scrollTo の 100ms 後〔t = 100ms〕、最後は t = 5,100ms**。scrollTo の直後〔t = 0〕は記録しない。スクロールの操作はしない)。**代用の限界**: `scrollTo` は、指のタッチ・慣性スクロール・モバイル実機のアドレスバーの伸縮(表示領域の高さの変化)を再現せず、ブラウザによってはスクロールの位置の補正(scroll anchoring)の働き方が手のスクロールと違いうる。V7 はレイアウトの縮みによる自走を数値で捉えるための代用で、実機の指の操作での確認は本検収の範囲外(§7) | `V7.log`(位置ごとの記録)。(a) 掃引の全体で `data-stuck` が1回だけ変わる (b) **7位置すべてで、5秒間 `data-stuck` が1つの値のまま(変化の回数 0)、`scrollY` の最大と最小の差が 1px 未満**(自走しない)。不合格のときは不合格と判定し、BASE の 375px でも同じ (a)(b) を行って記録に添え、統括に報告する。ペインが hidden だったときの扱いは §5.5 前提のとおり(R6-6。未検証とし、合格に数えない) |
| V8 | **固定の往復(430px。BASE との対照。記録項目。R6-6 により合否の条件から外す)**。BASE を作り直す: `BASEWT="$LOGDIR/base-wt"`、`git worktree add --detach "$BASEWT" d8ba36a`、`ln -s "$(pwd)/node_modules" "$BASEWT/node_modules"`(作業ツリーの根で実行)、`cp -R wasm/decomposer/pkg "$BASEWT/wasm/decomposer/pkg"`、`cp -R wasm/engine/pkg "$BASEWT/wasm/engine/pkg"`(Rust は BASE と同じ。§2 E10)、`(cd "$BASEWT" && npm run build) > "$LOGDIR/V8-base-build.log" 2>&1`、`(cd "$BASEWT" && npx vite preview --port <別の番号Q> --strictPort)` をバックグラウンドで起動し、PID を `servers.txt` に書く。BASE のビルドが失敗したら、`npm ci` 等で直さず統括に報告する。**BASE 側の準備**(ポート Q はポート P と別の origin なので、localStorage〔ルールの設定・手牌〕は共有されず、初期状態では手牌も結果もない): `http://localhost:Q/mj-3player-calc/` を開き、(1) 設定画面で V6 と同じルール(赤なし・ツモ損 北家分折半・北の扱い 共通役牌・差分の6項目をすべて所定値と違う値)にする(BASE にはルールのピルがないので見た目は変わらないが、条件をそろえる) (2) ルールを設定した後に、主画面で 14枚 C-03n(手 `23567p34567s1z`、ポン 7z、ドラ表示牌 2s。§5.5 前提。赤なしでは `0p` を入力できないため)を HEAD と同じ操作で入力する (3) 計算画面へ進み、HEAD と同じ「概算」で計算し、`.engine-result` が出て縦にスクロールできることを確かめる。HEAD 側(ポート P)は V6 のルールのまま、14枚 C-03n の結果を出す。そのうえで、HEAD と BASE のそれぞれで、430×932 で V7 の (0)(a)(b) を同じ手順で行う((b) の記録は V7 と同じく scrollTo の 100ms 後〔t = 100ms〕から 5 秒間。hidden の検知も V7 の (0) と同じ) | `V8.log`。記録: 両者の (a) の `data-stuck` の変化の回数、(b) の位置ごとの `data-stuck` の変化の回数と `scrollY` の振れ幅(最大 − 最小)。**(a) は記録だけで、合否に使わない**(BASE でも境目で往復しうるため)。合否は (b) だけで決める。**「往復が起きない」の定義**: 7位置すべてで、変化の回数が 0 かつ振れ幅が 1px 未満(V7 (b) と同じ)。**合格**: (1) BASE で往復が起きないなら、HEAD でも起きないこと(この場合は (2) を使わない) (2) BASE で往復が起きるなら、HEAD の振れ幅の最大が BASE の振れ幅の最大 + 1px 以下で、かつ HEAD の位置ごとの変化の回数の最大が BASE の位置ごとの変化の回数の最大 + 2 以下(「BASE と同程度」)。**+2 の根拠**: 約1秒周期の往復(1周期に2回変わる)を 5 秒の窓で数えると、窓の始まりの位相だけで回数が ±1 ずれ、周期のわずかな揺らぎ(タイマーの遅れ)でさらに ±1 ずれうる。ピルの折り返しが原因の悪化は振れ幅(24〜48px。§1.2 R6-5)に表れるので、主な判定は振れ幅で行い、回数には揺らぎの分の余裕を持たせる。外れたら不合格にして値を統括に報告する。**ペインが表示できなかったとき、または HEAD・BASE のどちらかの測定中に hidden を検知したときは、V8 は R6-6 の「未検証」とし、合格に数えない**(§5.5 前提・V7 の (0)) |
| V9 | **後始末** | `servers.txt` に控えた PID だけを `kill` で止め、`lsof -t -iTCP:P -sTCP:LISTEN`・`lsof -t -iTCP:Q -sTCP:LISTEN` が空(`pkill`・`pgrep -x` は使わない)。`rm "$BASEWT/node_modules"`(リンクだけを消す。末尾に `/` を付けない)→ `git worktree remove "$BASEWT"`。拒まれたら `git -C "$BASEWT" status --porcelain` が空(残りが無視対象の `dist/`・`pkg/` だけ)であることを記録してから `git worktree remove --force "$BASEWT"`。`git worktree list` に `$BASEWT` がない。`resize_window` を `preset: "desktop"` に戻した。作業ツリーで `git diff --stat` と `git status --porcelain` が空(`dist/`・`pkg/` は対象外)。**ログの照合(B4 の読み替え)**: LOGDIR のログを `perl -ne 'print if /^@@(start\|end)/'` で見て、V1〜V9 の開始・終了が対になっていること、V5〜V8 の値が §1.3.1 の計算の見込みと食い違う点があれば記録したことを書く |
| V10 | V1〜V6・V9 がすべて合格したら push し(V7・V8 は記録項目で、合否に数えない。R6-6)、PR #193 に「PR相当コメント」(04号 59 行。既存の PR に、53〜58 行の PR 本文と同じ内容のコメント)を投稿する。構成は 04号どおり「実装したもの/主要な設計判断とその根拠/受け入れ条件の検証結果/後続Issueへの申し送り」とし、V7・V8 の記録と扱い(測れなかった項目は「未検証」。どちらもオーナーの実機確認に回すこと)は「受け入れ条件の検証結果」の中に書く。末尾に `@codex review` を入れる(オーナーの指示)。署名は 01号。V7・V8 を測れなかったときの統括への報告は次のとおり。**未検証が出たときの統括への最終報告(C-02 の逆発注)**: リポジトリにファイルは作らず、次を報告に書く。(1) 確認の資産の置き場所の案 (2) オーナーが実機で確かめる手順の雛形: 端末の画面幅(V7 なら 375px 前後の端末、V8 なら 430px 前後)、ルール(V6 と同じ: 赤なし・ツモ損 北家分折半・北の扱い 共通役牌・差分の6項目はすべて所定値と違う値)、手(C-03n: 手 `23567p34567s1z`、ポン 7z、ドラ表示牌 2s。ルールを先に設定してから入力する)、操作(計算画面で「概算」で計算 → 結果を出す → 指でゆっくり上へスクロールし、前提のカードが画面の上に固定される境目で指を止め、5 秒ほど触らずに置く。これを境目の少し手前・ちょうど・少し先で数回くり返す) (3) 合否の見方: 375px では、止めている間に前提のカードが固定と非固定を行き来せず、画面が勝手に上下に動かなければ合格。430px では、牌が 4px 縮むことによる往復が #190 より前からある(R6-5)ので、#190 より前の版(BASE)と同じ程度なら合格(同じ端末で比べられないときは、往復の幅が手牌の牌の縮み程度で、ピルの行が消える大きさの動きがなければ合格) (4) 判断保留欄(オーナーが結果と判断を書く欄) | V5 の 375・430px の結果(と 360・320px の参考値)、V6 の値、V7 の (a)(b)、V8 の HEAD と BASE の値、`tabs_context` でのペインの状態と `document.visibilityState` の記録(hidden や visibilitychange があればその旨と、その項目が未検証であること)を書く。PR には LOGDIR の絶対パスを書かず(ホームディレクトリ名を含みうる)、絶対パスは統括への報告にだけ書く。マージはしない |

## 6. 後続Issueへの引き継ぎ

- 共有画像(予備調査の下書きB。v2.1 以降)は、本 Issue の「M種 N枚」・向聴・ルールのピルの表記をそのまま使う想定(第6版で、ルールのピルは赤・ツモ損・共通役牌の3種、ツモ損は「北家折半」「ロン折半」)
- (第6版)段位戦ルールとの差分の6項目は、計算画面に出さなくなった。差分を見せる場所が要るなら、別の Issue で検討する(#113 の利用者プリセットと合わせて)
- #113(利用者プリセット、v2.1)で複数のプリセットができたら、ツモ損のピルを出すかどうか・共通役牌のピルを出すかどうかを決める基準(今は `DEFAULT_RULE` との比較)をどれにするかを決め直す
- F1(主画面)と計算画面で、受け入れの数え方が違いうる(捨てた牌・裏ドラ表示牌・H4-2)。ヘルプでは説明しない(確定。§3.9)
- (本 Issue の範囲外)抜きドラ設定でエンジンが北を引いたら抜く扱いは、将来見直す可能性がある(2026-11-30 オーナー「今後、計算エンジンの扱いをどうするかは検討すべき」)。見直したときは、`docs/mahjong-rules.md` §2b の北の項と `ACCEPTANCE_POLICY.excludeNukiNorth` も合わせて見直す。Issue にはしない(首席が申し送りに控える)

## 7. 残留リスク・実挙動未確認

- **実挙動未確認**: 受け入れの計算の所要(§5 M1)、1列目の文字の幅(§3.5 の 64px と 58px は見積もり)、前提のカードの折り返しの見え方、`result.css` の重複 import のビルド結果
- 固定中にピルを隠すと前提のカードの高さが変わる。下の内容が少し上にずれる(手牌の牌が固定中に縮む既存の挙動と同種)。`data-stuck` の振動は起きない見込みだが、M3-3 で確かめる(**第5版の記述。M3-3 で往復が見つかり、第6版で直す**)
- (第6版)375px 以上で1行に収まることは、統括の実測(§1.3.1)からの計算で、最長でも余りは 48.5px。フォントの描画の差(端末・OS の和文フォント)で幅が数 px 変わっても入る見込みだが、検収の環境(macOS の内蔵ブラウザ)以外の端末では実挙動未確認
- (第6版)320px(非推奨)では「赤なし・折半・共通役牌」の2並びだけが2行に折り返す見込みで、そのときは固定で赤を隠すとカードが縮み、境目の往復が残りうる。R6-3 で 320px は参考値なので直さない
- (第6版)430px の往復(牌が 4px 縮むことによる)は BASE からあり、範囲外。V8 は記録項目で(R6-6。設計承認時に合否の条件から外した)、「BASE と同程度」かどうかを記録する
- (第6版)V7・V8 は `window.scrollTo` で指の操作を代用する。指のタッチ・慣性スクロール・モバイル実機のアドレスバーの伸縮は再現せず、スクロールの位置の補正(scroll anchoring)の働き方も手のスクロールと違いうる。実機の指の操作での確認は、本検収の範囲外で実挙動未確認
- (第6版)ペインが hidden のときの V7・V8 の扱い(レビュー P1-1)は、2026-12-01 にオーナーが確定した(R6-6。表示状態での測定を必須にし、表示できなければ未検証として合格に数えず、C-02 の逆発注でオーナーが実機で確かめる)。R6-2 の範囲(レビュー P2-1)は 2026-12-01 にオーナーが「ピルだけ」と確定した 設計承認時に、V7・V8 は合否の条件から外し、記録項目とした(R6-6)
- (第6版)計算画面のピルだけ、ツモ損の表記が設定画面・点数表・ヘルプ(「北家分折半」「ロン打点折半」)と違う。同じ設定が画面によって違う名前で見える(R6-2 で確定済み。オーナー回答「ピルだけ」)
- (第6版)製造担当が迷いそうな点: `premise-rules.ts` には長い表記と差分の6項目の名前をコメントにも書かない(§3.7.2。V1 の grep に当たる)。`TSUMO_LOSS_LABELS` の値を `rule-items.ts` から引かない(R6-2)。190-T2-2 はテスト ID を残して中身を替える(§3.10)。`EnginePremise.tsx`・`engine.css` は変えない
- 「0種 0枚」(受け入れの牌がすべて見えている候補)はそのまま出る。13枚の聴牌で山に待ちがないときは `TempaiBody` の「和了牌なし」
- 製造担当が迷いそうな点: `CandidateStat` の必須項目の追加と `nukiEnabled` の廃止で、テストのフィクスチャが型エラーになる(§3.1・§3.7.1・§3.10 末尾。`AppHeader.test.tsx` を含む)。`engine.test.ts` は `computeEngine` の戻り値を検査するだけで `CandidateStat` を直書きしていないので、変えなくてよい
- コメントに `#190` と書くと既存テスト U-12 が落ちる(§3.1)
- 抜きドラ設定では、主画面(F1)は北を形どおり数え、計算画面は数えない(H4-2=A')。北が絡む手で両画面の数字が食い違うのは仕様どおり
- `SummaryStatusRow` の `extra` は主画面からは渡さないが、`main-screen.css` の `.summary-card__counters` を共有している。計算画面側の上書きは `.engine-premise` に限定する(§3.7.1)
- §4 の重なりは、#162 の PR #192(`584dbe3`)の実際の差分と照らした。マージまでに #162 に変更が入れば、§4 と A1 を見直す

## 8. 要ヒアリング事項

第5版まで: なし(すべて解消。第2版の Q1〜Q7 と第3版の Q1、H1・H4 は 2026-11-30 のオーナー回答で確定し、§1.2 に記載)。

第6版:

1. **解消(2026-12-01)**: ツモ損の表記を短くするのは計算画面のピルだけで、設定画面・点数表・ヘルプ(`src/core/rule-items.ts` のラベル)は「北家分折半」「ロン打点折半」のまま残ります。同じ設定が、計算画面では「北家折半」「ロン折半」、ほかの画面では長い名前で見えることになりますが、これでよいですか(R6-2 の範囲の確認。§3.1 の「同じ表記を使うほかの場所」)。 → オーナー回答「ピルだけ」。R6-2 に確定として記載
2. **解消(2026-12-01。設計承認時)**: 固定の往復の観察(V7・V8)が、ペインを表示できず「未検証」になった場合について。ほかの項目がすべて合格なら、検収担当が push して PR #193 に「未検証(オーナーの実機確認に回す)」と記録するところまで進めてよいですか。これは AGENTS.md の「全項目が通過した場合のみ PR」と 04号(48・53・59 行)の例外を、本 Issue に限って認めるものです。認めない場合は、未検証が1つでもあれば push せずに止め、オーナーの実機確認の結果を待ってから再検収します(R6-6 の【設計案】) → オーナーは V7・V8 を合否の条件から外した(R6-6 に確定として記載)。例外にはあたらない
