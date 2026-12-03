import { DEFAULT_RULE, type RedDora, type Rule } from '../../core/rule';

export interface PremiseRuleLabel {
  // 並び(出力順)と同じ順に書く: 赤 → ツモ損 → 北の扱い(共通役牌)
  key: 'red' | 'tsumoLoss' | 'north';
  label: string;
  /** 固定状態でも出すか(H7-1: ツモ損と共通役牌だけ true) */
  keepWhenStuck: boolean;
}

const RED_LABELS: Record<RedDora, string> = {
  0: '赤なし',
  1: '赤2',
  2: '赤4'
};

// `rule-items.ts` の名称を計算画面用に縮めたもの(Issue 190 第6版)。設定画面等の表記は変えない
const TSUMO_LOSS_LABELS: Partial<Record<Rule['tsumoLoss'], string>> = {
  'north-split': '北家折半',
  'ron-split': 'ロン折半'
};

/**
 * 計算の前提カードに表示するルールのピルを出力順(赤 → ツモ損 → 共通役牌)で返す(Issue 190)。
 * 所定値の基準は DEFAULT_RULE。雀魂・一番街ルールとの差分の項目・一発・オープン立直・本場・供託は出さない。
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

  if (rule.north !== DEFAULT_RULE.north) {
    labels.push({ key: 'north', label: '共通役牌', keepWhenStuck: true });
  }

  return labels;
}
