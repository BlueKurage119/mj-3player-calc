/** 通常の有彩色(緑・赤・青)へ白を混ぜる比率の初期値(UI 監修で調整可) */
export const PASTEL_RATIO = 0.5;

/** 紺の線・塗り(#000037)へ白を混ぜる比率の初期値(UI 監修で調整可) */
export const INK_RATIO = 0.8;

/**
 * HEX 色(#rgb または #rrggbb)に白(#ffffff)を指定比率 t (0..1) で混ぜた
 * 2 桁小文字の #rrggbb を返す。
 */
export function mixWithWhite(hex: string, t: number): string {
  const normalized = hex.trim().toLowerCase();
  let r: number;
  let g: number;
  let b: number;

  if (/^#[0-9a-f]{6}$/.test(normalized)) {
    r = Number.parseInt(normalized.slice(1, 3), 16);
    g = Number.parseInt(normalized.slice(3, 5), 16);
    b = Number.parseInt(normalized.slice(5, 7), 16);
  } else if (/^#[0-9a-f]{3}$/.test(normalized)) {
    r = Number.parseInt(normalized.slice(1, 2).repeat(2), 16);
    g = Number.parseInt(normalized.slice(2, 3).repeat(2), 16);
    b = Number.parseInt(normalized.slice(3, 4).repeat(2), 16);
  } else {
    throw new Error(`mixWithWhite: 不正な HEX 色です: ${hex}`);
  }

  const mixChannel = (c: number): string =>
    Math.round(c + (255 - c) * t)
      .toString(16)
      .padStart(2, '0');

  return `#${mixChannel(r)}${mixChannel(g)}${mixChannel(b)}`;
}

/** ライト版図柄の 8 色からダーク版への色変換表 */
export const DARK_COLOR_MAP: Readonly<Record<string, string>> = {
  '#fff': '#000',
  '#000': '#fff',
  '#000037': mixWithWhite('#000037', INK_RATIO),
  '#004900': mixWithWhite('#004900', PASTEL_RATIO),
  '#b93c3c': mixWithWhite('#b93c3c', PASTEL_RATIO),
  '#d71e1e': mixWithWhite('#d71e1e', PASTEL_RATIO),
  '#19328c': mixWithWhite('#19328c', PASTEL_RATIO),
  '#142896': mixWithWhite('#142896', PASTEL_RATIO)
};

const ATTR_COLOR_REGEX =
  /(?:^|[\s<])(fill|stroke)\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const STYLE_TAG_REGEX = /<style\b/i;
const STYLE_ATTR_REGEX = /style=(["'])([^"']*)\1/gi;
const STYLE_COLOR_PROP_REGEX = /(^|;)(\s*)(fill|stroke)(\s*:\s*)([^;]*)/gi;

/**
 * ライト版 SVG 文字列の色をダーク版へ変換する純関数。
 * 属性形式の fill/stroke や変換表に無い色が出現した場合は Error を投げる。
 */
export function toDarkTileSvg(svg: string, fileName: string): string {
  const attrMatch = ATTR_COLOR_REGEX.exec(svg);
  if (attrMatch) {
    const prop = attrMatch[1];
    const val = attrMatch[2] ?? attrMatch[3] ?? '';
    throw new Error(
      `${fileName}: 属性形式の ${prop}="${val}" は変換対象外です`
    );
  }

  if (STYLE_TAG_REGEX.test(svg)) {
    throw new Error(`${fileName}: <style> 要素による指定は変換対象外です`);
  }

  return svg.replace(
    STYLE_ATTR_REGEX,
    (_fullMatch, quote: string, styleBody: string) => {
      const replacedBody = styleBody.replace(
        STYLE_COLOR_PROP_REGEX,
        (
          decl: string,
          sep: string,
          lead: string,
          prop: string,
          colon: string,
          rawVal: string
        ) => {
          const normalized = rawVal.trim().toLowerCase();
          if (normalized === 'none') {
            return decl;
          }
          const mapped = DARK_COLOR_MAP[normalized];
          if (mapped === undefined) {
            throw new Error(
              `${fileName}: 変換表に無い ${prop.toLowerCase()} 色です: ${rawVal.trim()}`
            );
          }
          return `${sep}${lead}${prop}${colon}${mapped}`;
        }
      );
      return `style=${quote}${replacedBody}${quote}`;
    }
  );
}
