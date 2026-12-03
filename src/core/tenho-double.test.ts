/**
 * Issue #198: 天和時のダブル役満の判定テスト (T1〜T13)
 *
 * 出典:
 * - docs/mahjong-rules.md §3.3・§4.2
 * - オーナー提供情報 (2026-12-03): 「天和のアガリ牌は、実際に引いた14枚目の牌になります。」
 *   ※ 上記抜粋は和了牌=14枚目の前提の根拠であり、点数表はホロじゃん公式ルールと未照合(【未確定】)。
 */

import { describe, expect, test } from 'vitest';
import type { HandOptions } from './input';
import { generateResult } from './result';
import { DEFAULT_RULE, type Rule } from './rule';
import type { Table } from './table';
import type { Tile } from './tile';
import type { Yaku } from './yaku';

/** MPSZ表記 ("19m19p19s1234567z"、赤5は 0p・0s) を Tile[] に変換する */
const parseTiles = (s: string): Tile[] => {
  const tiles: Tile[] = [];
  let digits: string[] = [];
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') {
      digits.push(ch);
      continue;
    }
    if (ch !== 'm' && ch !== 'p' && ch !== 's' && ch !== 'z')
      throw new Error(`牌姿に不正な文字があります: "${s}"`);
    for (const d of digits) {
      const n = Number(d);
      if (ch === 'z') {
        if (n < 1 || n > 7) throw new Error(`字牌の数字が不正です: "${s}"`);
        tiles.push({ type: 'z', n } as Tile);
      } else if (n === 0) {
        tiles.push({ type: ch, n: 5, red: true });
      } else if (n === 5) {
        tiles.push({ type: ch, n: 5, red: false });
      } else {
        tiles.push({ type: ch, n } as Tile);
      }
    }
    digits = [];
  }
  if (digits.length > 0)
    throw new Error(`末尾に牌の種類 (m/p/s/z) がありません: "${s}"`);
  return tiles;
};

const defaultHandOptions: HandOptions = {
  riichi: 'none',
  ippatsu: false,
  rinshan: false,
  chankan: false,
  haitei: false,
  tenho: true,
  tsubameGaeshi: false,
  kanFuri: false
};

interface YakumanSummary {
  name: Yaku['name'];
  point: number;
}

const calcTenhoHoras = (
  handStr: string,
  seat: Table['seat'],
  ruleOverrides: Partial<Rule>
) => {
  const res = generateResult(
    { round: 'east', seat, continue: 0, deposit: 0 },
    {
      hand: parseTiles(handStr),
      melds: [],
      dora: [],
      nuki: 0
    },
    defaultHandOptions,
    { ...DEFAULT_RULE, ...ruleOverrides }
  );
  expect(res?.type).toBe('hora-shanten');
  if (res?.type !== 'hora-shanten') throw new Error('unexpected result type');
  expect(res.info.type).toBe('hora');
  if (res.info.type !== 'hora') throw new Error('unexpected info type');
  return res.info.hora;
};

const summarizeYaku = (yaku: readonly Yaku[]): YakumanSummary[] =>
  yaku
    .map(y => ({
      name: y.name,
      point: y.type === 'yakuman' ? y.point : y.han
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

describe('天和時のダブル役満の判定 (I198-T1〜T13)', () => {
  test('I198-T1: 国士13面待ちを14枚目でツモ(和了牌で判別) → kokushi-13(2)・tenho(1)', () => {
    const horas = calcTenhoHoras('19m19p19s1234567z1z', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'kokushi-13', point: 2 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T2: 国士単騎待ちを14枚目でツモ(和了牌で判別) → kokushi(1)・tenho(1)', () => {
    const horas = calcTenhoHoras('19m19p19s1123456z7z', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'kokushi', point: 1 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T3: 国士単騎待ちを14枚目でツモ(常にダブル) → kokushi-13(2)・tenho(1)', () => {
    const horas = calcTenhoHoras('19m19p19s1123456z7z', 'east', {
      tenhoDoubleYakuman: 'always'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'kokushi-13', point: 2 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T4: 純正九蓮宝燈を14枚目でツモ(和了牌で判別) → pure-churen(2)・tenho(1)', () => {
    const horas = calcTenhoHoras('1112345678999p2p', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'pure-churen', point: 2 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T5: 非純正の九蓮宝燈を14枚目でツモ(和了牌で判別) → churen(1)・tenho(1)', () => {
    const horas = calcTenhoHoras('1122345678999p1p', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'churen', point: 1 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T6: 非純正の九蓮宝燈を14枚目でツモ(常にダブル) → pure-churen(2)・tenho(1)', () => {
    const horas = calcTenhoHoras('1122345678999p1p', 'east', {
      tenhoDoubleYakuman: 'always'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'pure-churen', point: 2 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T7: 四暗刻単騎(111p222p333s444s5z+5z)を和了牌で判別 → suanko-tanki(2)・tenho(1)', () => {
    const horas = calcTenhoHoras('111p222p333s444s5z5z', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'suanko-tanki', point: 2 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T8: 四暗刻シャンポン(111p222p333s44s55z+4s)を和了牌で判別 → suanko(1)・tenho(1)', () => {
    const horas = calcTenhoHoras('111p222p333s44s55z4s', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'suanko', point: 1 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T9: 四暗刻シャンポン(111p222p333s44s55z+4s)を常にダブル → suanko-tanki(2)・tenho(1)', () => {
    const horas = calcTenhoHoras('111p222p333s44s55z4s', 'east', {
      tenhoDoubleYakuman: 'always'
    });
    expect(horas).toHaveLength(1);
    expect(summarizeYaku(horas[0]?.yaku ?? [])).toEqual([
      { name: 'suanko-tanki', point: 2 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T10: doubleYakuman=false のときは by-winning-tile でも最大解釈(point 1)になる', () => {
    const opts: Partial<Rule> = {
      doubleYakuman: false,
      tenhoDoubleYakuman: 'by-winning-tile'
    };

    const kokushi = calcTenhoHoras('19m19p19s1123456z7z', 'east', opts);
    expect(kokushi).toHaveLength(1);
    expect(summarizeYaku(kokushi[0]?.yaku ?? [])).toEqual([
      { name: 'kokushi-13', point: 1 },
      { name: 'tenho', point: 1 }
    ]);

    const churen = calcTenhoHoras('1122345678999p1p', 'east', opts);
    expect(churen).toHaveLength(1);
    expect(summarizeYaku(churen[0]?.yaku ?? [])).toEqual([
      { name: 'pure-churen', point: 1 },
      { name: 'tenho', point: 1 }
    ]);

    const suanko = calcTenhoHoras('111p222p333s44s55z4s', 'east', opts);
    expect(suanko).toHaveLength(1);
    expect(summarizeYaku(suanko[0]?.yaku ?? [])).toEqual([
      { name: 'suanko-tanki', point: 1 },
      { name: 'tenho', point: 1 }
    ]);
  });

  test('I198-T11: 子(地和)では設定によらず和了牌で判別される', () => {
    for (const mode of ['always', 'by-winning-tile'] as const) {
      const opts: Partial<Rule> = { tenhoDoubleYakuman: mode };

      const kokushi = calcTenhoHoras('19m19p19s1123456z7z', 'south', opts);
      expect(kokushi).toHaveLength(1);
      expect(summarizeYaku(kokushi[0]?.yaku ?? [])).toEqual([
        { name: 'chiho', point: 1 },
        { name: 'kokushi', point: 1 }
      ]);

      const churen = calcTenhoHoras('1122345678999p1p', 'south', opts);
      expect(churen).toHaveLength(1);
      expect(summarizeYaku(churen[0]?.yaku ?? [])).toEqual([
        { name: 'chiho', point: 1 },
        { name: 'churen', point: 1 }
      ]);

      const suanko = calcTenhoHoras('111p222p333s44s55z4s', 'south', opts);
      expect(suanko).toHaveLength(1);
      expect(summarizeYaku(suanko[0]?.yaku ?? [])).toEqual([
        { name: 'chiho', point: 1 },
        { name: 'suanko', point: 1 }
      ]);
    }
  });

  test('I198-T12: 大四喜の天和(111z222z333z44z55z+4z)で daisushi(2) 不変・複合四暗刻のみ切り替わる', () => {
    const alwaysHoras = calcTenhoHoras('111z222z333z44z55z4z', 'east', {
      tenhoDoubleYakuman: 'always'
    });
    expect(alwaysHoras).toHaveLength(1);
    expect(summarizeYaku(alwaysHoras[0]?.yaku ?? [])).toEqual([
      { name: 'daisushi', point: 2 },
      { name: 'suanko-tanki', point: 2 },
      { name: 'tenho', point: 1 },
      { name: 'tsuiso', point: 1 }
    ]);

    const byTileHoras = calcTenhoHoras('111z222z333z44z55z4z', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(byTileHoras).toHaveLength(1);
    expect(summarizeYaku(byTileHoras[0]?.yaku ?? [])).toEqual([
      { name: 'daisushi', point: 2 },
      { name: 'suanko', point: 1 },
      { name: 'tenho', point: 1 },
      { name: 'tsuiso', point: 1 }
    ]);
  });

  test('I198-T13: 13枚入力(111p222p333s44s55z・聴牌形)は和了牌ごとの解釈が設定に応じて並ぶ', () => {
    // 注: 111p222p333s44s55z は 4s・5z のシャンポン待ちであるため、by-winning-tile では 4s・5z とも suanko(1) となる
    // (設計書9章表の「5z の解釈が suanko-tanki(2)」はシャンポン待ちの誤記。always 時は両方 suanko-tanki(2) となる)
    const byTileHoras = calcTenhoHoras('111p222p333s44s55z', 'east', {
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(
      byTileHoras.map(h => ({
        tile: `${h.horaTile.n}${h.horaTile.type}`,
        yaku: summarizeYaku(h.yaku)
      }))
    ).toEqual([
      {
        tile: '4s',
        yaku: [
          { name: 'suanko', point: 1 },
          { name: 'tenho', point: 1 }
        ]
      },
      {
        tile: '5z',
        yaku: [
          { name: 'suanko', point: 1 },
          { name: 'tenho', point: 1 }
        ]
      }
    ]);

    const alwaysHoras = calcTenhoHoras('111p222p333s44s55z', 'east', {
      tenhoDoubleYakuman: 'always'
    });
    expect(
      alwaysHoras.map(h => ({
        tile: `${h.horaTile.n}${h.horaTile.type}`,
        yaku: summarizeYaku(h.yaku)
      }))
    ).toEqual([
      {
        tile: '4s',
        yaku: [
          { name: 'suanko-tanki', point: 2 },
          { name: 'tenho', point: 1 }
        ]
      },
      {
        tile: '5z',
        yaku: [
          { name: 'suanko-tanki', point: 2 },
          { name: 'tenho', point: 1 }
        ]
      }
    ]);
  });
});
