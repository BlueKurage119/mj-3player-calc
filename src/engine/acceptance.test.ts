import { calc_shanten_sanma } from 'engine';
import { describe, expect, it } from 'vitest';
import { BENCH_HANDS_14, parseTiles } from '../../bench/engine/hands';
import type { HandOptions, Input } from '../core/input';
import { isNoYaku } from '../core/no-yaku';
import { generateResult } from '../core/result';
import { DEFAULT_RULE, type Rule } from '../core/rule';
import { instantiateMeld } from '../core/input';
import type { Table } from '../core/table';
import {
  type Tile,
  type TileAvailability,
  type TileCountsIndex,
  compareTiles,
  isSanmaIndex,
  tileAvailableCount,
  tilesToCounts
} from '../core/tile';
import { uniqueSorted } from '../core/util';
import { ACCEPTANCE_POLICY, acceptanceOf } from './acceptance';
import { computeEngine } from './compute';
import { DEFAULT_ENGINE_OPTIONS, type EngineRequest } from './types';

const EAST_TABLE: Table = {
  round: 'east',
  seat: 'east',
  continue: 0,
  deposit: 0
};

const NONE_HAND_OPTIONS: HandOptions = {
  riichi: 'none',
  ippatsu: false,
  rinshan: false,
  chankan: false,
  haitei: false,
  tenho: false,
  tsubameGaeshi: false,
  kanFuri: false
};

const NORTH_TILE: Tile = { type: 'z', n: 4 };

const mkReq = (
  input: Input,
  rule: Rule,
  remainingDraws = 1
): EngineRequest => ({
  id: 1,
  table: EAST_TABLE,
  input,
  rule,
  remainingDraws,
  options: { ...DEFAULT_ENGINE_OPTIONS }
});

describe('acceptances (Issue 190)', () => {
  it('190-T1-1: 13枚入力(1〜3向聴・七対子・赤五)の受け入れがコアの有効牌と一致する', () => {
    // 出典: コアの有効牌(livewing 由来の独立実装)
    // 共通役牌ルールにして、H4-2(抜きドラ設定の北除外)が絡まない状態で比較する
    const yakuhaiRule: Rule = { ...DEFAULT_RULE, north: 'yakuhai' };
    const cases: {
      label: string;
      hand: string;
      rule: Rule;
      expectedShanten: number;
    }[] = [
      // 1向聴(五p・五sを含み赤2枚の設定)
      {
        label: '1向聴・赤五含む',
        hand: '11m123p06p789p45s9s',
        rule: { ...yakuhaiRule, red: 1 },
        expectedShanten: 1
      },
      // 2向聴(BENCH_HANDS S2-01)
      {
        label: '2向聴',
        hand: '19m22p345p678s468s',
        rule: yakuhaiRule,
        expectedShanten: 2
      },
      // 3向聴(BENCH_HANDS S3-01)
      {
        label: '3向聴',
        hand: '1m134p067p2479s15z',
        rule: { ...yakuhaiRule, red: 1 },
        expectedShanten: 3
      },
      // 七対子の向聴が最小になる手(6対子未満の5対子 = 七対子1向聴、赤5pを含む)
      {
        label: '七対子最小向聴',
        hand: '1199m22p0p88p33s6s1z',
        rule: { ...yakuhaiRule, red: 1 },
        expectedShanten: 1
      }
    ];

    for (const c of cases) {
      const input: Input = {
        hand: parseTiles(c.hand),
        melds: [],
        dora: [],
        nuki: 0
      };
      const engineRes = computeEngine(mkReq(input, c.rule));
      expect(engineRes.type, c.label).toBe('ok');
      if (engineRes.type !== 'ok') continue;
      expect(engineRes.candidates.length, c.label).toBe(1);
      expect(engineRes.candidates[0]?.shanten, c.label).toBe(c.expectedShanten);

      const coreRes = generateResult(
        EAST_TABLE,
        input,
        NONE_HAND_OPTIONS,
        c.rule
      );
      expect(coreRes?.type, c.label).toBe('hora-shanten');
      if (coreRes?.type !== 'hora-shanten') continue;
      expect(coreRes.info.type, c.label).toBe('shanten');
      if (coreRes.info.type !== 'shanten') continue;

      const expected = coreRes.info.tileAvailabilities.filter(a => a.count > 0);
      expect(engineRes.candidates[0]?.acceptance, c.label).toEqual(expected);
    }
  });

  it('190-T1-2: 14枚入力の各候補の受け入れは捨てた牌を山に数えず、ドラ表示牌に足した13枚と一致する', () => {
    const targets = BENCH_HANDS_14.filter(
      h => h.id === 'C-03' || h.id === 'C-09'
    );
    expect(targets).toHaveLength(2);

    for (const spec of targets) {
      const input14: Input = {
        hand: parseTiles(spec.handStr),
        melds: spec.melds,
        dora: spec.doraStr.flatMap(parseTiles),
        nuki: spec.nuki
      };
      const req14: EngineRequest = {
        id: 1,
        table: EAST_TABLE,
        input: input14,
        rule: DEFAULT_RULE,
        remainingDraws: 1,
        options: {
          tegawari: true,
          backtrack: true,
          diffSlack: 0,
          oneShantenSlack: false
        }
      };
      const res14 = computeEngine(req14);
      expect(res14.type, spec.id).toBe('ok');
      if (res14.type !== 'ok') continue;

      for (const cand of res14.candidates) {
        expect(cand.discard).not.toBeNull();
        if (!cand.discard) continue;
        const idx = input14.hand.findIndex(
          t => cand.discard !== null && compareTiles(t, cand.discard) === 0
        );
        expect(idx).toBeGreaterThanOrEqual(0);
        const hand13 = [...input14.hand];
        hand13.splice(idx, 1);

        const req13: EngineRequest = {
          ...req14,
          input: {
            ...input14,
            hand: hand13,
            dora: [...input14.dora, cand.discard]
          }
        };
        const res13 = computeEngine(req13);
        expect(res13.type, `${spec.id} discard`).toBe('ok');
        if (res13.type !== 'ok') continue;
        expect(cand.acceptance).toEqual(res13.candidates[0]?.acceptance);
      }
    }
  });

  it('190-T1-3: 三麻の不変条件として2m〜8mが現れず、全要素の枚数が1以上である', () => {
    const inputs: { input: Input; rule: Rule }[] = [
      {
        input: {
          hand: parseTiles('11m123p06p789p45s9s'),
          melds: [],
          dora: [],
          nuki: 0
        },
        rule: DEFAULT_RULE
      },
      {
        input: {
          hand: parseTiles('1m134p067p2479s15z'),
          melds: [],
          dora: [],
          nuki: 0
        },
        rule: { ...DEFAULT_RULE, north: 'yakuhai' }
      },
      ...BENCH_HANDS_14.filter(h => h.id === 'C-03' || h.id === 'C-09').map(
        spec => ({
          input: {
            hand: parseTiles(spec.handStr),
            melds: spec.melds,
            dora: spec.doraStr.flatMap(parseTiles),
            nuki: spec.nuki
          },
          rule: DEFAULT_RULE
        })
      )
    ];

    for (const { input, rule } of inputs) {
      const res = computeEngine({
        id: 1,
        table: EAST_TABLE,
        input,
        rule,
        remainingDraws: 1,
        options: {
          tegawari: true,
          backtrack: true,
          diffSlack: 0,
          oneShantenSlack: false
        }
      });
      expect(res.type).toBe('ok');
      if (res.type !== 'ok') continue;
      for (const c of res.candidates) {
        for (const a of c.acceptance) {
          expect(a.count).toBeGreaterThanOrEqual(1);
          expect(a.tile.type === 'm' && a.tile.n >= 2 && a.tile.n <= 8).toBe(
            false
          );
        }
      }
    }
  });

  it('190-T1-4: 抜きドラ設定で北1枚を含む1向聴以上の手は excludeNukiNorth=true で北が除かれ false で北が含まれる', () => {
    // 1199m 2288p 33s 67p 4z: 七対子1向聴(5対子 + 67p + 北4z)で、北を引くと七対子聴牌になる手
    const hand = parseTiles('1199m2288p33s67p4z');
    const counts = tilesToCounts(hand);
    const u0 = new Uint8Array(34);
    for (let i = 0; i < 34; i++) {
      if (isSanmaIndex(i as TileCountsIndex)) {
        u0[i] = Math.max(0, 4 - (counts[i] ?? 0));
      }
    }
    const shantenOf = (c: typeof counts) =>
      calc_shanten_sanma(Uint8Array.from(c), 4);
    const shanten = shantenOf(counts);
    expect(shanten).toBe(1);

    const excluded = acceptanceOf({
      counts,
      shanten,
      u0,
      availableRed: { p: 1, s: 1 },
      nukiMode: true,
      policy: { excludeNukiNorth: true },
      shantenOf
    });
    expect(excluded.some(a => a.tile.type === 'z' && a.tile.n === 4)).toBe(
      false
    );

    const included = acceptanceOf({
      counts,
      shanten,
      u0,
      availableRed: { p: 1, s: 1 },
      nukiMode: true,
      policy: { excludeNukiNorth: false },
      shantenOf
    });
    expect(included).toContainEqual({ tile: NORTH_TILE, count: 3 });
  });

  it('190-T1-5: 聴牌の候補は役の有無を問わず和了形の牌すべて(役なし聴牌・北単騎待ち)', () => {
    // (1) ポン 1m、手 123p789p22s78s(待ち 6s・9s)。
    // 役がないことの根拠(docs/mahjong-rules.md §4):
    // - §4.0「1飜縛り。役満がなく、懸賞役だけでは和了できない(役なし)」
    // - 副露(ポン 1m)があり老頭牌(1m・9p)と順子(123p・789p)・対子(22s)が混在するため、
    //   立直・門前自摸・断么九・平和・役牌・対々和・一盃口・混一色・清一色等の役がいずれも成立しない。
    const yakuhaiRule: Rule = { ...DEFAULT_RULE, north: 'yakuhai' };
    const noYakuInput: Input = {
      hand: parseTiles('123p789p22s78s'),
      melds: [{ type: 'pon', tile: { type: 'm', n: 1 } }],
      dora: [],
      nuki: 0
    };
    const coreRes = generateResult(
      EAST_TABLE,
      noYakuInput,
      NONE_HAND_OPTIONS,
      yakuhaiRule
    );
    expect(coreRes?.type).toBe('hora-shanten');
    if (coreRes?.type !== 'hora-shanten') return;
    expect(coreRes.info.type).toBe('hora');
    if (coreRes.info.type !== 'hora') return;
    expect(coreRes.info.hora.length).toBeGreaterThan(0);
    expect(coreRes.info.hora.every(h => isNoYaku(h))).toBe(true);

    const meldTiles = noYakuInput.melds.flatMap(m =>
      instantiateMeld(m, yakuhaiRule.red)
    );
    const visible = [
      ...noYakuInput.hand,
      ...meldTiles,
      ...noYakuInput.dora,
      ...Array<Tile>(noYakuInput.nuki).fill(NORTH_TILE)
    ];
    const uniqueWaitTiles = uniqueSorted(
      coreRes.info.hora.map(h => h.horaTile).sort(compareTiles),
      (a, b) => compareTiles(a, b) === 0
    );
    const expectedNoYaku: TileAvailability[] = uniqueWaitTiles
      .map(tile => ({
        tile,
        count: tileAvailableCount(yakuhaiRule.red, visible, tile) ?? 0
      }))
      .filter(a => a.count > 0);

    const engineNoYaku = computeEngine(mkReq(noYakuInput, yakuhaiRule, 1));
    expect(engineNoYaku.type).toBe('ok');
    if (engineNoYaku.type !== 'ok') return;
    expect(engineNoYaku.candidates[0]?.acceptance).toEqual(expectedNoYaku);

    // (2) 北の単騎待ち: 抜きドラ設定(DEFAULT_RULE)で、ポン 1m、手 123p456p789s4z の13枚
    const northTankiInput: Input = {
      hand: parseTiles('123p456p789s4z'),
      melds: [{ type: 'pon', tile: { type: 'm', n: 1 } }],
      dora: [],
      nuki: 0
    };
    const engineNorth = computeEngine(mkReq(northTankiInput, DEFAULT_RULE, 1));
    expect(engineNorth.type).toBe('ok');
    if (engineNorth.type !== 'ok') return;
    expect(engineNorth.candidates[0]?.acceptance).toEqual([
      { tile: NORTH_TILE, count: 3 }
    ]);
  });

  it('190-T1-6: ACCEPTANCE_POLICY が確定値 { excludeNukiNorth: true } と一致する', () => {
    expect(ACCEPTANCE_POLICY).toEqual({ excludeNukiNorth: true });
  });

  it('190-T1-7: 五p・五sの受け入れは非赤→赤の順に別要素になり、赤が残らないときは非赤のみになる', () => {
    // (a) 非赤と赤の両方が山に残る手(red: 1、手に赤五p なし、カン5p待ち聴牌)
    const bothInput: Input = {
      hand: parseTiles('111m123p46p789p11s'),
      melds: [],
      dora: [],
      nuki: 0
    };
    const resBoth = computeEngine(
      mkReq(bothInput, { ...DEFAULT_RULE, red: 1 }, 1)
    );
    expect(resBoth.type).toBe('ok');
    if (resBoth.type !== 'ok') return;
    expect(resBoth.candidates[0]?.acceptance).toEqual([
      { tile: { type: 'p', n: 5, red: false }, count: 3 },
      { tile: { type: 'p', n: 5, red: true }, count: 1 }
    ]);

    // (b) red: 1 で手に赤五p 1枚あり(availableRed.p = 0)、五p単騎待ち
    const nonRedOnlyInput: Input = {
      hand: parseTiles('111m123p46s5s789p0p'),
      melds: [],
      dora: [],
      nuki: 0
    };
    const resNonRedOnly = computeEngine(
      mkReq(nonRedOnlyInput, { ...DEFAULT_RULE, red: 1 }, 1)
    );
    expect(resNonRedOnly.type).toBe('ok');
    if (resNonRedOnly.type !== 'ok') return;
    expect(resNonRedOnly.candidates[0]?.acceptance).toEqual([
      { tile: { type: 'p', n: 5, red: false }, count: 3 }
    ]);
  });
});
