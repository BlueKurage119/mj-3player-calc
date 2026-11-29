import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '../state';
import { AppHeader } from './AppHeader';

vi.mock('../theme/use-theme', () => ({
  useTheme: () => ({
    preference: 'auto',
    resolved: 'light',
    setPreference: () => {}
  })
}));

describe('プレビュー識別バッジ (CR-T5)', () => {
  it('CR-T5-2: プレビュー設定(__IS_PREVIEW__ = true)で AppHeader をレンダリングしたとき、タイトル横にプレビューバッジ(「プレビュー」)が含まれる', () => {
    const html = renderToStaticMarkup(
      <AppStateProvider>
        <AppHeader />
      </AppStateProvider>
    );

    // ヘッダー全体の HTML にはメニュー等も含まれるため、バッジ要素(class と文言が同じ要素にあること)を部分一致で検証する
    expect(html).toContain(
      '<span class="app-header__preview-badge">プレビュー</span>'
    );
  });
});
