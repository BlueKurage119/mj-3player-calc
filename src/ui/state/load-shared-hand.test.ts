import { describe, expect, it } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import type { Tile } from '../../core/tile';
import { isInputEmpty } from '../share-link/is-input-empty';
import { type AppState, appReducer, createInitialState } from './app-state';

const t = (type: Tile['type'], n: number): Tile => ({ type, n }) as Tile;

describe('Issue #215: load-shared-hand reducer', () => {
  it('AC-7: 入力・風を置き換え、本場・供託を残し、状況役と一時状態と画面を初期化する', () => {
    const base = createInitialState(createDefaultRule());
    const before: AppState = {
      ...base,
      screen: 'help',
      returnScreen: 'license',
      helpFocus: 'engine',
      helpReturn: 'settings',
      table: { round: 'south', seat: 'west', continue: 2, deposit: 1 },
      input: { ...base.input, hand: [t('m', 1)], dora: [t('p', 9)] },
      handOptions: { ...base.handOptions, riichi: 'riichi', ippatsu: true },
      inputFocus: { type: 'hand' },
      tenkeyBuffer: '3',
      callPrompt: { stage: null }
    };
    const after = appReducer(before, {
      type: 'load-shared-hand',
      value: {
        hand: [t('p', 1), t('p', 2)],
        melds: [{ type: 'pon', tile: t('z', 5) }],
        dora: [t('s', 9)],
        uradora: [t('s', 1)],
        nuki: 2,
        round: 'west',
        seat: 'south'
      }
    });

    expect(after.input).toEqual({
      hand: [t('p', 1), t('p', 2)],
      melds: [{ type: 'pon', tile: t('z', 5) }],
      dora: [t('s', 9)],
      uradora: [t('s', 1)],
      nuki: 2
    });
    expect(after.table).toEqual({
      round: 'west',
      seat: 'south',
      continue: 2,
      deposit: 1
    });
    expect(after.handOptions).toEqual(base.handOptions);
    expect(after.inputFocus).toBeNull();
    expect(after.tenkeyBuffer).toBe('');
    expect(after.callPrompt).toBeNull();
    expect(after.screen).toBe('main');
    expect(after.returnScreen).toBe('main');
    expect(after.helpReturn).toBe('main');
    expect(after.helpFocus).toBeNull();
  });
});

describe('Issue #215: isInputEmpty', () => {
  const base = createInitialState(createDefaultRule());

  it('AC-8: 初期入力と tenkeyBuffer のみの状態は空', () => {
    expect(isInputEmpty(base.input)).toBe(true);
    const typing = { ...base, inputFocus: { type: 'hand' as const } };
    expect(isInputEmpty({ ...typing, tenkeyBuffer: '3' }.input)).toBe(true);
  });

  it.each([
    ['手牌', { hand: [t('m', 1)] }],
    ['副露(牌未設定)', { melds: [{ type: 'pon' as const, tile: null }] }],
    ['ドラ', { dora: [t('p', 1)] }],
    ['裏ドラ', { uradora: [t('p', 1)] }],
    ['抜き北', { nuki: 1 }]
  ])('AC-8: %s が 1 つあれば空でない', (_name, patch) => {
    expect(isInputEmpty({ ...base.input, ...patch })).toBe(false);
  });
});
