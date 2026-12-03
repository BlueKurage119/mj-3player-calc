import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { toDarkTileSvg } from './dark-tiles.ts';

const ASSETS_DIR = path.resolve(__dirname, '../src/ui/tile/assets');
const DARK_ASSETS_DIR = path.resolve(__dirname, '../src/ui/tile/assets-dark');

describe('Issue #112: ダーク牌色変換 (toDarkTileSvg)', () => {
  it('I112: 変換表どおりの 8 色と none が置換され大文字小文字も正規化される', () => {
    const input = [
      '<svg>',
      '<g style="fill:#fff;stroke:#000"/>',
      '<g style="fill:#000037;stroke:#004900"/>',
      '<g style="fill:#b93c3c;stroke:#d71e1e"/>',
      '<g style="fill:#19328c;stroke:#142896"/>',
      '<g style="fill:none;stroke:NONE"/>',
      '<g style="fill:#FFF;stroke:#D71E1E"/>',
      '</svg>'
    ].join('');

    const expected = [
      '<svg>',
      '<g style="fill:#000;stroke:#fff"/>',
      '<g style="fill:#ccccd7;stroke:#80a480"/>',
      '<g style="fill:#dc9e9e;stroke:#eb8f8f"/>',
      '<g style="fill:#8c99c6;stroke:#8a94cb"/>',
      '<g style="fill:none;stroke:NONE"/>',
      '<g style="fill:#000;stroke:#eb8f8f"/>',
      '</svg>'
    ].join('');

    expect(toDarkTileSvg(input, 'sample.svg')).toBe(expected);
  });

  it('I112: 変換表に無い色や属性形式の fill/stroke でファイル名と色を含む Error を投げる', () => {
    expect(() =>
      toDarkTileSvg('<path style="fill:#123456"/>', 'Unknown.svg')
    ).toThrow('Unknown.svg: 変換表に無い fill 色です: #123456');

    expect(() =>
      toDarkTileSvg('<path style="stroke:rgb(255,0,0)"/>', 'Rgb.svg')
    ).toThrow('Rgb.svg: 変換表に無い stroke 色です: rgb(255,0,0)');

    expect(() => toDarkTileSvg('<path fill="#000"/>', 'Attr.svg')).toThrow(
      'Attr.svg: 属性形式の fill="#000" は変換対象外です'
    );
  });

  it('I112: opacity と fill-opacity 文字列が変換前後で変わらない', () => {
    const input =
      '<path style="opacity:1;fill:none;fill-opacity:.29670332;stroke:#fff;stroke-opacity:1"/>';
    const expected =
      '<path style="opacity:1;fill:none;fill-opacity:.29670332;stroke:#000;stroke-opacity:1"/>';
    expect(toDarkTileSvg(input, 'Pin5.svg')).toBe(expected);
  });

  it('I112: 全 29 ファイルの変換結果がコミット済み assets-dark と完全一致する', () => {
    const lightFiles = fs
      .readdirSync(ASSETS_DIR)
      .filter(f => f.endsWith('.svg'))
      .sort();
    const darkFiles = fs
      .readdirSync(DARK_ASSETS_DIR)
      .filter(f => f.endsWith('.svg'))
      .sort();

    expect(lightFiles.length).toBe(29);
    expect(darkFiles).toEqual(lightFiles.map(f => `dark-${f}`));

    for (const fileName of lightFiles) {
      const lightSvg = fs.readFileSync(
        path.resolve(ASSETS_DIR, fileName),
        'utf-8'
      );
      const darkSvg = fs.readFileSync(
        path.resolve(DARK_ASSETS_DIR, `dark-${fileName}`),
        'utf-8'
      );
      expect(toDarkTileSvg(lightSvg, fileName)).toBe(darkSvg);
    }
  });
});
