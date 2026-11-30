import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE, type Rule } from '../../core/rule';
import { premiseRuleLabels } from './premise-rules';

describe('premiseRuleLabels (Issue 190)', () => {
  it('190-T2-1: 各ルール項目・選択肢ごとに期待するピルと keepWhenStuck を返し、対象外項目を出さない', () => {
    // 所定値そのままは赤2のみ(ツモ損は所定値なので出さない)
    expect(premiseRuleLabels(DEFAULT_RULE)).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false }
    ]);

    // 赤ドラ
    expect(premiseRuleLabels({ ...DEFAULT_RULE, red: 0 })).toEqual([
      { key: 'red', label: '赤なし', keepWhenStuck: false }
    ]);
    expect(premiseRuleLabels({ ...DEFAULT_RULE, red: 2 })).toEqual([
      { key: 'red', label: '赤4', keepWhenStuck: false }
    ]);

    // ツモ損(所定値と違うときだけ出て keepWhenStuck: true)
    expect(
      premiseRuleLabels({ ...DEFAULT_RULE, tsumoLoss: 'north-split' })
    ).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'tsumoLoss', label: '北家分折半', keepWhenStuck: true }
    ]);
    expect(
      premiseRuleLabels({ ...DEFAULT_RULE, tsumoLoss: 'ron-split' })
    ).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'tsumoLoss', label: 'ロン打点折半', keepWhenStuck: true }
    ]);

    // 喰い断なし(副露の有無を受け取らずに出す)
    expect(premiseRuleLabels({ ...DEFAULT_RULE, kuitan: false })).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'kuitan', label: '喰い断なし', keepWhenStuck: false }
    ]);

    // 切り上げ満貫
    expect(premiseRuleLabels({ ...DEFAULT_RULE, roundedMangan: true })).toEqual(
      [
        { key: 'red', label: '赤2', keepWhenStuck: false },
        { key: 'roundedMangan', label: '切り上げ満貫', keepWhenStuck: false }
      ]
    );

    // 数え役満なし
    expect(
      premiseRuleLabels({ ...DEFAULT_RULE, accumlatedYakuman: false })
    ).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'accumlatedYakuman', label: '数え役満なし', keepWhenStuck: false }
    ]);

    // 連風牌の雀頭
    expect(premiseRuleLabels({ ...DEFAULT_RULE, doubleWindFu: 2 })).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'doubleWindFu', label: '連風2符', keepWhenStuck: false }
    ]);

    // ローカル役あり
    expect(premiseRuleLabels({ ...DEFAULT_RULE, localYaku: true })).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'localYaku', label: 'ローカル役あり', keepWhenStuck: false }
    ]);

    // 北の扱い(共通役牌のみ keepWhenStuck: true)
    expect(premiseRuleLabels({ ...DEFAULT_RULE, north: 'yakuhai' })).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'north', label: '共通役牌', keepWhenStuck: true }
    ]);

    // 一発・オープン立直・本場・供託は変えても出ない
    expect(
      premiseRuleLabels({
        ...DEFAULT_RULE,
        ippatsu: false,
        openRiichi: true,
        honbaPoint: 400,
        depositPoint: 2000
      })
    ).toEqual([{ key: 'red', label: '赤2', keepWhenStuck: false }]);
  });

  it('190-T2-2: 役満まわり5項目の組み合わせ Y0〜Y4 がすべて設計書の仕様どおりになる', () => {
    const doubleKeys = [
      'kokushi13DoubleYakuman',
      'suankoTankiDoubleYakuman',
      'daisushiDoubleYakuman',
      'pureChurenDoubleYakuman'
    ] as const;

    // Y0: 5項目すべて所定値(true) -> 出ない
    expect(
      premiseRuleLabels(DEFAULT_RULE).some(x => x.key === 'yakumanVariants')
    ).toBe(false);

    const assertYakumanOff = (rule: Rule, name: string) => {
      const items = premiseRuleLabels(rule).filter(
        x => x.key === 'yakumanVariants'
      );
      expect(items, name).toEqual([
        { key: 'yakumanVariants', label: '多倍役満なし', keepWhenStuck: false }
      ]);
    };

    // Y1: 5項目すべて false
    assertYakumanOff(
      {
        ...DEFAULT_RULE,
        multipleYakuman: false,
        kokushi13DoubleYakuman: false,
        suankoTankiDoubleYakuman: false,
        daisushiDoubleYakuman: false,
        pureChurenDoubleYakuman: false
      },
      'Y1'
    );

    // Y2: 役満の複合だけ false、ダブル役満の4項目は true
    assertYakumanOff({ ...DEFAULT_RULE, multipleYakuman: false }, 'Y2');

    // Y3: 役満の複合は true、ダブル役満の4項目がすべて false
    assertYakumanOff(
      {
        ...DEFAULT_RULE,
        kokushi13DoubleYakuman: false,
        suankoTankiDoubleYakuman: false,
        daisushiDoubleYakuman: false,
        pureChurenDoubleYakuman: false
      },
      'Y3'
    );

    // Y4: ダブル役満の4項目のうち1つだけ false にした4通りすべて
    for (const k of doubleKeys) {
      assertYakumanOff({ ...DEFAULT_RULE, [k]: false }, `Y4:${k}`);
    }
  });

  it('190-T2-3: 複数項目が変わったときの出力順が「赤→ツモ損→差分→共通役牌」に完全一致する', () => {
    const rule: Rule = {
      ...DEFAULT_RULE,
      red: 2,
      tsumoLoss: 'north-split',
      kuitan: false,
      roundedMangan: true,
      accumlatedYakuman: false,
      doubleWindFu: 2,
      localYaku: true,
      multipleYakuman: false,
      north: 'yakuhai'
    };
    expect(premiseRuleLabels(rule).map(x => x.label)).toEqual([
      '赤4',
      '北家分折半',
      '喰い断なし',
      '切り上げ満貫',
      '数え役満なし',
      '連風2符',
      'ローカル役あり',
      '多倍役満なし',
      '共通役牌'
    ]);
  });
});
