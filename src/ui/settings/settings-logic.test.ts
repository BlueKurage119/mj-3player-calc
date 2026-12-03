import { describe, expect, it } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import { type NumberRuleItem, RULE_ITEMS } from '../../core/rule-items';
import type { SelectRuleItem } from '../../core/rule-items';
import {
  changedDetailLabels,
  choiceOptions,
  choiceValue,
  commitPointValue,
  currentChoiceLabel,
  formatChangedSummary,
  isRuleItemDisabled,
  resolveChoice,
  sanitizeDigits,
  switchRuleValue,
  switchSelected
} from './settings-logic';

describe('D6-settings-logic (§4.3・§4.5)', () => {
  const honbaItem = RULE_ITEMS.find(
    i => i.key === 'honbaPoint'
  ) as NumberRuleItem;
  const depositItem = RULE_ITEMS.find(
    i => i.key === 'depositPoint'
  ) as NumberRuleItem;

  it('D6-logic-commitPointValue: 設計書 §4.5 の例および境界値どおりに切り捨て・clampされる', () => {
    // 本場: min=0, max=10000, step=200
    // 250 → 200 (下側の刻みへ切り捨て)
    expect(commitPointValue('250', honbaItem, 200)).toBe(200);
    // 10200 → 10000 (max で clamp)
    expect(commitPointValue('10200', honbaItem, 200)).toBe(10000);
    // 0 → 0
    expect(commitPointValue('0', honbaItem, 200)).toBe(0);
    // 空欄 → 元の値 (current)
    expect(commitPointValue('', honbaItem, 200)).toBe(200);
    // 負数 → min (0)
    expect(commitPointValue('-50', honbaItem, 200)).toBe(0);

    // 供託: min=0, max=10000, step=1000
    // 1050 → 1000 (下側の刻みへ切り捨て)
    expect(commitPointValue('1050', depositItem, 1000)).toBe(1000);
    // 50 → 0
    expect(commitPointValue('50', depositItem, 1000)).toBe(0);
    // 空欄 → 元の値 (current)
    expect(commitPointValue('', depositItem, 1000)).toBe(1000);
  });

  it('D6-logic-sanitizeDigits: 全角数字・英字・記号が除去され半角数字のみ残る', () => {
    expect(sanitizeDigits('2a5０')).toBe('25');
    expect(sanitizeDigits('abc123xyz')).toBe('123');
    expect(sanitizeDigits('10,000点')).toBe('10000');
    expect(sanitizeDigits('')).toBe('');
  });

  it('D6-logic-changedDetailLabels: 既定値と異なる詳細項目のラベルを DETAIL_RULE_KEYS 順で返す', () => {
    const defaultRule = createDefaultRule();

    // 変更なし
    expect(changedDetailLabels(defaultRule)).toEqual([]);

    // 本場(honbaPoint) と 数え役満(accumlatedYakuman) を変更
    const modifiedRule1 = {
      ...defaultRule,
      honbaPoint: 400,
      accumlatedYakuman: false
    };
    // DETAIL_RULE_KEYS では points グループの honbaPoint が先、yakuman グループの accumlatedYakuman が後
    expect(changedDetailLabels(modifiedRule1)).toEqual(['積み棒', '数え役満']);

    // 基本項目(赤ドラ)を変更しても詳細には影響しない
    const modifiedRule2 = {
      ...modifiedRule1,
      red: 0 as const
    };
    expect(changedDetailLabels(modifiedRule2)).toEqual(['積み棒', '数え役満']);

    // ダブル役満とローカル役の変更が詳細サマリーに反映される
    expect(
      changedDetailLabels({
        ...defaultRule,
        doubleYakuman: false,
        localYakuSet: 'ichibangai'
      })
    ).toEqual(['ダブル役満', 'ローカル役']);
  });

  it('D6-logic-formatChangedSummary: 変更件数に応じたサマリー文字列を生成する (0/1/3/4/5件)', () => {
    // 0件 → null
    expect(formatChangedSummary([])).toBeNull();

    // 1件 → 単一ラベル
    expect(formatChangedSummary(['積み棒'])).toBe('積み棒');

    // 3件 → ・区切り
    expect(formatChangedSummary(['積み棒', '供託', '数え役満'])).toBe(
      '積み棒・供託・数え役満'
    );

    // 4件 → 先頭3件 + ほか1件
    expect(
      formatChangedSummary(['積み棒', '供託', '数え役満', '役満の複合'])
    ).toBe('積み棒・供託・数え役満ほか1件');

    // 5件 → 先頭3件 + ほか2件
    expect(
      formatChangedSummary([
        '積み棒',
        '供託',
        '数え役満',
        '役満の複合',
        'オープン立直'
      ])
    ).toBe('積み棒・供託・数え役満ほか2件');
  });
});

describe('D6-settings-logic-choice: 選択項目のボタン群・ダイアログ用の写像', () => {
  const find = (key: string) =>
    RULE_ITEMS.find(i => i.key === key) as SelectRuleItem;
  const rule = createDefaultRule();

  it('D6-logic-choiceOptions: 選択肢が文字列値とRULE_ITEMSのラベルへ写る', () => {
    expect(choiceOptions(find('red'))).toEqual([
      { value: '0', label: '赤なし' },
      { value: '1', label: '2枚' },
      { value: '2', label: '4枚' }
    ]);
    expect(choiceOptions(find('tsumoLoss')).map(o => o.value)).toEqual([
      'loss',
      'north-split',
      'ron-split'
    ]);
  });

  it('D6-logic-choiceValue: 現在値が文字列値と表示ラベルへ写る', () => {
    expect(choiceValue(find('doubleWindFu'), rule)).toBe('4');
    expect(choiceValue(find('north'), { ...rule, north: 'yakuhai' })).toBe(
      'yakuhai'
    );
    expect(
      currentChoiceLabel(find('tsumoLoss'), { ...rule, tsumoLoss: 'ron-split' })
    ).toBe('ロン打点折半');
  });

  it('D6-logic-resolveChoice: 文字列値から元の型のルール値へ戻り、該当なしは undefined', () => {
    expect(resolveChoice(find('red'), '2')).toBe(2);
    expect(resolveChoice(find('doubleWindFu'), '2')).toBe(2);
    expect(resolveChoice(find('tsumoLoss'), 'north-split')).toBe('north-split');
    expect(resolveChoice(find('red'), 'x')).toBeUndefined();
  });
});

describe('I196-settings-logic-switch: スイッチ項目の選択状態と値の変換', () => {
  const baseRule = createDefaultRule();

  it('I196-logic-switchSelected: localYakuSet は ichibangai で true、none と holojan で false、boolean 項目は値どおり', () => {
    expect(
      switchSelected('localYakuSet', {
        ...baseRule,
        localYakuSet: 'ichibangai'
      })
    ).toBe(true);
    expect(
      switchSelected('localYakuSet', { ...baseRule, localYakuSet: 'none' })
    ).toBe(false);
    expect(
      switchSelected('localYakuSet', { ...baseRule, localYakuSet: 'holojan' })
    ).toBe(false);

    expect(
      switchSelected('doubleYakuman', { ...baseRule, doubleYakuman: true })
    ).toBe(true);
    expect(
      switchSelected('doubleYakuman', { ...baseRule, doubleYakuman: false })
    ).toBe(false);
    expect(switchSelected('kuitan', { ...baseRule, kuitan: true })).toBe(true);
    expect(switchSelected('kuitan', { ...baseRule, kuitan: false })).toBe(
      false
    );
  });

  it('I196-logic-switchRuleValue: localYakuSet は true で ichibangai、false で none、boolean 項目は入力どおり', () => {
    expect(switchRuleValue('localYakuSet', true)).toBe('ichibangai');
    expect(switchRuleValue('localYakuSet', false)).toBe('none');
    expect(switchRuleValue('doubleYakuman', true)).toBe(true);
    expect(switchRuleValue('doubleYakuman', false)).toBe(false);
    expect(switchRuleValue('openRiichi', true)).toBe(true);
    expect(switchRuleValue('openRiichi', false)).toBe(false);
  });
});

describe('I198-settings-logic: 天和時のダブル役満の無効判定と変更ラベル', () => {
  const baseRule = createDefaultRule();

  it('I198-logic-disabled: doubleYakuman=false のときのみ tenhoDoubleYakuman が無効になる', () => {
    const doubleOff = { ...baseRule, doubleYakuman: false };
    const doubleOn = { ...baseRule, doubleYakuman: true };

    expect(isRuleItemDisabled('tenhoDoubleYakuman', doubleOff)).toBe(true);
    expect(isRuleItemDisabled('tenhoDoubleYakuman', doubleOn)).toBe(false);

    for (const item of RULE_ITEMS) {
      if (item.key !== 'tenhoDoubleYakuman') {
        expect(isRuleItemDisabled(item.key, doubleOff)).toBe(false);
      }
    }
  });

  it('I198-logic-changedDetailLabels: doubleYakuman=false でも tenhoDoubleYakuman が規定外なら変更一覧に含まれる', () => {
    expect(
      changedDetailLabels({
        ...baseRule,
        doubleYakuman: false,
        tenhoDoubleYakuman: 'by-winning-tile'
      })
    ).toEqual(['ダブル役満', '天和時のダブル役満']);
  });
});
