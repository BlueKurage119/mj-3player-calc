/**
 * ルールプリセット定義と一致判定
 *
 * 出典:
 * - docs/mahjong-rules.md 冒頭 (雀魂・一番街ルール(段位戦)の値は所定値)
 * - ホロじゃん: オーナー提供情報(公式照合未実施)。Issue #197(ローカル役は Issue #113 のオーナー判断 2026-12-03 でなしに改訂)
 */

import { compareRules, DEFAULT_RULE, type Rule } from './rule';

export type RulePresetId = 'ranked' | 'holojan';

export interface RulePreset {
  id: RulePresetId;
  /** UI 表示名 */
  name: string;
  rule: Readonly<Rule>;
}

/** ホロじゃんルール (段位戦との差分: 切り上げ満貫あり・天和時のダブル役満は和了牌) */
export const HOLOJAN_RULE: Readonly<Rule> = Object.freeze({
  ...DEFAULT_RULE,
  roundedMangan: true,
  tenhoDoubleYakuman: 'by-winning-tile'
});

export const RULE_PRESETS: readonly Readonly<RulePreset>[] = Object.freeze([
  Object.freeze({
    id: 'ranked',
    name: '雀魂・一番街ルール',
    rule: DEFAULT_RULE
  }),
  Object.freeze({
    id: 'holojan',
    name: 'ホロじゃんルール',
    rule: HOLOJAN_RULE
  })
]);

export const findRulePreset = (
  rule: Readonly<Rule>
): RulePresetId | 'custom' => {
  for (const preset of RULE_PRESETS) {
    if (compareRules(rule, preset.rule)) {
      return preset.id;
    }
  }
  return 'custom';
};

export type PresetMatch =
  | { kind: 'builtin'; id: RulePresetId; name: string }
  | { kind: 'user'; name: string }
  | { kind: 'custom' };

/** 組み込み → 利用者(配列順)の順に compareRules で照合する */
export const matchPreset = (
  rule: Readonly<Rule>,
  userPresets: readonly { name: string; rule: Readonly<Rule> }[]
): PresetMatch => {
  for (const preset of RULE_PRESETS) {
    if (compareRules(rule, preset.rule)) {
      return { kind: 'builtin', id: preset.id, name: preset.name };
    }
  }
  for (const preset of userPresets) {
    if (compareRules(rule, preset.rule)) {
      return { kind: 'user', name: preset.name };
    }
  }
  return { kind: 'custom' };
};
