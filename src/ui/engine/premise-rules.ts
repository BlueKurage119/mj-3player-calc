import { DEFAULT_RULE, type RedDora, type Rule } from '../../core/rule';

export interface PremiseRuleLabel {
  key:
    | 'red'
    | 'tsumoLoss'
    | 'kuitan'
    | 'roundedMangan'
    | 'accumlatedYakuman'
    | 'doubleWindFu'
    | 'localYaku'
    | 'yakumanVariants'
    | 'north';
  label: string;
  /** 固定状態でも出すか(H7-1: ツモ損と共通役牌だけ true) */
  keepWhenStuck: boolean;
}

const RED_LABELS: Record<RedDora, string> = {
  0: '赤なし',
  1: '赤2',
  2: '赤4'
};

const TSUMO_LOSS_LABELS: Partial<Record<Rule['tsumoLoss'], string>> = {
  'north-split': '北家分折半',
  'ron-split': 'ロン打点折半'
};

const YAKUMAN_VARIANT_KEYS = [
  'multipleYakuman',
  'kokushi13DoubleYakuman',
  'suankoTankiDoubleYakuman',
  'daisushiDoubleYakuman',
  'pureChurenDoubleYakuman'
] as const;

/**
 * 計算の前提カードに表示するルールのピルを出力順(赤 → ツモ損 → 差分 → 共通役牌)で返す(Issue 190)。
 * 所定値の基準は DEFAULT_RULE。一発・オープン立直・本場・供託は出さない。
 */
export function premiseRuleLabels(rule: Rule): PremiseRuleLabel[] {
  const labels: PremiseRuleLabel[] = [
    { key: 'red', label: RED_LABELS[rule.red], keepWhenStuck: false }
  ];

  if (rule.tsumoLoss !== DEFAULT_RULE.tsumoLoss) {
    const label = TSUMO_LOSS_LABELS[rule.tsumoLoss];
    if (label) {
      labels.push({ key: 'tsumoLoss', label, keepWhenStuck: true });
    }
  }

  if (rule.kuitan !== DEFAULT_RULE.kuitan) {
    labels.push({ key: 'kuitan', label: '喰い断なし', keepWhenStuck: false });
  }

  if (rule.roundedMangan !== DEFAULT_RULE.roundedMangan) {
    labels.push({
      key: 'roundedMangan',
      label: '切り上げ満貫',
      keepWhenStuck: false
    });
  }

  if (rule.accumlatedYakuman !== DEFAULT_RULE.accumlatedYakuman) {
    labels.push({
      key: 'accumlatedYakuman',
      label: '数え役満なし',
      keepWhenStuck: false
    });
  }

  if (rule.doubleWindFu !== DEFAULT_RULE.doubleWindFu) {
    labels.push({
      key: 'doubleWindFu',
      label: '連風2符',
      keepWhenStuck: false
    });
  }

  if (rule.localYaku !== DEFAULT_RULE.localYaku) {
    labels.push({
      key: 'localYaku',
      label: 'ローカル役あり',
      keepWhenStuck: false
    });
  }

  if (YAKUMAN_VARIANT_KEYS.some(k => rule[k] !== DEFAULT_RULE[k])) {
    labels.push({
      key: 'yakumanVariants',
      label: '多倍役満なし',
      keepWhenStuck: false
    });
  }

  if (rule.north !== DEFAULT_RULE.north) {
    labels.push({ key: 'north', label: '共通役牌', keepWhenStuck: true });
  }

  return labels;
}
