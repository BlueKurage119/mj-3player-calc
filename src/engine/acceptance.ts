import {
  type TileAvailability,
  type TileCount,
  type TileCounts,
  type TileCountsIndex,
  countsIndexToTile,
  isSanmaIndex,
  tileCountsFirstIndex
} from '../core/tile';

export interface AcceptancePolicy {
  /**
   * H4-2: 抜きドラ設定で、向聴を下げる北を数えない(エンジンは北を引くと抜くため)。
   * 聴牌の候補の北待ちは数える(H4-1: 役の有無を問わず和了形になる牌はすべて数える)
   */
  excludeNukiNorth: boolean;
}

/** H4 の確定値(2026-11-30 オーナー回答。設計書 Issue 190 §3.3 の表) */
export const ACCEPTANCE_POLICY: Readonly<AcceptancePolicy> = Object.freeze({
  excludeNukiNorth: true
});

export interface AcceptanceArgs {
  /** 打牌後の13枚(13枚入力はその手)の枚数配列 */
  counts: TileCounts;
  /** counts の向聴(0〜3) */
  shanten: number;
  /** compute.ts の u0 */
  u0: ArrayLike<number>;
  /** redBaselineOf(...).availableRed */
  availableRed: { p: number; s: number };
  nukiMode: boolean;
  policy: AcceptancePolicy;
  /** calc_shanten_sanma(Uint8Array.from(c), meldsM) を包んだもの */
  shantenOf: (counts: TileCounts) => number;
}

const FIVE_P_INDEX = tileCountsFirstIndex.p + 4; // 13
const FIVE_S_INDEX = tileCountsFirstIndex.s + 4; // 22
const NORTH_INDEX = tileCountsFirstIndex.z + 3; // 30

/**
 * 候補(打牌後の13枚)の受け入れを求める(Issue 190)。
 * 山に残る枚数が1枚以上の牌だけを添字の昇順で返し、五筒・五索は非赤 → 赤の順に分ける。
 */
export function acceptanceOf(args: AcceptanceArgs): TileAvailability[] {
  const { counts, shanten, u0, availableRed, nukiMode, policy, shantenOf } =
    args;
  const result: TileAvailability[] = [];

  for (let i = 0; i < 34; i++) {
    const idx = i as TileCountsIndex;
    if (!isSanmaIndex(idx)) continue;
    const u = u0[i] ?? 0;
    if (u === 0) continue;

    // 1枚加えた手で向聴が下がるか判定(聴牌の候補では s' < 0 で和了形)
    const next = [...counts] as TileCounts;
    next[i] = ((next[i] ?? 0) + 1) as TileCount;
    const nextShanten = shantenOf(next);
    if (!(nextShanten < shanten)) continue;

    // H4-2: 抜きドラ設定では、向聴を下げる北(shanten > 0)を数えない
    if (
      shanten > 0 &&
      nukiMode &&
      policy.excludeNukiNorth &&
      i === NORTH_INDEX
    ) {
      continue;
    }

    if (i === FIVE_P_INDEX || i === FIVE_S_INDEX) {
      const suit = i === FIVE_P_INDEX ? 'p' : 's';
      const red = Math.min(u, availableRed[suit]);
      const nonRed = u - red;
      if (nonRed > 0) {
        result.push({ tile: { type: suit, n: 5, red: false }, count: nonRed });
      }
      if (red > 0) {
        result.push({ tile: { type: suit, n: 5, red: true }, count: red });
      }
    } else {
      result.push({ tile: countsIndexToTile(idx), count: u });
    }
  }

  return result;
}
