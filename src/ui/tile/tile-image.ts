import type { TileOrBack } from '../../core/tile';
import type { TileTheme } from '../theme/theme-config';
import darkChunUrl from './assets-dark/dark-Chun.svg?no-inline';
import darkHatsuUrl from './assets-dark/dark-Hatsu.svg?no-inline';
import darkMan1Url from './assets-dark/dark-Man1.svg?no-inline';
import darkMan9Url from './assets-dark/dark-Man9.svg?no-inline';
import darkNanUrl from './assets-dark/dark-Nan.svg?no-inline';
import darkPeiUrl from './assets-dark/dark-Pei.svg?no-inline';
import darkPin1Url from './assets-dark/dark-Pin1.svg?no-inline';
import darkPin2Url from './assets-dark/dark-Pin2.svg?no-inline';
import darkPin3Url from './assets-dark/dark-Pin3.svg?no-inline';
import darkPin4Url from './assets-dark/dark-Pin4.svg?no-inline';
import darkPin5DoraUrl from './assets-dark/dark-Pin5-Dora.svg?no-inline';
import darkPin5Url from './assets-dark/dark-Pin5.svg?no-inline';
import darkPin6Url from './assets-dark/dark-Pin6.svg?no-inline';
import darkPin7Url from './assets-dark/dark-Pin7.svg?no-inline';
import darkPin8Url from './assets-dark/dark-Pin8.svg?no-inline';
import darkPin9Url from './assets-dark/dark-Pin9.svg?no-inline';
import darkShaaUrl from './assets-dark/dark-Shaa.svg?no-inline';
import darkSou1Url from './assets-dark/dark-Sou1.svg?no-inline';
import darkSou2Url from './assets-dark/dark-Sou2.svg?no-inline';
import darkSou3Url from './assets-dark/dark-Sou3.svg?no-inline';
import darkSou4Url from './assets-dark/dark-Sou4.svg?no-inline';
import darkSou5DoraUrl from './assets-dark/dark-Sou5-Dora.svg?no-inline';
import darkSou5Url from './assets-dark/dark-Sou5.svg?no-inline';
import darkSou6Url from './assets-dark/dark-Sou6.svg?no-inline';
import darkSou7Url from './assets-dark/dark-Sou7.svg?no-inline';
import darkSou8Url from './assets-dark/dark-Sou8.svg?no-inline';
import darkSou9Url from './assets-dark/dark-Sou9.svg?no-inline';
import darkTonUrl from './assets-dark/dark-Ton.svg?no-inline';
import chunUrl from './assets/Chun.svg?no-inline';
import hatsuUrl from './assets/Hatsu.svg?no-inline';
import man1Url from './assets/Man1.svg?no-inline';
import man9Url from './assets/Man9.svg?no-inline';
import nanUrl from './assets/Nan.svg?no-inline';
import peiUrl from './assets/Pei.svg?no-inline';
import pin1Url from './assets/Pin1.svg?no-inline';
import pin2Url from './assets/Pin2.svg?no-inline';
import pin3Url from './assets/Pin3.svg?no-inline';
import pin4Url from './assets/Pin4.svg?no-inline';
import pin5DoraUrl from './assets/Pin5-Dora.svg?no-inline';
import pin5Url from './assets/Pin5.svg?no-inline';
import pin6Url from './assets/Pin6.svg?no-inline';
import pin7Url from './assets/Pin7.svg?no-inline';
import pin8Url from './assets/Pin8.svg?no-inline';
import pin9Url from './assets/Pin9.svg?no-inline';
import shaaUrl from './assets/Shaa.svg?no-inline';
import sou1Url from './assets/Sou1.svg?no-inline';
import sou2Url from './assets/Sou2.svg?no-inline';
import sou3Url from './assets/Sou3.svg?no-inline';
import sou4Url from './assets/Sou4.svg?no-inline';
import sou5DoraUrl from './assets/Sou5-Dora.svg?no-inline';
import sou5Url from './assets/Sou5.svg?no-inline';
import sou6Url from './assets/Sou6.svg?no-inline';
import sou7Url from './assets/Sou7.svg?no-inline';
import sou8Url from './assets/Sou8.svg?no-inline';
import sou9Url from './assets/Sou9.svg?no-inline';
import tonUrl from './assets/Ton.svg?no-inline';
import backUrl from './base/Back.svg?no-inline';
import frontUrl from './base/Front.svg?no-inline';
import darkFrontUrl from './base/dark-Front.svg?no-inline';

/** 牌 1 枚の画像。face が null のときは base だけを描く(白・裏) */
export interface TileImage {
  base: string; // base/Front.svg、base/dark-Front.svg、または base/Back.svg の URL
  face: string | null; // 図柄の URL
}

interface TileAssetSet {
  front: string;
  man1: string;
  man9: string;
  pin: readonly string[];
  pin5Dora: string;
  sou: readonly string[];
  sou5Dora: string;
  honor: Readonly<Record<number, string | null>>;
}

const LIGHT_ASSETS: TileAssetSet = {
  front: frontUrl,
  man1: man1Url,
  man9: man9Url,
  pin: [
    pin1Url,
    pin2Url,
    pin3Url,
    pin4Url,
    pin5Url,
    pin6Url,
    pin7Url,
    pin8Url,
    pin9Url
  ],
  pin5Dora: pin5DoraUrl,
  sou: [
    sou1Url,
    sou2Url,
    sou3Url,
    sou4Url,
    sou5Url,
    sou6Url,
    sou7Url,
    sou8Url,
    sou9Url
  ],
  sou5Dora: sou5DoraUrl,
  honor: {
    1: tonUrl,
    2: nanUrl,
    3: shaaUrl,
    4: peiUrl,
    5: null, // 白は図柄なし
    6: hatsuUrl,
    7: chunUrl
  }
};

const DARK_ASSETS: TileAssetSet = {
  front: darkFrontUrl,
  man1: darkMan1Url,
  man9: darkMan9Url,
  pin: [
    darkPin1Url,
    darkPin2Url,
    darkPin3Url,
    darkPin4Url,
    darkPin5Url,
    darkPin6Url,
    darkPin7Url,
    darkPin8Url,
    darkPin9Url
  ],
  pin5Dora: darkPin5DoraUrl,
  sou: [
    darkSou1Url,
    darkSou2Url,
    darkSou3Url,
    darkSou4Url,
    darkSou5Url,
    darkSou6Url,
    darkSou7Url,
    darkSou8Url,
    darkSou9Url
  ],
  sou5Dora: darkSou5DoraUrl,
  honor: {
    1: darkTonUrl,
    2: darkNanUrl,
    3: darkShaaUrl,
    4: darkPeiUrl,
    5: null, // 白は図柄なし
    6: darkHatsuUrl,
    7: darkChunUrl
  }
};

/** ダーク牌の先読み対象 URL 一覧(下地 1 + 図柄 28 = 29 本) */
export const DARK_TILE_URLS: readonly string[] = [
  darkFrontUrl,
  darkMan1Url,
  darkMan9Url,
  ...DARK_ASSETS.pin,
  darkPin5DoraUrl,
  ...DARK_ASSETS.sou,
  darkSou5DoraUrl,
  darkTonUrl,
  darkNanUrl,
  darkShaaUrl,
  darkPeiUrl,
  darkHatsuUrl,
  darkChunUrl
];

const honorLabels: Record<number, string> = {
  1: '東',
  2: '南',
  3: '西',
  4: '北',
  5: '白',
  6: '發',
  7: '中'
};

/** 三麻で使わない牌(2m〜8m、赤 5m)は例外を投げる */
export function tileImageOf(
  tile: TileOrBack,
  theme: TileTheme = 'light'
): TileImage {
  if (tile.type === 'back') {
    return { base: backUrl, face: null };
  }

  const assets = theme === 'dark' ? DARK_ASSETS : LIGHT_ASSETS;

  if (tile.type === 'm') {
    if (tile.n === 1) {
      return { base: assets.front, face: assets.man1 };
    }
    if (tile.n === 9) {
      return { base: assets.front, face: assets.man9 };
    }
    throw new Error(`三麻で使わない牌: ${JSON.stringify(tile)}`);
  }

  if (tile.type === 'p') {
    if (tile.n === 5 && tile.red) {
      return { base: assets.front, face: assets.pin5Dora };
    }
    const face = assets.pin[tile.n - 1];
    if (face === undefined) {
      throw new Error(`無効な筒子: ${JSON.stringify(tile)}`);
    }
    return { base: assets.front, face };
  }

  if (tile.type === 's') {
    if (tile.n === 5 && tile.red) {
      return { base: assets.front, face: assets.sou5Dora };
    }
    const face = assets.sou[tile.n - 1];
    if (face === undefined) {
      throw new Error(`無効な索子: ${JSON.stringify(tile)}`);
    }
    return { base: assets.front, face };
  }

  if (tile.type === 'z') {
    const face = assets.honor[tile.n];
    if (face === undefined) {
      throw new Error(`無効な字牌: ${JSON.stringify(tile)}`);
    }
    return { base: assets.front, face };
  }

  throw new Error(`未知の牌種: ${JSON.stringify(tile)}`);
}

/** 既定の aria-label(2.5)。三麻で使わない牌は tileImageOf と同様に例外を投げる */
export function tileLabelOf(tile: TileOrBack): string {
  if (tile.type === 'back') {
    return '裏';
  }

  if (tile.type === 'm') {
    if (tile.n === 1) {
      return '1萬';
    }
    if (tile.n === 9) {
      return '9萬';
    }
    throw new Error(`三麻で使わない牌: ${JSON.stringify(tile)}`);
  }

  if (tile.type === 'p') {
    if (tile.n === 5 && tile.red) {
      return '赤5筒';
    }
    return `${tile.n}筒`;
  }

  if (tile.type === 's') {
    if (tile.n === 5 && tile.red) {
      return '赤5索';
    }
    return `${tile.n}索`;
  }

  if (tile.type === 'z') {
    const label = honorLabels[tile.n];
    if (label === undefined) {
      throw new Error(`無効な字牌: ${JSON.stringify(tile)}`);
    }
    return label;
  }

  throw new Error(`未知の牌種: ${JSON.stringify(tile)}`);
}
