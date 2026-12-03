// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { Tile } from './Tile';
import { tileImageOf } from './tile-image';
import { TileThemeContext } from './tile-theme-context';

const tile = { type: 's', n: 1 } as const;

describe('Tile の aria-pressed(Issue #89 Codex 指摘)', () => {
  it('F1-1-T1: selected 未指定の button は aria-pressed を出さない', () => {
    const html = renderToStaticMarkup(<Tile tile={tile} onClick={() => {}} />);
    expect(html.includes('<button')).toBe(true);
    // 理由: トグルでないボタンがトグルとして支援技術に伝わらないことを検証するため
    expect(html.includes('aria-pressed')).toBe(false);
  });

  it('F1-1-T2: selected を明示した button は aria-pressed を出す(true / false)', () => {
    const on = renderToStaticMarkup(
      <Tile tile={tile} selected={true} onClick={() => {}} />
    );
    const off = renderToStaticMarkup(
      <Tile tile={tile} selected={false} onClick={() => {}} />
    );
    expect(on).toContain('aria-pressed="true"');
    expect(on).toContain('tile--selected');
    expect(off).toContain('aria-pressed="false"');
    expect(off.includes('tile--selected')).toBe(false);
  });

  it('F1-1-T3: onClick なし(非ボタン)は aria-pressed を出さない', () => {
    const html = renderToStaticMarkup(<Tile tile={tile} selected={true} />);
    expect(html.includes('aria-pressed')).toBe(false);
  });
});

describe('Issue #112: Tile のダークテーマと読み込み失敗時代替', () => {
  afterEach(() => {
    cleanup();
  });

  it('I112: Provider なしの Tile は明(light)の URL と data-tile-theme="light" を使う', () => {
    const { container } = render(<Tile tile={tile} />);
    const root = container.firstElementChild as HTMLElement;
    const baseImg = container.querySelector('.tile__base') as HTMLImageElement;
    const faceImg = container.querySelector('.tile__face') as HTMLImageElement;
    const light = tileImageOf(tile, 'light');

    expect(root.getAttribute('data-tile-theme')).toBe('light');
    expect(baseImg.getAttribute('src')).toBe(light.base);
    expect(faceImg.getAttribute('src')).toBe(light.face);
  });

  it('I112: TileThemeContext が dark なら data-tile-theme="dark" と dark の URL を使う', () => {
    const { container } = render(
      <TileThemeContext.Provider value="dark">
        <Tile tile={tile} onClick={() => {}} />
      </TileThemeContext.Provider>
    );
    const root = container.firstElementChild as HTMLElement;
    const baseImg = container.querySelector('.tile__base') as HTMLImageElement;
    const faceImg = container.querySelector('.tile__face') as HTMLImageElement;
    const dark = tileImageOf(tile, 'dark');

    expect(root.getAttribute('data-tile-theme')).toBe('dark');
    expect(baseImg.getAttribute('src')).toBe(dark.base);
    expect(faceImg.getAttribute('src')).toBe(dark.face);
  });

  it('I112: 暗の画像で img の error 発火時にその牌だけ下地と図柄の両方が明の URL に切り替わり、牌変更で解除される', () => {
    const lightS1 = tileImageOf(tile, 'light');
    const darkS1 = tileImageOf(tile, 'dark');
    const otherTile = { type: 'p', n: 1 } as const;
    const darkP1 = tileImageOf(otherTile, 'dark');

    const { container, rerender } = render(
      <TileThemeContext.Provider value="dark">
        <Tile tile={tile} />
      </TileThemeContext.Provider>
    );

    const root = container.firstElementChild as HTMLElement;
    const baseImg = container.querySelector('.tile__base') as HTMLImageElement;
    const faceImg = container.querySelector('.tile__face') as HTMLImageElement;
    expect(baseImg.getAttribute('src')).toBe(darkS1.base);
    expect(faceImg.getAttribute('src')).toBe(darkS1.face);

    // 図柄で読み込み失敗を発火
    fireEvent.error(faceImg);

    expect(root.getAttribute('data-tile-theme')).toBe('light');
    expect(baseImg.getAttribute('src')).toBe(lightS1.base);
    expect(faceImg.getAttribute('src')).toBe(lightS1.face);

    // 別の牌へ変更すると暗 URL が変わり自動的に解除される
    rerender(
      <TileThemeContext.Provider value="dark">
        <Tile tile={otherTile} />
      </TileThemeContext.Provider>
    );

    expect(root.getAttribute('data-tile-theme')).toBe('dark');
    expect(baseImg.getAttribute('src')).toBe(darkP1.base);
    expect(faceImg.getAttribute('src')).toBe(darkP1.face);
  });
});
