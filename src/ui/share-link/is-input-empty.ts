import type { AppInput } from '../state';

/** 手牌・副露・ドラ・裏ドラが空で抜き北が 0 か。風・本場・供託・状況役・テンキー入力途中は判定に含めない */
export function isInputEmpty(input: AppInput): boolean {
  return (
    input.hand.length === 0 &&
    input.melds.length === 0 &&
    input.dora.length === 0 &&
    input.uradora.length === 0 &&
    input.nuki === 0
  );
}
