import { describe, expect, it } from 'vitest';
import { createDefaultRule } from '../../core/rule';
import type { Tile } from '../../core/tile';
import { meldTiles } from '../screen/MeldArea';
import { type AppState, createInitialState } from './app-state';
import {
  VISIBLE_CALL_KINDS,
  applyCallCandidate,
  candidateDisplayMeld,
  enumerateCallCandidates,
  groupCallCandidates
} from './call-candidates';
import { maxHandLength } from './hand-rules';

const t = (code: string): Tile => {
  const head = code[0];
  const suit = code[1];
  if (head === '0' && (suit === 'p' || suit === 's')) {
    return { type: suit, n: 5, red: true };
  }
  const n = Number(head);
  if (suit === 'z') {
    return { type: 'z', n: n as 1 | 2 | 3 | 4 | 5 | 6 | 7 };
  }
  if ((suit === 'm' || suit === 'p' || suit === 's') && n === 5) {
    return { type: suit, n: 5, red: false };
  }
  return {
    type: suit as 'm' | 'p' | 's',
    n: n as 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9
  };
};

const tiles = (...codes: string[]): Tile[] => codes.map(t);

const makeState = (
  handCodes: string[],
  overrides: {
    melds?: AppState['input']['melds'];
    nuki?: number;
    red?: 0 | 1 | 2;
    north?: 'yakuhai' | 'nuki';
  } = {}
): Pick<AppState, 'input' | 'rule'> => {
  const baseRule = createDefaultRule();
  const base = createInitialState({
    ...baseRule,
    red: overrides.red ?? 1,
    north: overrides.north ?? 'nuki-dora'
  } as AppState['rule']);
  return {
    rule: base.rule,
    input: {
      ...base.input,
      hand: tiles(...handCodes),
      melds: overrides.melds ?? [],
      nuki: overrides.nuki ?? 0
    }
  };
};

describe('D4-1: 副露スマート入力 候補列挙・適用 (C1〜C10, C17, C29)', () => {
  it('D4-1-C1: ポン候補列挙と適用後の手牌・副露', () => {
    const state = makeState([
      '1p',
      '1p',
      '2p',
      '3p',
      '4p',
      '6p',
      '7p',
      '8p',
      '1s',
      '2s',
      '3s',
      '5z',
      '5z',
      '1p'
    ]);
    const candidates = enumerateCallCandidates(state);
    expect(candidates).toEqual([{ kind: 'pon', tile: t('1p') }]);

    const next = applyCallCandidate(state, { kind: 'pon', tile: t('1p') });
    expect(next).not.toBeNull();
    expect(next?.hand).toHaveLength(11);
    expect(next?.hand.filter(x => x.type === 'p' && x.n === 1)).toHaveLength(0);
    expect(next?.melds).toEqual([{ type: 'pon', tile: t('1p') }]);
  });

  it('D4-1-C2: 最後の牌を使わないポン・明槓は候補に出ない', () => {
    const state = makeState([
      '1p',
      '1p',
      '1p',
      '3p',
      '4p',
      '6p',
      '7p',
      '8p',
      '1s',
      '2s',
      '3s',
      '5z',
      '5z',
      '2p'
    ]);
    const candidates = enumerateCallCandidates(state);
    expect(candidates.some(c => c.kind === 'pon' || c.kind === 'minkan')).toBe(
      false
    );
  });

  it('D4-1-C3: 同種4枚で pon・minkan・ankan がこの順に列挙され、グループ化で pon(1)・kan(2) になる', () => {
    const state = makeState([
      '1s',
      '1s',
      '1s',
      '2p',
      '3p',
      '4p',
      '6p',
      '7p',
      '8p',
      '2s',
      '3s',
      '5z',
      '5z',
      '1s'
    ]);
    const candidates = enumerateCallCandidates(state);
    expect(candidates.map(c => c.kind)).toEqual(['pon', 'minkan', 'ankan']);
    expect(candidates).toEqual([
      { kind: 'pon', tile: t('1s') },
      { kind: 'minkan', tile: t('1s') },
      { kind: 'ankan', tile: t('1s') }
    ]);

    const grouped = groupCallCandidates(candidates);
    expect(grouped).toEqual([
      { group: 'pon', candidates: [{ kind: 'pon', tile: t('1s') }] },
      {
        group: 'kan',
        candidates: [
          { kind: 'minkan', tile: t('1s') },
          { kind: 'ankan', tile: t('1s') }
        ]
      }
    ]);

    const afterMinkan = applyCallCandidate(state, {
      kind: 'minkan',
      tile: t('1s')
    });
    expect(afterMinkan).not.toBeNull();
    expect(afterMinkan?.hand).toHaveLength(10);
    expect(maxHandLength(afterMinkan?.melds ?? [])).toBe(11);
  });

  it('D4-1-C4: 暗槓は最後の牌に限らず手牌中の4枚すべてを牌順で列挙する', () => {
    const state = makeState([
      '9s',
      '9s',
      '9s',
      '9s',
      '1p',
      '1p',
      '1p',
      '1p',
      '2p',
      '3p',
      '4p',
      '6s',
      '7s',
      '5s'
    ]);
    const ankan = enumerateCallCandidates(state).filter(
      c => c.kind === 'ankan'
    );
    expect(ankan).toEqual([
      { kind: 'ankan', tile: t('1p') },
      { kind: 'ankan', tile: t('9s') }
    ]);
  });

  it('D4-1-C5: 既存ポンと同種の最後の牌で加槓が候補になり、適用で明槓に置換され手牌は1枚減る', () => {
    const state = makeState(
      ['2p', '3p', '4p', '6p', '7p', '8p', '1s', '2s', '3s', '5z', '1p'],
      { melds: [{ type: 'pon', tile: t('1p') }] }
    );
    const candidates = enumerateCallCandidates(state);
    expect(candidates).toEqual([
      { kind: 'kakan', meldIndex: 0, tile: t('1p') }
    ]);

    const grouped = groupCallCandidates(candidates);
    expect(grouped).toEqual([
      {
        group: 'kan',
        candidates: [{ kind: 'kakan', meldIndex: 0, tile: t('1p') }]
      }
    ]);

    const next = applyCallCandidate(state, {
      kind: 'kakan',
      meldIndex: 0,
      tile: t('1p')
    });
    expect(next).not.toBeNull();
    expect(next?.melds).toEqual([
      { type: 'kan', tile: t('1p'), closed: false }
    ]);
    expect(next?.hand).toHaveLength(10);
  });

  it('D4-1-C6: (a) 0p5p5p + 5p でポン候補2件(赤なし→赤あり)、(b) 0p5p + 5p で赤あり1件', () => {
    const stateA = makeState(
      [
        '0p',
        '5p',
        '5p',
        '1p',
        '2p',
        '3p',
        '7p',
        '8p',
        '1s',
        '2s',
        '3s',
        '5z',
        '5z',
        '5p'
      ],
      { red: 1 }
    );
    const ponA = enumerateCallCandidates(stateA).filter(c => c.kind === 'pon');
    expect(ponA).toEqual([
      { kind: 'pon', tile: t('5p') },
      { kind: 'pon', tile: t('0p') }
    ]);

    const afterBlackPon = applyCallCandidate(stateA, {
      kind: 'pon',
      tile: t('5p')
    });
    expect(
      afterBlackPon?.hand.filter(
        x => x.type === 'p' && x.n === 5 && x.red === true
      )
    ).toHaveLength(1);
    expect(
      afterBlackPon?.hand.filter(
        x => x.type === 'p' && x.n === 5 && x.red === false
      )
    ).toHaveLength(0);

    const afterRedPon = applyCallCandidate(stateA, {
      kind: 'pon',
      tile: t('0p')
    });
    expect(
      afterRedPon?.hand.filter(
        x => x.type === 'p' && x.n === 5 && x.red === true
      )
    ).toHaveLength(0);
    expect(
      afterRedPon?.hand.filter(
        x => x.type === 'p' && x.n === 5 && x.red === false
      )
    ).toHaveLength(1);

    const stateB = makeState(
      [
        '0p',
        '5p',
        '1p',
        '2p',
        '3p',
        '7p',
        '8p',
        '1s',
        '2s',
        '3s',
        '5z',
        '5z',
        '6z',
        '5p'
      ],
      { red: 1 }
    );
    const ponB = enumerateCallCandidates(stateB).filter(c => c.kind === 'pon');
    expect(ponB).toEqual([{ kind: 'pon', tile: t('0p') }]);
  });

  it('D4-1-C7: C6(a) の状況で明槓・暗槓は赤を選ばせず各1件', () => {
    const state = makeState(
      [
        '0p',
        '5p',
        '5p',
        '1p',
        '2p',
        '3p',
        '7p',
        '8p',
        '1s',
        '2s',
        '3s',
        '5z',
        '5z',
        '5p'
      ],
      { red: 1 }
    );
    const candidates = enumerateCallCandidates(state);
    expect(candidates.filter(c => c.kind === 'minkan')).toEqual([
      { kind: 'minkan', tile: t('5p') }
    ]);
    expect(candidates.filter(c => c.kind === 'ankan')).toEqual([
      { kind: 'ankan', tile: t('5p') }
    ]);
  });

  it('D4-1-C8: 手牌に北があり満杯で nuki 候補が出て、適用で nuki+1・手牌-1 になる', () => {
    const state = makeState([
      '4z',
      '1p',
      '2p',
      '3p',
      '4p',
      '6p',
      '7p',
      '8p',
      '1s',
      '2s',
      '3s',
      '5z',
      '5z',
      '9s'
    ]);
    const candidates = enumerateCallCandidates(state);
    expect(candidates).toEqual([{ kind: 'nuki' }]);

    const next = applyCallCandidate(state, { kind: 'nuki' });
    expect(next).not.toBeNull();
    expect(next?.nuki).toBe(1);
    expect(next?.hand).toHaveLength(13);
  });

  it('D4-1-C9: nuki===4 または rule.north===yakuhai のとき nuki 候補が出ない', () => {
    const baseHand = [
      '4z',
      '1p',
      '2p',
      '3p',
      '4p',
      '6p',
      '7p',
      '8p',
      '1s',
      '2s',
      '3s',
      '5z',
      '5z',
      '9s'
    ];
    expect(
      enumerateCallCandidates(makeState(baseHand, { nuki: 4 })).some(
        c => c.kind === 'nuki'
      )
    ).toBe(false);
    expect(
      enumerateCallCandidates(makeState(baseHand, { north: 'yakuhai' })).some(
        c => c.kind === 'nuki'
      )
    ).toBe(false);
  });

  it('D4-1-C10: 副露上限(melds.length===4)では pon・minkan・ankan が候補に出ない', () => {
    const state = makeState(['1p', '1p'], {
      melds: [
        { type: 'pon', tile: t('2p') },
        { type: 'pon', tile: t('3p') },
        { type: 'pon', tile: t('4p') },
        { type: 'pon', tile: t('6p') }
      ]
    });
    const candidates = enumerateCallCandidates(state);
    expect(
      candidates.some(
        c => c.kind === 'pon' || c.kind === 'minkan' || c.kind === 'ankan'
      )
    ).toBe(false);
  });

  it('D4-1-C17: 順子を含む手牌でも chi 候補は出ず VISIBLE_CALL_KINDS に chi が無い', () => {
    const state = makeState([
      '1p',
      '2p',
      '3p',
      '4p',
      '5p',
      '6p',
      '7p',
      '8p',
      '9p',
      '1s',
      '2s',
      '3s',
      '5z',
      '4s'
    ]);
    const candidates = enumerateCallCandidates(state);
    expect(candidates.some(c => (c.kind as string) === 'chi')).toBe(false);
    expect(VISIBLE_CALL_KINDS.includes('chi')).toBe(false);
  });

  it('D4-1-C29: 加槓の candidateDisplayMeld + meldTiles は4枚表向きで裏牌0', () => {
    const display = candidateDisplayMeld({
      kind: 'kakan',
      meldIndex: 0,
      tile: t('1p')
    });
    expect(display).toEqual({ type: 'kan', tile: t('1p'), closed: false });
    const rendered = display ? meldTiles(display, 1) : [];
    expect(rendered).toHaveLength(4);
    expect(rendered.filter(x => x.type === 'back')).toHaveLength(0);
  });
});
