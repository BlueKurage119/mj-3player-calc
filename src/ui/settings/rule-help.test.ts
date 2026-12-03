import { describe, expect, it } from 'vitest';
import {
  LOCAL_YAKU_SET_DESCRIPTIONS,
  RULE_HELP_TEXTS,
  TSUMO_LOSS_DESCRIPTIONS,
  ruleItemLabel
} from './rule-help';

describe('D6-rule-help (§4.4)', () => {
  it('D6-rule-help-keys: help対象キーが9項目と完全に一致する', () => {
    const keys = Object.keys(RULE_HELP_TEXTS).sort();
    const expectedKeys = [
      'depositPoint',
      'doubleYakuman',
      'honbaPoint',
      'multipleYakuman',
      'north',
      'openRiichi',
      'red',
      'roundedMangan',
      'tenhoDoubleYakuman'
    ].sort();

    expect(keys).toEqual(expectedKeys);
  });

  it('D6-rule-help-excludes: 連風牌の雀頭・ツモ損・ローカル役を含まない', () => {
    expect('doubleWindFu' in RULE_HELP_TEXTS).toBe(false);
    expect('tsumoLoss' in RULE_HELP_TEXTS).toBe(false);
    expect('localYakuSet' in RULE_HELP_TEXTS).toBe(false);
  });

  it('D6-rule-help-texts: 監修で確定した文言と、積み棒の表示名', () => {
    expect(RULE_HELP_TEXTS.red).toBe(
      '2枚では各1枚、4枚では各2枚の5筒・5索を赤ドラにします。'
    );
    expect(RULE_HELP_TEXTS.honbaPoint).toBe(
      '0〜10,000点の範囲内で、200の整数倍になるように指定してください。'
    );
    expect(RULE_HELP_TEXTS.depositPoint).toBe(
      '0〜10,000点の範囲内で、100の整数倍になるように指定してください。'
    );
    expect(RULE_HELP_TEXTS.roundedMangan).toBe(
      '基本点1,920点（子のロン7,700点）を満貫にできます。'
    );
    expect(RULE_HELP_TEXTS.multipleYakuman).toBe(
      'オフにすると、点数の高い役満で計算されます。'
    );
    expect(RULE_HELP_TEXTS.doubleYakuman).toBe(
      '国士無双十三面待ち・四暗刻単騎・純正九蓮宝燈・大四喜と、ローカル役の純正緑一色・大七星をダブル役満にします。オフのときは役満です。'
    );
    expect(RULE_HELP_TEXTS.tenhoDoubleYakuman).toBe(
      '天和のとき、国士無双・九蓮宝燈・四暗刻を十三面待ち・純正・単騎とみなすかを選びます。「最大解釈」では最も高い読み方で計算します。「和了牌」では最後に入力した牌を和了牌として判別します。ダブル役満がオフのときは使いません。'
    );
    expect(RULE_HELP_TEXTS.north?.split('\n')).toHaveLength(2);
    expect(ruleItemLabel({ key: 'honbaPoint', label: '本場' })).toBe('積み棒');
    expect(ruleItemLabel({ key: 'depositPoint', label: '供託' })).toBe('供託');
  });

  it('D6-rule-help-tsumoloss: ツモ損は help 対象外で、説明は3選択肢ぶん docs 確定文言で用意される', () => {
    expect('tsumoLoss' in RULE_HELP_TEXTS).toBe(false);
    expect(TSUMO_LOSS_DESCRIPTIONS).toEqual({
      loss: '通常どおり計算し、北家の負担分は誰も払わない',
      'north-split': '北家の負担額を、ツモられた2人で折半して上乗せする',
      'ron-split': 'ロンの打点を、親子に関わらず2人で折半して支払う'
    });
  });

  it('I197-rule-help-localyaku: ローカル役は help 対象外で、説明は3選択肢ぶん用意される', () => {
    expect('localYakuSet' in RULE_HELP_TEXTS).toBe(false);
    expect(LOCAL_YAKU_SET_DESCRIPTIONS).toEqual({
      none: 'ローカル役を採用しない',
      ichibangai:
        '燕返し・槓振り・推不倒・十二落抬・五門斉・三連刻・一色三順・人和・四連刻・一色四順・紅孔雀・紅一点・黒一色・大車輪・大竹林・石の上にも三年・十三不搭・金門橋・東北新幹線・純正緑一色・大七星を採用する',
      holojan:
        '三連刻・三風刻・一色三順・一色四順・四連刻・人和・大車輪・大竹林・十三不搭を採用する'
    });
  });
});
