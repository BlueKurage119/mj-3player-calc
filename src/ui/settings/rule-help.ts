import type { LocalYakuSet, Rule } from '../../core/rule';
import type { RuleItem } from '../../core/rule-items';

/** 設定画面での表示名。core の label を使わない項目だけ上書きする(積み棒は画面全体で共通の呼び名に揃える) */
export const RULE_LABEL_OVERRIDES: Partial<Record<RuleItem['key'], string>> = {
  honbaPoint: '積み棒'
};

/** 設定画面で表示する項目名 */
export const ruleItemLabel = (item: Pick<RuleItem, 'key' | 'label'>): string =>
  RULE_LABEL_OVERRIDES[item.key] ?? item.label;

/** help ツールチップの文言(改行は \n。表示側で改行として扱う)。連風牌の雀頭・ツモ損・ローカル役には付けない */
export const RULE_HELP_TEXTS: Partial<Record<RuleItem['key'], string>> = {
  north:
    '抜きドラ: 抜いた北1枚につき1飜。抜かずに手牌で使う北は客風牌扱いです。\n共通役牌: 北の刻子・槓子で1飜役「役牌：北」。',
  openRiichi:
    'オープンリーチは2飜、オープンダブルリーチは3飜です。立直の選択肢に加わります。',
  honbaPoint:
    '0〜10,000点の範囲内で、200の整数倍になるように指定してください。',
  depositPoint:
    '0〜10,000点の範囲内で、100の整数倍になるように指定してください。',
  red: '2枚では各1枚、4枚では各2枚の5筒・5索を赤ドラにします。',
  roundedMangan: '基本点1,920点（子のロン7,700点）を満貫にできます。',
  multipleYakuman: 'オフにすると、点数の高い役満で計算されます。',
  doubleYakuman:
    '国士無双十三面待ち・四暗刻単騎・純正九蓮宝燈・大四喜と、ローカル役の純正緑一色・大七星をダブル役満にします。オフのときは役満です。',
  tenhoDoubleYakuman:
    '天和のとき、国士無双・九蓮宝燈・四暗刻を十三面待ち・純正・単騎とみなすかを選びます。「最大解釈」では最も高い読み方で計算します。「和了牌」では最後に入力した牌を和了牌として判別します。ダブル役満がオフのときは使いません。'
};

/** ツモ損ダイアログの選択肢ごとの説明 (docs/mahjong-rules.md §3.1 の確定事項) */
export const TSUMO_LOSS_DESCRIPTIONS: Record<Rule['tsumoLoss'], string> = {
  loss: '通常どおり計算し、北家の負担分は誰も払わない',
  'north-split': '北家の負担額を、ツモられた2人で折半して上乗せする',
  'ron-split': 'ロンの打点を、親子に関わらず2人で折半して支払う'
};

/** ローカル役ダイアログの選択肢ごとの説明 (Issue #197) */
export const LOCAL_YAKU_SET_DESCRIPTIONS: Record<LocalYakuSet, string> = {
  none: 'ローカル役を採用しない',
  ichibangai:
    '燕返し・槓振り・推不倒・十二落抬・五門斉・三連刻・一色三順・人和・四連刻・一色四順・紅孔雀・紅一点・黒一色・大車輪・大竹林・石の上にも三年・十三不搭・金門橋・東北新幹線・純正緑一色・大七星を採用する',
  holojan:
    '三連刻・三風刻・一色三順・一色四順・四連刻・人和・大車輪・大竹林・十三不搭を採用する'
};
