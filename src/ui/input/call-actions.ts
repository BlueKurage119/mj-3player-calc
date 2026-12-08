import { type Dispatch, createElement, useSyncExternalStore } from 'react';
import type { Tile as CoreTile } from '../../core/tile';
import type { ActionChip } from '../expressive';
import { meldTiles } from '../screen/MeldArea';
import {
  type AppAction,
  type AppState,
  type CallCandidate,
  type CallGroup,
  candidateDisplayMeld,
  enumerateCallCandidates,
  groupCallCandidates,
  groupOfCall
} from '../state';
import {
  DEFAULT_APP_SETTINGS,
  loadAppSettings,
  subscribeAppSettings
} from '../theme/theme-config';
import { Tile } from '../tile';

const GROUP_LABELS: Readonly<Record<CallGroup, string>> = {
  pon: 'ポン',
  kan: 'カン',
  nuki: '北抜き'
};

const KANJI_NUMBERS = [
  '',
  '一',
  '二',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九'
] as const;

const SUIT_LABELS: Readonly<Record<'m' | 'p' | 's', string>> = {
  m: '萬',
  p: '筒',
  s: '索'
};

const HONOR_LABELS: Readonly<Record<number, string>> = {
  1: '東',
  2: '南',
  3: '西',
  4: '北',
  5: '白',
  6: '發',
  7: '中'
};

const tileNameKanji = (tile: CoreTile): string => {
  if (tile.type === 'z') {
    return HONOR_LABELS[tile.n] ?? '';
  }
  const num = KANJI_NUMBERS[tile.n] ?? '';
  return `${num}${SUIT_LABELS[tile.type]}`;
};

const candidateAriaLabel = (
  c: CallCandidate,
  red: AppState['rule']['red']
): string => {
  switch (c.kind) {
    case 'pon': {
      const base = `ポン ${tileNameKanji(c.tile)}`;
      if (c.tile.type !== 'z' && c.tile.n === 5 && red > 0) {
        return `${base} ${c.tile.red ? '赤あり' : '赤なし'}`;
      }
      return base;
    }
    case 'minkan':
      return `明槓 ${tileNameKanji(c.tile)}`;
    case 'kakan':
      return `加槓 ${tileNameKanji(c.tile)}`;
    case 'ankan':
      return `暗槓 ${tileNameKanji(c.tile)}`;
    case 'nuki':
      return '北抜き';
  }
};

const candidateId = (c: CallCandidate, index: number): string => {
  switch (c.kind) {
    case 'nuki':
      return `call-nuki-${index}`;
    case 'kakan':
      return `call-kakan-${c.meldIndex}-${index}`;
    default: {
      const redSuffix =
        c.tile.type !== 'z' && c.tile.n === 5 && c.tile.red ? 'r' : '';
      return `call-${c.kind}-${c.tile.type}${c.tile.n}${redSuffix}-${index}`;
    }
  }
};

export function useSmartCallFlag(): boolean {
  return useSyncExternalStore(
    subscribeAppSettings,
    () => loadAppSettings().smartMeldInput,
    () => DEFAULT_APP_SETTINGS.smartMeldInput
  );
}

/** 副露スマート入力のチップ定義を組み立てる(将来 #212 等は別提供元と連結する) */
export const buildCallChips = (
  state: AppState,
  dispatch: Dispatch<AppAction>
): ActionChip[] => {
  // シートが閉じている(inputFocus===null)ときも手牌扱い(callPrompt は手牌入力でしか立たない)
  if (
    state.callPrompt === null ||
    (state.inputFocus !== null && state.inputFocus.type !== 'hand')
  ) {
    return [];
  }

  const candidates = enumerateCallCandidates(state);
  if (candidates.length === 0) {
    return [];
  }

  if (state.callPrompt.stage === null) {
    return groupCallCandidates(candidates).map(
      ({ group, candidates: groupCandidates }) => {
        const label = GROUP_LABELS[group];
        return {
          id: `call-group-${group}`,
          label,
          'aria-label': label,
          onClick: () => {
            if (groupCandidates.length === 1) {
              const only = groupCandidates[0];
              if (only !== undefined) {
                dispatch({ type: 'apply-call', candidate: only });
              }
            } else {
              dispatch({ type: 'open-call-stage', group });
            }
          }
        };
      }
    );
  }

  const stage = state.callPrompt.stage;
  const groupCandidates = candidates.filter(c => groupOfCall(c) === stage);
  if (groupCandidates.length === 0) {
    return [];
  }

  const backChip: ActionChip = {
    id: 'call-back',
    label: '戻る',
    'aria-label': '戻る',
    onClick: () => dispatch({ type: 'close-call-stage' })
  };

  const candidateChips: ActionChip[] = groupCandidates.map((candidate, idx) => {
    const displayMeld = candidateDisplayMeld(candidate);
    const tiles = displayMeld ? meldTiles(displayMeld, state.rule.red) : [];
    const content =
      tiles.length > 0
        ? createElement(
            'span',
            { className: 'call-chips__tiles' },
            tiles.map((t, tileIdx) =>
              createElement(Tile, { key: tileIdx, tile: t })
            )
          )
        : undefined;

    return {
      id: candidateId(candidate, idx),
      label: '',
      'aria-label': candidateAriaLabel(candidate, state.rule.red),
      content,
      onClick: () => dispatch({ type: 'apply-call', candidate })
    };
  });

  return [backChip, ...candidateChips];
};
