import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE, type Rule } from '../../core/rule';
import { type Tile, tilesToMpsz } from '../../core/tile';
import { buildSharedHandUrl } from './build-shared-hand-url';
import { decodeTiles, parseSharedHand } from './parse-shared-hand';

const rule = (patch: Partial<Rule> = {}): Rule => ({
  ...DEFAULT_RULE,
  red: 1,
  north: 'nukidora',
  ...patch
});

const BASE = 'https://example.test/app/';

describe('Issue #215: decodeTiles', () => {
  it('AC-1: 牌列を入力順に復元し、tilesToMpsz と往復で一致する', () => {
    expect(decodeTiles('12p1s3p')).toEqual([
      { type: 'p', n: 1 },
      { type: 'p', n: 2 },
      { type: 's', n: 1 },
      { type: 'p', n: 3 }
    ]);
    expect(decodeTiles('0p')).toEqual([{ type: 'p', n: 5, red: true }]);
    expect(decodeTiles('5p')).toEqual([{ type: 'p', n: 5, red: false }]);
    for (const s of ['123406p789s111z55p', '99m5p', '1m1p1s9m9p17z']) {
      const tiles = decodeTiles(s) as Tile[];
      expect(tilesToMpsz(tiles)).toBe(s);
    }
    for (const bad of ['1', 'm', '1M', '0z', '8z', '0m', '']) {
      expect(decodeTiles(bad)).toBeNull();
    }
  });
});

const ROUND_TRIP = [
  '#v=1&h=11199m123p456s777z',
  '#v=1&h=123406p789s111z55p&d=9p&w=sw',
  '#v=1&h=99m5p&m=p0p.k7z.a1z&d=19m11p9s&u=99p234s&n=4&w=ws',
  // 設計書 §3.4 の 4 本目は同じ色の連続(2z3z5z…)をまとめていない表記。tilesToMpsz の正規形で往復を確かめる
  '#v=1&h=1m1p1s1z9m9p9s23567z1m1p&d=1m1p1s9m9p&u=19s235z&n=4&w=ss'
];

describe('Issue #215: 往復', () => {
  it.each(ROUND_TRIP)('AC-2: %s を解析して再生成すると一致する', hash => {
    const result = parseSharedHand(hash, rule());
    expect(result.kind).toBe('ok');
    if (result.kind !== 'ok') return;
    expect(buildSharedHandUrl(result.value, BASE)).toBe(`${BASE}${hash}`);
  });

  it('AC-2: 赤ポンの red が保たれ、牌未設定の副露も往復する', () => {
    const r = parseSharedHand(ROUND_TRIP[2] ?? '', rule());
    if (r.kind !== 'ok') throw new Error('ok でない');
    expect(r.value.melds[0]).toEqual({
      type: 'pon',
      tile: { type: 'p', n: 5, red: true }
    });
    expect(r.value.melds[1]).toEqual({
      type: 'kan',
      tile: { type: 'z', n: 7 },
      closed: false
    });
    const empty = parseSharedHand('#v=1&m=p.k.a', rule());
    if (empty.kind !== 'ok') throw new Error('ok でない');
    expect(empty.value.melds).toEqual([
      { type: 'pon', tile: null },
      { type: 'kan', tile: null, closed: false },
      { type: 'kan', tile: null, closed: true }
    ]);
    expect(buildSharedHandUrl(empty.value, BASE)).toBe(`${BASE}#v=1&m=p.k.a`);
  });

  it('AC-2: 色の連続をまとめない表記(設計書 §3.4 の 4 本目)も同じ牌姿に解析できる', () => {
    const a = parseSharedHand(
      '#v=1&h=1m1p1s1z9m9p9s2z3z5z6z7z1m1p&d=1m1p1s9m9p&u=1s9s2z3z5z&n=4&w=ss',
      rule()
    );
    const b = parseSharedHand(ROUND_TRIP[3] ?? '', rule());
    expect(a.kind).toBe('ok');
    expect(a).toEqual(b);
  });

  it('AC-3: 生成の境界', () => {
    const empty = {
      hand: [],
      melds: [],
      dora: [],
      uradora: [],
      nuki: 0,
      round: 'east' as const,
      seat: 'east' as const
    };
    expect(buildSharedHandUrl(empty, BASE)).toBe(`${BASE}#v=1`);
    expect(buildSharedHandUrl(empty, `${BASE}#x`)).toBe(`${BASE}#v=1`);
    expect(buildSharedHandUrl(empty, null)).toBeNull();
    expect(buildSharedHandUrl(empty, 'http://example.test/')).toBeNull();
  });
});

describe('Issue #215: parseSharedHand の分類', () => {
  it.each([
    '#v',
    '#v=',
    '#v=2&h=1m',
    '#v=1&h=',
    '#v=1&h=2m',
    '#v=1&h=11111p',
    '#v=1&h=000p',
    '#v=1&h=5555p0p',
    '#v=1&n=5',
    '#v=1&n=04',
    '#v=1&w=en',
    '#v=1&w=e',
    '#v=1&m=k0p',
    '#v=1&m=a0s',
    '#v=1&m=p1z..p2z',
    '#v=1&h=1m&h=1m',
    '#v=1&m=p1z.p2z.p3z.p5z.p6z',
    '#v=1&d=19m19p19s',
    '#v=1&m=p1z&h=1199m1199p1199s'
  ])('AC-4: %s は invalid', hash => {
    expect(parseSharedHand(hash, rule()).kind).toBe('invalid');
  });

  it.each(['', '#', '#foo', '#h=1m', '#nav=1'])('AC-5: %j は none', hash => {
    expect(parseSharedHand(hash, rule()).kind).toBe('none');
  });

  it.each([
    ['#v=1&h=00p', rule({ red: 1 }), rule({ red: 2 })],
    ['#v=1&h=5555p', rule({ red: 1 }), rule({ red: 0 })],
    ['#v=1&h=0p', rule({ red: 0 }), rule({ red: 1 })],
    ['#v=1&m=p0p', rule({ red: 0 }), rule({ red: 1 })],
    ['#v=1&n=1', rule({ north: 'yakuhai' }), rule({ north: 'nukidora' })]
  ])(
    'AC-6: %s は不一致のルールで rule-mismatch、合うルールで ok',
    (hash, bad, good) => {
      expect(parseSharedHand(hash, bad)).toEqual({ kind: 'rule-mismatch' });
      expect(parseSharedHand(hash, good).kind).toBe('ok');
    }
  );
});
