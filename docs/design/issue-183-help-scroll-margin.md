# Issue #183 設計書: ヘルプの節「確率・期待値」へのスクロールで見出しが sticky ヘッダーに隠れる

- 状態: 設計承認済み(オーナー、2026-11-29)。独立レビュー(AGY Gemini 4 Neon)の指摘 P1-1〜P3-1 を反映済み
- 設計担当モデル: Claude Opus 5.5
- 対象ブランチ: `fix/issue-183-help-scroll-margin`(起点 `main` 8b0c83e)
- Issue記号: `I183`

## 1. 参照資料と確定事項

### 1.1 参照資料

| 資料 | 読み取った内容 |
| --- | --- |
| Issue #183 本文(`gh issue view 183`) | `HelpScreen.tsx` の `scrollIntoView({ block: 'start' })` でアンカー `#help-engine` へスクロールするが、`.help-screen__anchor` に `scroll-margin-top` がなく、見出しが sticky ヘッダーの下に隠れる |
| `src/ui/screen/HelpScreen.tsx` | 46–52行: `useEffect` で `focus === 'engine'` のとき `document.getElementById('help-engine')?.scrollIntoView?.({ block: 'start' })`。72行: ルート `<div className="help-screen">`、73–88行: その直下の `<header className="app-header">`(ref なし)。325行: `<div id="help-engine" className="help-screen__anchor">` |
| `src/ui/help/help.css` | `.help-screen__anchor` のルールなし。`HelpScreen.tsx` が直接 import |
| `src/ui/screen/main-screen.css` 18–32・80–84行 | `.app-header` は `position: sticky; top: 0`。プレビュー環境では `border-top: 0.25rem` が加わる(高さが環境で変わる) |
| `src/ui/screen/MainScreen.tsx` 105–117・168行 | 前例: `headerRef` の `offsetHeight` を `ResizeObserver` で実測 → state → ルートのインライン style で `--app-header-height` を設定 |
| `src/ui/screen/ResultPanel.tsx` 92行 | 前例: `scrollMarginTop: 'calc(var(--app-header-height, 0px) + 0.5rem)'` |
| `src/ui/engine/EngineView.tsx` 106–118行 | 同形の実測(sticky 判定に使用) |
| `src/ui/App.tsx` 32–39行 | 画面切替時に `useLayoutEffect` で `window.scrollTo(0, 0)`(親の layout effect) |
| `src/ui/screen/EngineScreen.tsx` 66–68行・`src/ui/engine/EngineView.tsx` 149–155行 | 計算画面のヘッダー右の IconButton「ヘルプ」が `open-help`(`focus: 'engine'`, `returnTo: 'engine'`)を dispatch |
| `src/ui/screen/MainScreen.tsx` 253–257行・`src/ui/result/EngineButton.tsx`・`src/ui/result/engine-entry.ts` | 初期画面の結果パネルにテキストボタン「計算」が出ると計算画面へ遷移。出る条件は `isEngineEntryAvailable`(13枚の聴牌/1向聴以上〜上限、14枚の打牌候補が上限向聴以内など) |
| `src/ui/screen/HelpScreen.test.tsx` | `renderToStaticMarkup` の文字列検査のみ。DOM マウントのテストはない |
| `scripts/build-config.ts` 45–55行 | `VITE_APP_ENV=preview` のときだけプレビュー設定(base `/`、ヘッダーの `border-top` が付く `data-app-env="preview"`)。通常ビルドの base は `/mj-3player-calc/` |
| 指導文書 G-11(`docs/rules/advisory/G-11-prod-build-css-drop.md`)45–56行 | `vite preview --port <空きポート> --strictPort`、自分の PID だけで終了、Service Worker・キャッシュの回避 |
| `src/ui/screen/EngineScreen.test.tsx` 1・30–51行 | `// @vitest-environment happy-dom` と `attachInternals` の最小シム(Material Web のマウントに必要) |
| `src/ui/theme/status-bar-guard.test.ts` | CSS ファイルを `readFileSync` し、コメントを除いて正規表現でルール本文を検査する前例 |
| 業務標準 02・05・06、指導文書 G-04・G-08 | 権限境界、テスト名規約 `<Issue記号>-<記号と番号>: <説明>`、色トークン規約(本件は色を扱わない) |

### 1.2 ヒアリング済み確定事項(前提。再検討しない)

1. 方式A: ヘルプ画面でもヘッダー高さを `ResizeObserver` で実測して `--app-header-height` を設定し、アンカーに `scroll-margin-top: calc(var(--app-header-height, 0px) + 0.5rem)` を指定する。置き場所・共通化の要否は設計担当が決める(MainScreen・EngineView の既存コードは原則変更しない)。
2. 余白は前例どおり `0.5rem`。
3. 手牌カードのスクロール(ヘッダー高さ未考慮)は #183 では直さず、観察事項として記録のみ(§4)。

### 1.3 設計判断と根拠

1. **`scroll-margin-top` は help.css に置く**(インライン style にしない)。`.help-screen__anchor` はクラスが既にあり、ルールが無いことが不具合の直接原因なので、そこへ足すのが最小。受け入れ条件のビルド成果物 grep(本番ビルドで CSS が落ちる既往)の対象にもなる。
2. **`--app-header-height` は、state を介さず `useLayoutEffect` でルート要素へ直接 `style.setProperty` する**(前例の state+インライン style とは形を変える)。理由はスクロールとの実行順序:
   - 前例と同じ state 方式だと、初回コミットの `--app-header-height` は `0px` のまま、既存の `useEffect`(スクロール)が先に走る。実測値の反映は次の再描画になるため、初回スクロールは余白 `0.5rem` だけになり、見出しが隠れたままになる。
   - `useLayoutEffect` は同じコミットの `useEffect` より必ず先に走る。そこで DOM に直接書けば、スクロール時点で値が入っている。実測(下記 §6 E1)で、layout effect が書いた値を後続の passive effect が読めることを確認した。
   - スクロール自体は `useEffect` のまま動かさない。`App.tsx` の `window.scrollTo(0, 0)` は**親の** `useLayoutEffect` で、子の layout effect より後に走る。スクロールを `useLayoutEffect` に移すと、それに打ち消される。
   - ルート `<div className="help-screen">` には React の `style` prop を付けない(付けると再描画で上書きされうる)。
3. **フックを抽出しない**(HelpScreen.tsx 内にローカルに書く)。前例2か所は state 方式で、本件は上記2の理由で DOM 直書き方式になり、同じフックに収まらない。MainScreen・EngineView を変えない方針とも合う。共通化は §4 へ引き継ぐ。
4. `ResizeObserver` が無い環境では初回実測だけ行う(前例と同じガード)。

## 2. 変更内容とシグネチャ

### 2.1 `src/ui/screen/HelpScreen.tsx`(`HelpView` のみ)

- import に `useLayoutEffect`・`useRef` を加える。
- 追加する ref: `const rootRef = useRef<HTMLDivElement | null>(null);` `const headerRef = useRef<HTMLElement | null>(null);`
- 追加する effect(既存のスクロール `useEffect` と同じ位置か、その前に置く。順序は React が保証するので記述順は問わない):

```ts
// ヘッダーの高さを実測し、アンカーの scroll-margin-top が参照する変数に書く。
// スクロール(useEffect)より先に値が入るよう、layout effect で DOM に直接書く
useLayoutEffect(() => {
  const root = rootRef.current;
  const header = headerRef.current;
  if (!root || !header) return;
  const update = () =>
    root.style.setProperty('--app-header-height', `${header.offsetHeight}px`);
  update();
  if (typeof ResizeObserver === 'undefined') return;
  const observer = new ResizeObserver(update);
  observer.observe(header);
  return () => observer.disconnect();
}, []);
```

- JSX: `<div className="help-screen" ref={rootRef}>`、`<header className="app-header" ref={headerRef} data-scrolled=...>`。ルートに `style` prop を付けない。
- 既存のスクロール `useEffect`(46–52行)は変更しない。`HelpScreen`(ラッパー)・props の型は変更しない。

### 2.2 `src/ui/help/help.css`

`.help-screen__disclosures` の近くに追加する(色・トークンは扱わない):

```css
/* 確率・期待値の画面から来たときのスクロール先。sticky ヘッダーの下に隠れないようにする */
.help-screen__anchor {
  scroll-margin-top: calc(var(--app-header-height, 0px) + 0.5rem);
}
```

### 2.3 `src/ui/screen/HelpScreen.scroll.test.tsx`(新規テストファイル)

既存の `HelpScreen.test.tsx` は node 環境の `renderToStaticMarkup` 前提なので、環境を変えないために**新規ファイル `src/ui/screen/HelpScreen.scroll.test.tsx` に置く**(既存ファイルは変更しない)。先頭に `// @vitest-environment happy-dom` と、`EngineScreen.test.tsx` 30–51行と同じ `attachInternals` シムを置く。テスト名は `I183-T1` から振る。

共通のモック(各テストで `afterEach` で元に戻す):

- `offsetHeight`: `vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function () { return this.classList.contains('app-header') ? headerHeight : 0; })`。`headerHeight` はテスト側の変数(初期値 64)。`.app-header` 以外は 0 を返す。
- `ResizeObserver`: `vi.stubGlobal` で差し替えるモッククラス。コンストラクタに渡されたコールバックを保持し、`observe`・`disconnect` を `vi.fn()` にする。テストからコールバックを手動で再実行できるようにする。
- `scrollIntoView`: `Element.prototype.scrollIntoView` を、呼ばれた要素の `id`・引数・その時点の `.help-screen` の `style.getPropertyValue('--app-header-height')` を記録する関数に差し替える。

テスト:

- `I183-T1`: help.css(コメント除去後)に `.help-screen__anchor { ... }` のルールがあり、その本文に `scroll-margin-top: calc(var(--app-header-height, 0px) + 0.5rem)` が含まれる(`status-bar-guard.test.ts` と同じ読み方)。
- `I183-T2`: `focus="engine"` でマウントすると、`.help-screen` の `style.getPropertyValue('--app-header-height')` が `'64px'`。
- `I183-T3`: 上記モックの前提(`.app-header` の `offsetHeight` が 64)で `focus="engine"` をマウントすると、`scrollIntoView` が `#help-engine` に対して `{ block: 'start' }` で1回呼ばれ、その時点で記録した値が `'64px'`(スクロール前に値が入っている)。
- `I183-T4`: マウント後に `headerHeight = 68` とし、保持した ResizeObserver のコールバックを `act` 内で再実行すると、`--app-header-height` が `'68px'` に追従する。`observe` が `.app-header` 要素で呼ばれていること。
- `I183-T5`: アンマウント(`unmount()`)で ResizeObserver の `disconnect` が1回呼ばれる。
- `I183-T6`: `focus` なしでマウントすると `scrollIntoView` は呼ばれない(通常経路の挙動不変)。

jsdom/happy-dom の限界: スタイルシートは読み込まれず(実測 E2 で `document.styleSheets.length === 0`)、レイアウトも計算されない。したがって「`scroll-margin-top` が実際に効いて見出しが見える」ことは単体テストでは検証できず、§3 の実ブラウザ確認で担保する。

## 3. 受け入れ条件

1. [ ] `npm run lint` / `npm run typecheck` / `npm run format:check` / `npm test` がすべてエラーなしで終わる。
2. [ ] §2.3 の `I183-T1`〜`T6` が `src/ui/screen/HelpScreen.scroll.test.tsx` に存在し、`npm test` で通過する。加えて **red 先行確認**: §2.1・§2.2 を未適用の状態(main の `HelpScreen.tsx`・`help.css`)でテストファイルだけを置き、`I183-T1`〜`T5` が失敗することを1回確認して結果を記録する(`T6` は修正前も通過してよい)。確認後は修正を戻す。
3. [ ] `git diff main --stat` の変更ファイルが `src/ui/screen/HelpScreen.tsx`・`src/ui/help/help.css`・`src/ui/screen/HelpScreen.scroll.test.tsx`・本設計書だけである。`HelpScreen.test.tsx`・`MainScreen.tsx`・`EngineView.tsx`・`ResultPanel.tsx`・`main-screen.css` に差分がない。
4. [ ] `npm run build` 後、`grep -oE '\.help-screen__anchor[^{]*\{[^}]*\}' dist/assets/*.css` を実行し、出力されたルール本文の中に `scroll-margin-top` と `--app-header-height` の両方がある(minify 後の期待形は `.help-screen__anchor{scroll-margin-top:calc(var(--app-header-height, 0px) + .5rem)}` 相当。ヘルプの CSS は別チャンク `dist/assets/HelpScreen-*.css` に出る。空白・`0px` の表記は minifier に依るので、両語の存在で判定する)。出力を記録する。
5. [ ] **実ブラウザ確認(本番ビルド)**: ビューポート 375×667 で、修正前と修正後の両方について次を行う。
   - 準備:
     - 修正後は作業ブランチで `npm run build`。修正前は、作業ツリーを汚さないよう一時 worktree(例: `git worktree add <一時ディレクトリ> main` → その中で `npm ci`(または `npm install`)→ `npm run build`)で作り、確認後に `git worktree remove` で片付ける。
     - それぞれ `npx vite preview --port <空きポート> --strictPort` を自分で起動する。URL は `http://localhost:<ポート>/mj-3player-calc/`(通常ビルドの base)。
     - Service Worker・キャッシュの影響を避けるため、開く前に開発者ツールで Service Worker の登録解除とキャッシュ削除を行うか、シークレットウィンドウ・新しいプロファイルで開く(G-11 45–56行)。修正前と修正後で同じポートを使い回す場合は特に必須。
     - 終了は、起動した自分のプロセスの PID だけを指定して止める(`pkill` 等で一括終了しない)。
   - 手順:
     1. 初期画面を開く。
     2. ヘッダー右のメニューから「ランダム14枚」を選ぶ。
     3. 結果パネルにテキストボタン「計算」が出ることを確かめる。出なければ手順2を繰り返す(出る条件は `isEngineEntryAvailable`)。
     4. 「計算」を押して計算画面(ヘッダー見出し「確率・期待値」)へ移る。
     5. 計算画面のヘッダー右の「ヘルプ」(IconButton)を押す。
     6. ヘルプ画面が開き、節「確率・期待値」が開いた状態でスクロールされることを確かめる。
     7. コンソールで次を実行して数値を記録する: `const h=document.querySelector('.help-screen .app-header').offsetHeight; const t=document.querySelector('#help-engine .disclosure__summary').getBoundingClientRect().top; [h, t, window.scrollY, getComputedStyle(document.getElementById('help-engine')).scrollMarginTop]`
     8. スクリーンショットを取る。
     9. ヘルプ画面の「戻る」で計算画面へ戻り、もう一度「ヘルプ」を押す(HelpScreen の遅延チャンクが読み込み済みの経路)。手順7・8を繰り返す。
   - 合格(修正後。手順6〜8と手順9の両方で):
     - `window.scrollY > 0`(スクロールが起きている)
     - `parseFloat(scrollMarginTop) > h`(h=64 なら 72px 前後)
     - `t >= h`、かつスクリーンショットで見出し「確率・期待値」がヘッダーに隠れず見える
     - 目安: ページ末尾でスクロールが頭打ちにならない限り、`t` は `h + 8`(0.5rem)付近になる。頭打ちの場合は `t` がそれより大きくなるが、上の3条件を満たせば合格とする。
   - 対照(修正前): `scrollMarginTop` が `0px`、`t < h`(見出しが隠れている)ことを記録する。
   - 修正前と修正後のスクリーンショットを PR に添付する(オーナーの UI 監修に代える。了承済み)。
6. [ ] **実ブラウザ確認(プレビュー環境ビルド、修正後のみ)**: `VITE_APP_ENV=preview npm run build` でビルドし、§3-5 と同じ準備(Service Worker 回避、`--strictPort`、PID で終了)で `npx vite preview --port <空きポート> --strictPort` を起動する。URL は `http://localhost:<ポート>/`(プレビュー環境の base)。§3-5 の手順1〜8を行い、`h`(ヘッダーの `border-top` 0.25rem を含み 68px 前後の見込み)・`t`・`window.scrollY`・`scrollMarginTop` を記録する。合格は §3-5 と同じ3条件(`scrollY > 0`、`parseFloat(scrollMarginTop) > h`、`t >= h`)。
7. [ ] **通常経路の挙動不変**: 修正後の本番ビルドで、初期画面のメニュー「ヘルプ」からヘルプを開くと、ページ最上部(`window.scrollY === 0`)に表示され、節「確率・期待値」は閉じている(`#help-engine .disclosure__summary` の `aria-expanded` が `"false"`)。修正前と同じであることを確認する。
8. [ ] **禁止事項の検査**:
   - HEX 色値: `git diff main -U0 -- src/ui/help/help.css src/ui/screen/HelpScreen.tsx | grep -E '^\+' | grep -nE '#[0-9a-fA-F]{3,8}\b'` の出力が空(対象を実装2ファイルの追加行に絞る。設計書・テスト名の `#183` 等を拾わないため)。
   - ホームディレクトリ名: `git diff main | grep -nF "$HOME"` と `git diff main | grep -nF "$(whoami)"` の出力が空。ヒットした場合は内容を目視で確認する。

## 4. 後続への引き継ぎ・観察事項

- **手牌カード(#183 の対象外。記録のみ)**: `src/ui/screen/main-screen.css` 158行 `.hand-card { scroll-margin-top: 0.5rem }` と `HandCard.tsx` の `scrollIntoView({ block: 'nearest' })` は、sticky ヘッダーの高さを考慮していない。上方向へスクロールして寄せるとき、カード上端がヘッダーの下に入りうる(実挙動未確認)。直すなら `calc(var(--app-header-height, 0px) + 0.5rem)` 化が候補(MainScreen は既に変数を設定済み)。
- **実測ロジックの共通化**: ヘッダー高さの実測が MainScreen・EngineView(state 方式)と HelpView(DOM 直書き方式)の3か所に重複する。共通化するなら、スクロールとの順序要件(§1.3-2)を満たす DOM 直書き方式のフックに寄せるのが候補。本件では行わない。
- ほかのアンカースクロール: 結果パネルは対応済み、計算画面にアンカースクロールはない(統括調査)。

## 5. 実挙動未確認の箇所

- 修正後の実ブラウザでの見出し位置(§3-5・§3-6 で検収が確認する)。修正前に隠れることは Issue(PR #182 検収での発見)に基づき、設計担当は実ブラウザで再現していない。
- Safari(iOS)での `scrollIntoView` と `scroll-margin-top` の組み合わせ。前例 `ResultPanel` が同じ組み合わせで運用されているが、本件で個別には未確認。

## 6. 外部事実の確認記録

| 記号 | 前提とする事実 | 実行したコマンドと結果 |
| --- | --- | --- |
| E1 | React で、同じコミットの `useLayoutEffect` が `useEffect` より先に走り、layout effect が DOM に書いた CSS 変数を passive effect が読める。`offsetHeight` は `vi.spyOn(..., 'get')` でモックできる | 一時テスト(`src/ui/screen/tmp183probe.test.tsx`、確認後に削除)を `npx vitest run` で実行。layout effect で `style.setProperty('--app-header-height', offsetHeight+'px')`、passive effect で読み出し → 出力 `["layout","effect:64px"]` |
| E2 | happy-dom で `HelpView` を `focus="engine"` でマウントでき(`attachInternals` シムが必要)、`scrollIntoView` が `#help-engine` に `{block:'start'}` で呼ばれる。スタイルシートは読み込まれない | 同様の一時テストで実行。シムなしでは `this.attachInternals is not a function` で失敗。シムありで `calls [["help-engine",{"block":"start"}]]`、`getComputedStyle(anchor).scrollMarginTop` は `""`、`document.styleSheets.length` は `0` |
| E3 | `scroll-margin-top` が `scrollIntoView` のスクロール位置に反映される(CSSOM View / CSS Scroll Snap の仕様) | 未確認(本件でコマンド実行による確認はしていない)。前例 `ResultPanel.tsx` 92行が同じ仕組みに依存している。§3-5 の実ブラウザ確認で担保する |
| E4 | `.app-header` の `offsetHeight` がプレビュー環境の `border-top` を含む | 未確認(CSS の `offsetHeight` の定義上 border を含むが、本件で実測はしていない)。`border-top` が付くのは `VITE_APP_ENV=preview` のビルドだけ(`scripts/build-config.ts` 45–55行を読んで確認)なので、通常ビルドの §3-5 では確認できない。§3-6(プレビュー環境ビルド)の `h` の記録(68px 前後の見込み)で確認する |
| E5 | 本番ビルドの minify 後 CSS の形(`0.5rem` は `.5rem` になる。ヘルプの CSS は別チャンク `dist/assets/HelpScreen-*.css`) | 統括が main を本番ビルドして確認(設計担当は未実行)。出力例: `.hand-card{...;scroll-margin-top:.5rem;scroll-margin-bottom:calc(var(--sheet-height) + var(--result-banner-height, 0px) + .5rem)}`。§3-4 の期待形はこの形を前提にした |
