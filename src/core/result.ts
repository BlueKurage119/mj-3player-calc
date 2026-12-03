import {
  type Hora,
  generateChitoitsuHora,
  generateHora,
  generateKokushiHora,
  uniqueHoras
} from './hora';
import { type HoraScore, calculateHoraScore } from './hora-score';
import { generateShisanputaHora } from './local-yaku';
import { type HandOptions, type Input, instantiateMeld } from './input';
import { RuleValidationError } from './rule-error';
import { type Rule, usesLocalYaku, validateRule } from './rule';
import type { Table } from './table';
import {
  type Tile,
  type TileAvailability,
  type TileCountsIndex,
  compareTiles,
  countsIndexToTile,
  isSanmaTile,
  tileAvailableCount,
  tilesToCounts
} from './tile';
import {
  chitoitsuShantenTiles,
  countChitoitsuShanten,
  countKokushiShanten,
  kokushiShantenTiles,
  minShanten,
  shantenTiles,
  waitingTiles
} from './tile/shanten';
import { countBy, minsBy, uniqueSorted } from './util';

export type { HoraScore };
export { calculateHoraScore };
export { RuleValidationError };

/** score 付きの和了候補 */
export type ScoredHora = Hora & { score: HoraScore };

interface HoraInfo {
  type: 'hora';
  hora: ScoredHora[];
}

interface ShantenInfo {
  type: 'shanten';
  shanten: number;
  tileAvailabilities: TileAvailability[];
}

export interface Discard {
  tile: Tile;
  next: HoraShanten | Tempai;
}

interface HoraShanten {
  type: 'hora-shanten';
  info: HoraInfo | ShantenInfo;
}

interface DiscardShanten {
  type: 'discard-shanten';
  discards: Discard[];
}

interface Tempai {
  type: 'tempai';
  tileAvailabilities: TileAvailability[];
}

interface JustHora {
  type: 'just-hora';
}

export type Result = HoraShanten | DiscardShanten | Tempai | JustHora | null;

const isValidSanmaInput = (input: Input): boolean => {
  if (input.hand.some(t => !isSanmaTile(t))) return false;
  if (input.dora.some(t => !isSanmaTile(t))) return false;
  if ((input.uradora ?? []).some(t => !isSanmaTile(t))) return false;
  for (const meld of input.melds) {
    if (meld.tile !== null && !isSanmaTile(meld.tile)) return false;
  }
  return true;
};

const scoreHoras = (horas: Hora[], table: Table, rule: Rule): ScoredHora[] =>
  uniqueHoras(horas, rule).map(h => ({
    ...h,
    score: calculateHoraScore(h, table, rule)
  }));

const generateResultInner = (
  table: Table,
  input: Input,
  handOptions: HandOptions,
  rule: Rule
): Result => {
  if (
    (handOptions.riichi === 'open-riichi' ||
      handOptions.riichi === 'open-double-riichi') &&
    !rule.openRiichi
  ) {
    throw new Error('オープン立直はルールで許可されていません');
  }
  const options: HandOptions = {
    ...handOptions,
    ippatsu: rule.ippatsu && handOptions.ippatsu
  };
  if (!isValidSanmaInput(input)) return null;
  if (!Number.isInteger(input.nuki) || input.nuki < 0 || input.nuki > 4) {
    return null;
  }
  if (rule.north === 'yakuhai' && input.nuki > 0) {
    return null;
  }
  const meldTiles = input.melds.flatMap(meld =>
    instantiateMeld(meld, rule.red)
  );
  const isNorth = (t: Tile) => t.type === 'z' && t.n === 4;
  const northCount =
    input.hand.filter(isNorth).length +
    meldTiles.filter(isNorth).length +
    input.nuki +
    input.dora.filter(isNorth).length +
    (input.uradora ?? []).filter(isNorth).length;
  if (northCount >= 5) {
    return null;
  }
  if (input.hand.length % 3 === 0) return null;

  const handCounts = tilesToCounts(input.hand);
  const handAndMelds = [...input.hand, ...meldTiles];
  const northTile: Tile = { type: 'z', n: 4 };
  const allInputTiles = [
    ...handAndMelds,
    ...input.dora,
    ...(input.uradora ?? []),
    ...Array(input.nuki).fill(northTile)
  ];
  const handAndMeldsCounts = tilesToCounts(handAndMelds);
  const tileCountsIndexToTileAvailabilities = (index: TileCountsIndex) => {
    const tile = countsIndexToTile(index);
    if (tile.type !== 'z' && tile.n === 5) {
      return [false, true].flatMap(red => {
        const t = {
          ...tile,
          red
        };
        const c = tileAvailableCount(rule.red, allInputTiles, t);
        return c === null ? [] : [{ tile: t, count: c } as TileAvailability];
      });
    }
    return [
      {
        tile,
        count: tileAvailableCount(rule.red, allInputTiles, tile)
      } as TileAvailability
    ];
  };

  if (input.hand.length % 3 === 1) {
    const { shanten, results } = minShanten(
      tilesToCounts(input.hand),
      ((14 - input.hand.length - 1) / 3) as 0 | 1 | 2 | 3 | 4
    );
    if (input.hand.length === 13) {
      const chitoitsuShanten = countChitoitsuShanten(handCounts);
      const kokushiShanten = countKokushiShanten(handCounts);
      const shisanputaHoras =
        usesLocalYaku(rule, 'shisanputa') &&
        options.tenho &&
        input.melds.length === 0
          ? generateShisanputaHora(table, input.hand, options, rule)
          : [];
      if (
        shanten === 0 ||
        chitoitsuShanten === 0 ||
        kokushiShanten === 0 ||
        shisanputaHoras.length > 0
      ) {
        const horas = [
          ...(shanten === 0
            ? generateHora(table, options, results, input, rule)
            : []),
          ...(chitoitsuShanten === 0
            ? generateChitoitsuHora(
                table,
                input.hand,
                options,
                input.dora,
                rule,
                input.nuki,
                input.uradora ?? []
              )
            : []),
          ...(kokushiShanten === 0
            ? generateKokushiHora(table, handCounts, options, rule)
            : []),
          ...shisanputaHoras
        ];
        return {
          type: 'hora-shanten',
          info: {
            type: 'hora',
            hora: scoreHoras(horas, table, rule)
          }
        };
      }
      const min = Math.min(shanten, chitoitsuShanten, kokushiShanten);
      return {
        type: 'hora-shanten',
        info: {
          type: 'shanten',
          shanten: min,
          tileAvailabilities: uniqueSorted(
            [
              ...(shanten === min
                ? shantenTiles(results, handAndMeldsCounts, 0).flatMap(
                    tileCountsIndexToTileAvailabilities
                  )
                : []),
              ...(chitoitsuShanten === min
                ? chitoitsuShantenTiles(handCounts).flatMap(
                    tileCountsIndexToTileAvailabilities
                  )
                : []),
              ...(kokushiShanten === min
                ? kokushiShantenTiles(handCounts).flatMap(
                    tileCountsIndexToTileAvailabilities
                  )
                : [])
            ].sort((a, b) => compareTiles(a.tile, b.tile)),
            (a, b) => compareTiles(a.tile, b.tile) === 0
          )
        }
      };
    }
    if (
      input.hand.length + countBy(input.melds, m => m.tile !== null) * 3 ===
      13
    ) {
      if (shanten === 0) {
        return {
          type: 'hora-shanten',
          info: {
            type: 'hora',
            hora: scoreHoras(
              generateHora(table, options, results, input, rule),
              table,
              rule
            )
          }
        };
      }
      return {
        type: 'hora-shanten',
        info: {
          type: 'shanten',
          shanten,
          tileAvailabilities: shantenTiles(
            results,
            handAndMeldsCounts,
            input.melds.length as 0 | 1 | 2 | 3 | 4
          ).flatMap(tileCountsIndexToTileAvailabilities)
        }
      };
    }
    if (shanten === 0) {
      return {
        type: 'tempai',
        tileAvailabilities: waitingTiles(results, handAndMeldsCounts).flatMap(
          tileCountsIndexToTileAvailabilities
        )
      };
    }
    return {
      type: 'hora-shanten',
      info: {
        type: 'shanten',
        shanten,
        tileAvailabilities: shantenTiles(
          results,
          handAndMeldsCounts,
          ((14 - input.hand.length - 1) / 3) as 0 | 1 | 2 | 3 | 4
        ).flatMap(tileCountsIndexToTileAvailabilities)
      }
    };
  }
  if (input.hand.length % 3 === 2) {
    const [handWithoutLast, last] = (() => {
      const a = [...input.hand];
      const b = a.pop();
      if (typeof b === 'undefined') throw new Error();
      return [a, b];
    })();
    const result = generateResultInner(
      table,
      { ...input, hand: handWithoutLast },
      options,
      rule
    );
    if (
      result === null ||
      (result.type !== 'hora-shanten' && result.type !== 'tempai')
    )
      throw new Error();

    if (result.type === 'hora-shanten' && result.info.type === 'hora') {
      const h = result.info.hora.filter(
        h => compareTiles(h.horaTile, last) === 0
      );
      if (h.length > 0) {
        return {
          type: 'hora-shanten',
          info: {
            type: 'hora',
            hora: h
          }
        };
      }
    }
    if (
      result.type === 'tempai' &&
      result.tileAvailabilities.some(a => compareTiles(a.tile, last) === 0)
    ) {
      return { type: 'just-hora' };
    }

    const discardCandidates = uniqueSorted(
      handWithoutLast,
      (a, b) => compareTiles(a, b) === 0
    ).filter(t => compareTiles(t, last) !== 0);

    const discards = [
      ...discardCandidates.map(t => {
        const hand = [...input.hand];
        hand.splice(
          hand.findIndex(h => compareTiles(h, t) === 0),
          1
        );
        const r = generateResultInner(table, { ...input, hand }, options, rule);
        if (r === null || (r.type !== 'hora-shanten' && r.type !== 'tempai'))
          throw new Error();

        return { tile: t, next: r };
      }),
      { tile: last, next: result }
    ];
    const [, best] = minsBy(discards, d =>
      d.next.type === 'tempai' || d.next.info.type === 'hora'
        ? 0
        : d.next.info.shanten
    );
    return { type: 'discard-shanten', discards: best };
  }

  throw new Error();
};

export const generateResult = (
  table: Table,
  input: Input,
  handOptions: HandOptions,
  rule: Rule
): Result => {
  const issues = validateRule(rule);
  if (issues.length > 0) throw new RuleValidationError(issues);
  if (
    !Number.isInteger(table.continue) ||
    table.continue < 0 ||
    !Number.isInteger(table.deposit) ||
    table.deposit < 0
  ) {
    throw new Error('本場数および供託本数は0以上の整数である必要があります');
  }
  return generateResultInner(table, input, handOptions, rule);
};
