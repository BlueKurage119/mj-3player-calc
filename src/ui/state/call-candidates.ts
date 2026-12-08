import { type Meld, instantiateMeld } from '../../core/input';
import { redCountOf } from '../../core/rule';
import { type Tile, compareTiles } from '../../core/tile';
import {
  type AppInput,
  type AppState,
  STEPPER_BOUNDS,
  isNukiEnabled
} from './app-state';
import { MAX_MELDS, canSetMeld, isHandFull } from './hand-rules';

export type CallKind = 'pon' | 'minkan' | 'kakan' | 'ankan' | 'nuki' | 'chi';

export type CallCandidate =
  | { kind: 'pon'; tile: Tile }
  | { kind: 'minkan'; tile: Tile }
  | { kind: 'kakan'; meldIndex: number; tile: Tile }
  | { kind: 'ankan'; tile: Tile }
  | { kind: 'nuki' };

/** 列挙順。chi を含めない(H2) */
export const VISIBLE_CALL_KINDS: readonly CallKind[] = [
  'pon',
  'minkan',
  'kakan',
  'ankan',
  'nuki'
];

/** UI の行為グループ(H11・H12)。minkan・kakan・ankan → 'kan' */
export type CallGroup = 'pon' | 'kan' | 'nuki';

type CallStateSlice = Pick<AppState, 'input' | 'rule'>;

const CALL_GROUP_ORDER: readonly CallGroup[] = ['pon', 'kan', 'nuki'];

const NORTH_TILE: Tile = { type: 'z', n: 4 };

const isSameKind = (a: Tile, b: Tile): boolean =>
  a.type === b.type && a.n === b.n;

const isExactTile = (a: Tile, b: Tile): boolean => compareTiles(a, b) === 0;

const isFiveNumberTile = (
  tile: Tile
): tile is { type: 'p' | 's'; n: 5; red: boolean } =>
  (tile.type === 'p' || tile.type === 's') && tile.n === 5;

const representativeTile = (tile: Tile): Tile =>
  isFiveNumberTile(tile) ? { type: tile.type, n: 5, red: false } : tile;

/** 赤の区別込みの多重集合包含(needed ⊆ hand) */
const isSubsetMultiset = (
  needed: readonly Tile[],
  hand: readonly Tile[]
): boolean => {
  const used = new Set<number>();
  for (const target of needed) {
    let foundIndex = -1;
    for (let i = 0; i < hand.length; i++) {
      if (used.has(i)) continue;
      const candidate = hand[i];
      if (candidate !== undefined && isExactTile(candidate, target)) {
        foundIndex = i;
        break;
      }
    }
    if (foundIndex === -1) return false;
    used.add(foundIndex);
  }
  return true;
};

const containsExactTile = (tiles: readonly Tile[], target: Tile): boolean =>
  tiles.some(t => isExactTile(t, target));

const enumeratePon = (state: CallStateSlice): CallCandidate[] => {
  const { hand, melds } = state.input;
  if (melds.length >= MAX_MELDS) return [];
  const last = hand[hand.length - 1];
  if (last === undefined) return [];

  const candidateTiles: Tile[] =
    isFiveNumberTile(last) && redCountOf(state.rule.red, last.type) > 0
      ? [
          { type: last.type, n: 5, red: false },
          { type: last.type, n: 5, red: true }
        ]
      : [last];

  const results: CallCandidate[] = [];
  for (const tile of candidateTiles) {
    const expanded = instantiateMeld({ type: 'pon', tile }, state.rule.red);
    if (containsExactTile(expanded, last) && isSubsetMultiset(expanded, hand)) {
      results.push({ kind: 'pon', tile });
    }
  }
  return results;
};

const enumerateMinkan = (state: CallStateSlice): CallCandidate[] => {
  const { hand, melds } = state.input;
  if (melds.length >= MAX_MELDS) return [];
  const last = hand[hand.length - 1];
  if (last === undefined) return [];

  const tile = representativeTile(last);
  const expanded = instantiateMeld(
    { type: 'kan', tile, closed: false },
    state.rule.red
  );
  if (containsExactTile(expanded, last) && isSubsetMultiset(expanded, hand)) {
    return [{ kind: 'minkan', tile }];
  }
  return [];
};

const enumerateKakan = (state: CallStateSlice): CallCandidate[] => {
  const { hand, melds } = state.input;
  const last = hand[hand.length - 1];
  if (last === undefined) return [];

  const handWithoutLast = hand.slice(0, -1);
  const stateWithoutLast: CallStateSlice = {
    rule: state.rule,
    input: { ...state.input, hand: handWithoutLast }
  };

  for (let i = 0; i < melds.length; i++) {
    const meld = melds[i];
    if (
      meld !== undefined &&
      meld.type === 'pon' &&
      meld.tile !== null &&
      isSameKind(meld.tile, last) &&
      canSetMeld(stateWithoutLast, i, {
        type: 'kan',
        tile: meld.tile,
        closed: false
      })
    ) {
      return [{ kind: 'kakan', meldIndex: i, tile: meld.tile }];
    }
  }
  return [];
};

const enumerateAnkan = (state: CallStateSlice): CallCandidate[] => {
  const { hand, melds } = state.input;
  if (melds.length >= MAX_MELDS) return [];

  const uniqueKinds: Tile[] = [];
  for (const tile of hand) {
    const rep = representativeTile(tile);
    if (!uniqueKinds.some(k => isSameKind(k, rep))) {
      uniqueKinds.push(rep);
    }
  }
  uniqueKinds.sort(compareTiles);

  const results: CallCandidate[] = [];
  for (const tile of uniqueKinds) {
    const expanded = instantiateMeld(
      { type: 'kan', tile, closed: true },
      state.rule.red
    );
    if (isSubsetMultiset(expanded, hand)) {
      results.push({ kind: 'ankan', tile });
    }
  }
  return results;
};

const enumerateNuki = (state: CallStateSlice): CallCandidate[] => {
  if (!isNukiEnabled(state.rule)) return [];
  if (state.input.nuki >= STEPPER_BOUNDS.nuki[1]) return [];
  if (!state.input.hand.some(t => isSameKind(t, NORTH_TILE))) return [];
  return [{ kind: 'nuki' }];
};

const CALL_ENUMERATORS: Record<
  CallKind,
  (state: CallStateSlice) => CallCandidate[]
> = {
  pon: enumeratePon,
  minkan: enumerateMinkan,
  kakan: enumerateKakan,
  ankan: enumerateAnkan,
  nuki: enumerateNuki,
  // H2: チーは構造上の準備のみ(常に空)
  chi: () => []
};

export const groupOfCall = (c: CallCandidate): CallGroup => {
  switch (c.kind) {
    case 'pon':
      return 'pon';
    case 'minkan':
    case 'kakan':
    case 'ankan':
      return 'kan';
    case 'nuki':
      return 'nuki';
  }
};

export const groupCallCandidates = (
  cs: CallCandidate[]
): { group: CallGroup; candidates: CallCandidate[] }[] => {
  const groups: { group: CallGroup; candidates: CallCandidate[] }[] = [];
  for (const group of CALL_GROUP_ORDER) {
    const candidates = cs.filter(c => groupOfCall(c) === group);
    if (candidates.length > 0) {
      groups.push({ group, candidates });
    }
  }
  return groups;
};

export const enumerateCallCandidates = (
  state: CallStateSlice
): CallCandidate[] => {
  if (!isHandFull(state.input) || state.input.hand.length === 0) return [];
  const results: CallCandidate[] = [];
  for (const kind of VISIBLE_CALL_KINDS) {
    results.push(...CALL_ENUMERATORS[kind](state));
  }
  return results;
};

const isSameCandidate = (a: CallCandidate, b: CallCandidate): boolean => {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'nuki') return true;
  if (a.kind === 'kakan' && b.kind === 'kakan') {
    return a.meldIndex === b.meldIndex && isExactTile(a.tile, b.tile);
  }
  if (a.kind !== 'kakan' && b.kind !== 'kakan' && b.kind !== 'nuki') {
    return isExactTile(a.tile, b.tile);
  }
  return false;
};

/** A9 に従い手牌から指定牌を外す。最後の牌を使う行為は末尾1枚を先に外し、残りは末尾側から外す */
const removeTilesFromHand = (
  hand: readonly Tile[],
  toRemove: readonly Tile[],
  removeLastFirst: boolean
): Tile[] | null => {
  const removedIndices = new Set<number>();
  const remainingTargets = [...toRemove];

  if (removeLastFirst) {
    const lastIndex = hand.length - 1;
    const last = hand[lastIndex];
    if (last === undefined) return null;
    const targetIndex = remainingTargets.findIndex(t => isExactTile(t, last));
    if (targetIndex === -1) return null;
    removedIndices.add(lastIndex);
    remainingTargets.splice(targetIndex, 1);
  }

  for (const target of remainingTargets) {
    let foundIndex = -1;
    for (let i = hand.length - 1; i >= 0; i--) {
      if (removedIndices.has(i)) continue;
      const tile = hand[i];
      if (tile !== undefined && isExactTile(tile, target)) {
        foundIndex = i;
        break;
      }
    }
    if (foundIndex === -1) return null;
    removedIndices.add(foundIndex);
  }

  return hand.filter((_, idx) => !removedIndices.has(idx));
};

/** 候補を適用した input(成立しなければ null) */
export const applyCallCandidate = (
  state: CallStateSlice,
  c: CallCandidate
): AppInput | null => {
  const candidates = enumerateCallCandidates(state);
  if (!candidates.some(item => isSameCandidate(item, c))) {
    return null;
  }

  const { hand, melds, nuki } = state.input;

  switch (c.kind) {
    case 'pon': {
      const nextMeld: Meld = { type: 'pon', tile: c.tile };
      const expanded = instantiateMeld(nextMeld, state.rule.red);
      const nextHand = removeTilesFromHand(hand, expanded, true);
      if (nextHand === null) return null;
      return {
        ...state.input,
        hand: nextHand,
        melds: [...melds, nextMeld]
      };
    }
    case 'minkan': {
      const nextMeld: Meld = { type: 'kan', tile: c.tile, closed: false };
      const expanded = instantiateMeld(nextMeld, state.rule.red);
      const nextHand = removeTilesFromHand(hand, expanded, true);
      if (nextHand === null) return null;
      return {
        ...state.input,
        hand: nextHand,
        melds: [...melds, nextMeld]
      };
    }
    case 'kakan': {
      const last = hand[hand.length - 1];
      if (last === undefined) return null;
      const nextHand = removeTilesFromHand(hand, [last], true);
      if (nextHand === null) return null;
      const nextMeld: Meld = { type: 'kan', tile: c.tile, closed: false };
      return {
        ...state.input,
        hand: nextHand,
        melds: melds.map((m, idx) => (idx === c.meldIndex ? nextMeld : m))
      };
    }
    case 'ankan': {
      const nextMeld: Meld = { type: 'kan', tile: c.tile, closed: true };
      const expanded = instantiateMeld(nextMeld, state.rule.red);
      const nextHand = removeTilesFromHand(hand, expanded, false);
      if (nextHand === null) return null;
      return {
        ...state.input,
        hand: nextHand,
        melds: [...melds, nextMeld]
      };
    }
    case 'nuki': {
      const nextHand = removeTilesFromHand(hand, [NORTH_TILE], false);
      if (nextHand === null) return null;
      return {
        ...state.input,
        hand: nextHand,
        nuki: nuki + 1
      };
    }
  }
};

/** 2段目に描く牌の並び。副露カードと同じ meldTiles(MeldArea.tsx)を使う */
export const candidateDisplayMeld = (c: CallCandidate): Meld | null => {
  switch (c.kind) {
    case 'pon':
      return { type: 'pon', tile: c.tile };
    case 'minkan':
    case 'kakan':
      return { type: 'kan', tile: c.tile, closed: false };
    case 'ankan':
      return { type: 'kan', tile: c.tile, closed: true };
    case 'nuki':
      return null;
  }
};
