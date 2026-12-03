import { describe, expect, test } from 'vitest';
import {
  createDefaultRule,
  DEFAULT_ACCUMLATED_YAKUMAN,
  DEFAULT_DEPOSIT_POINT,
  DEFAULT_DOUBLE_YAKUMAN,
  DEFAULT_HONBA_POINT,
  DEFAULT_IPPATSU,
  DEFAULT_KUITAN,
  DEFAULT_LOCAL_YAKU_SET,
  DEFAULT_MULTIPLE_YAKUMAN,
  DEFAULT_OPEN_RIICHI,
  DEFAULT_ROUNDED_MANGAN,
  DEFAULT_RULE,
  DEPOSIT_POINT_STEP,
  HONBA_POINT_STEP,
  type Rule
} from './rule';
import {
  findRulePreset,
  HOLOJAN_RULE,
  matchPreset,
  RULE_PRESETS
} from './rule-preset';

describe('B3: ルールプリセット (B3-P01〜B3-P06)', () => {
  test('B3-P01: RULE_PRESETS の構成', () => {
    expect(RULE_PRESETS).toHaveLength(2);
    expect(RULE_PRESETS[0]?.id).toBe('ranked');
    expect(RULE_PRESETS[0]?.name).toBe('雀魂・一番街ルール');
    expect(RULE_PRESETS[1]?.id).toBe('holojan');
    expect(RULE_PRESETS[1]?.name).toBe('ホロじゃんルール');
  });

  test('B3-P02: 雀魂・一番街ルールが DEFAULT_RULE を参照、ホロじゃんルールが HOLOJAN_RULE を参照', () => {
    expect(RULE_PRESETS[0]?.rule).toBe(DEFAULT_RULE);
    expect(RULE_PRESETS[1]?.rule).toBe(HOLOJAN_RULE);
  });

  test('B3-P03: 既定ルールの判定', () => {
    expect(findRulePreset(createDefaultRule())).toBe('ranked');
  });

  const cases: [keyof Rule, Rule][] = [
    ['red', { ...createDefaultRule(), red: 0 }],
    [
      'honbaPoint',
      {
        ...createDefaultRule(),
        honbaPoint: DEFAULT_HONBA_POINT + HONBA_POINT_STEP
      }
    ],
    [
      'depositPoint',
      {
        ...createDefaultRule(),
        depositPoint: DEFAULT_DEPOSIT_POINT + DEPOSIT_POINT_STEP
      }
    ],
    ['ippatsu', { ...createDefaultRule(), ippatsu: !DEFAULT_IPPATSU }],
    ['kuitan', { ...createDefaultRule(), kuitan: !DEFAULT_KUITAN }],
    [
      'roundedMangan',
      { ...createDefaultRule(), roundedMangan: !DEFAULT_ROUNDED_MANGAN }
    ],
    ['doubleWindFu', { ...createDefaultRule(), doubleWindFu: 2 }],
    [
      'accumlatedYakuman',
      {
        ...createDefaultRule(),
        accumlatedYakuman: !DEFAULT_ACCUMLATED_YAKUMAN
      }
    ],
    [
      'multipleYakuman',
      { ...createDefaultRule(), multipleYakuman: !DEFAULT_MULTIPLE_YAKUMAN }
    ],
    [
      'doubleYakuman',
      { ...createDefaultRule(), doubleYakuman: !DEFAULT_DOUBLE_YAKUMAN }
    ],
    [
      'tenhoDoubleYakuman',
      { ...createDefaultRule(), tenhoDoubleYakuman: 'by-winning-tile' }
    ],
    ['north', { ...createDefaultRule(), north: 'yakuhai' }],
    ['tsumoLoss', { ...createDefaultRule(), tsumoLoss: 'north-split' }],
    ['localYakuSet', { ...createDefaultRule(), localYakuSet: 'ichibangai' }],
    ['openRiichi', { ...createDefaultRule(), openRiichi: !DEFAULT_OPEN_RIICHI }]
  ];

  test.each(cases)('B3-P04: %s', (key, rule) => {
    const defaultKeys = Object.keys(DEFAULT_RULE);
    expect(defaultKeys).toHaveLength(15);
    expect(cases).toHaveLength(15);
    expect(cases.map(([k]) => k).sort()).toEqual([...defaultKeys].sort());
    expect(rule[key]).not.toEqual(DEFAULT_RULE[key]);
    expect(findRulePreset(rule)).toBe('custom');
  });

  test('I196-P01: localYakuSet が holojan でも custom になる', () => {
    expect(DEFAULT_LOCAL_YAKU_SET).toBe('none');
    expect(
      findRulePreset({ ...createDefaultRule(), localYakuSet: 'holojan' })
    ).toBe('custom');
  });

  test('I197-P01: HOLOJAN_RULE が仕様どおりの差分で、findRulePreset で holojan になり、1項目変更で custom になる', () => {
    // 出典: Issue #113 のオーナー判断 2026-12-03(#197 の差分を改訂)
    expect(HOLOJAN_RULE).toEqual({
      ...DEFAULT_RULE,
      roundedMangan: true,
      tenhoDoubleYakuman: 'by-winning-tile'
    });
    expect(HOLOJAN_RULE.localYakuSet).toBe('none');
    expect(findRulePreset(HOLOJAN_RULE)).toBe('holojan');
    expect(findRulePreset({ ...HOLOJAN_RULE, localYakuSet: 'holojan' })).toBe(
      'custom'
    );
    expect(findRulePreset({ ...HOLOJAN_RULE, roundedMangan: false })).toBe(
      'custom'
    );
    expect(findRulePreset({ ...HOLOJAN_RULE, kuitan: false })).toBe('custom');
    // 天和時のダブル役満だけ変えると custom
    expect(
      findRulePreset({ ...HOLOJAN_RULE, tenhoDoubleYakuman: 'always' })
    ).toBe('custom');
    // 雀魂・一番街ルールの天和項目の既定は always で、ホロじゃんとは差分になる
    expect(DEFAULT_RULE.tenhoDoubleYakuman).toBe('always');
    expect(HOLOJAN_RULE.tenhoDoubleYakuman).toBe('by-winning-tile');
    expect(
      findRulePreset({
        ...createDefaultRule(),
        tenhoDoubleYakuman: 'by-winning-tile'
      })
    ).toBe('custom');
  });

  test('B3-P05: 不変性', () => {
    expect(Object.isFrozen(RULE_PRESETS)).toBe(true);
    expect(Object.isFrozen(RULE_PRESETS[0])).toBe(true);
    expect(Object.isFrozen(RULE_PRESETS[1])).toBe(true);
    expect(Object.isFrozen(HOLOJAN_RULE)).toBe(true);
  });

  test('B3-P06: 引数を変更しない', () => {
    const original = createDefaultRule();
    const snapshot = { ...original };
    expect(findRulePreset(original)).toBe('ranked');
    expect(original).toEqual(snapshot);

    const frozen = Object.freeze(createDefaultRule());
    expect(() => findRulePreset(frozen)).not.toThrow();
    expect(findRulePreset(frozen)).toBe('ranked');
  });

  test('I113-P01: matchPreset は組み込み優先・利用者配列順・不一致時は custom を返す', () => {
    const redZero = { ...createDefaultRule(), red: 0 as const };
    const kuitanOff = { ...createDefaultRule(), kuitan: false };
    const userPresets = [
      { name: '標準の別名', rule: createDefaultRule() },
      { name: '赤なし', rule: redZero },
      { name: '赤なし重複', rule: redZero }
    ];

    expect(matchPreset(createDefaultRule(), userPresets)).toEqual({
      kind: 'builtin',
      id: 'ranked',
      name: '雀魂・一番街ルール'
    });
    expect(matchPreset(HOLOJAN_RULE, userPresets)).toEqual({
      kind: 'builtin',
      id: 'holojan',
      name: 'ホロじゃんルール'
    });
    expect(matchPreset(redZero, userPresets)).toEqual({
      kind: 'user',
      name: '赤なし'
    });
    expect(matchPreset(kuitanOff, userPresets)).toEqual({
      kind: 'custom'
    });
  });
});
