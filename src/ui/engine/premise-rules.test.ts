import { describe, expect, it } from 'vitest';
import { DEFAULT_RULE, type Rule } from '../../core/rule';
import { premiseRuleLabels } from './premise-rules';

describe('premiseRuleLabels (Issue 190)', () => {
  it('190-T2-1: 出す3項目の全選択肢で期待するピルと keepWhenStuck を返し、対象外項目を出さない', () => {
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

    // ツモ損(所定値と違うときだけ出て keepWhenStuck: true。短い表記)
    expect(
      premiseRuleLabels({ ...DEFAULT_RULE, tsumoLoss: 'north-split' })
    ).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'tsumoLoss', label: '北家折半', keepWhenStuck: true }
    ]);
    expect(
      premiseRuleLabels({ ...DEFAULT_RULE, tsumoLoss: 'ron-split' })
    ).toEqual([
      { key: 'red', label: '赤2', keepWhenStuck: false },
      { key: 'tsumoLoss', label: 'ロン折半', keepWhenStuck: true }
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

  it('190-T2-2: 差分の6項目を変えてもピルが出ない', () => {
    const onlyRed = [{ key: 'red', label: '赤2', keepWhenStuck: false }];
    const changes: Partial<Rule>[] = [
      { kuitan: false },
      { roundedMangan: true },
      { accumlatedYakuman: false },
      { doubleWindFu: 2 },
      { localYaku: true },
      { multipleYakuman: false },
      { kokushi13DoubleYakuman: false },
      { suankoTankiDoubleYakuman: false },
      { daisushiDoubleYakuman: false },
      { pureChurenDoubleYakuman: false }
    ];
    for (const change of changes) {
      expect(
        premiseRuleLabels({ ...DEFAULT_RULE, ...change }),
        JSON.stringify(change)
      ).toEqual(onlyRed);
    }

    // 10項目をすべて変えても同じ
    const all = Object.assign({}, ...changes) as Partial<Rule>;
    const labels = premiseRuleLabels({ ...DEFAULT_RULE, ...all });
    expect(labels).toEqual(onlyRed);
    for (const x of labels) {
      expect(['red', 'tsumoLoss', 'north']).toContain(x.key);
    }
  });

  it('190-T2-3: 全1,152通りの出力と順が完全一致する', () => {
    const redLabels = { 0: '赤なし', 1: '赤2', 2: '赤4' } as const;
    const lossLabels = { 'north-split': '北家折半', 'ron-split': 'ロン折半' };
    const diffOff = {
      kuitan: false,
      roundedMangan: true,
      accumlatedYakuman: false,
      doubleWindFu: 2,
      localYaku: true
    } as const;
    const yakumanOff = {
      multipleYakuman: false,
      kokushi13DoubleYakuman: false,
      suankoTankiDoubleYakuman: false,
      daisushiDoubleYakuman: false,
      pureChurenDoubleYakuman: false
    } as const;
    let count = 0;
    for (const red of [0, 1, 2] as const) {
      for (const tsumoLoss of ['loss', 'north-split', 'ron-split'] as const) {
        for (const north of ['nukidora', 'yakuhai'] as const) {
          for (let mask = 0; mask < 64; mask++) {
            const rule: Rule = { ...DEFAULT_RULE, red, tsumoLoss, north };
            const keys = Object.keys(diffOff) as (keyof typeof diffOff)[];
            keys.forEach((k, i) => {
              if (mask & (1 << i)) Object.assign(rule, { [k]: diffOff[k] });
            });
            if (mask & (1 << keys.length)) Object.assign(rule, yakumanOff);
            const expected = [
              redLabels[red],
              ...(tsumoLoss === 'loss' ? [] : [lossLabels[tsumoLoss]]),
              ...(north === 'yakuhai' ? ['共通役牌'] : [])
            ];
            expect(premiseRuleLabels(rule).map(x => x.label)).toEqual(expected);
            count++;
          }
        }
      }
    }
    expect(count).toBe(1152);

    // 代表: 複数項目が変わったとき
    expect(
      premiseRuleLabels({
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
      }).map(x => x.label)
    ).toEqual(['赤4', '北家折半', '共通役牌']);
  });
});
