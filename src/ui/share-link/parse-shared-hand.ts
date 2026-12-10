import type { Meld } from '../../core/input';
import type { Rule } from '../../core/rule';
import type { Wind } from '../../core/table';
import { type Tile, isAvailableTiles, isSanmaTile } from '../../core/tile';
import { MAX_INDICATORS, MAX_MELDS, usedTiles } from '../state/hand-rules';

/** 牌姿 URL の版番号(ハッシュの `v=`) */
export const SHARED_HAND_VERSION = '1';

/** URL で共有する牌姿。本場・供託・状況役・ルールは含めない */
export interface SharedHand {
  hand: Tile[];
  melds: Meld[];
  dora: Tile[];
  uradora: Tile[];
  nuki: number;
  round: Wind;
  seat: Wind;
}

export type ParseSharedHandResult =
  | { kind: 'none' }
  | { kind: 'ok'; value: SharedHand }
  | { kind: 'invalid' }
  | { kind: 'rule-mismatch' };

const TILE_LIST = /^(?:[0-9]+[mpsz])+$/;
const MELD_TOKEN = /^([pka])([0-9][mpsz])?$/;
const NUKI = /^[0-4]$/;
const WINDS = /^[esw][esw]$/;
const KNOWN_KEYS = ['v', 'h', 'm', 'd', 'u', 'n', 'w'] as const;

const WIND_OF: Record<string, Wind> = {
  e: 'east',
  s: 'south',
  w: 'west'
};

/** 牌 1 枚(数字 + 色)を作る。表せない組み合わせは null */
function makeTile(digit: string, suit: string): Tile | null {
  const n = Number(digit);
  if (suit === 'z') {
    return n >= 1 && n <= 7 ? ({ type: 'z', n } as Tile) : null;
  }
  const type = suit as 'm' | 'p' | 's';
  if (n === 0) {
    return type === 'm' ? null : { type, n: 5, red: true };
  }
  if (n === 5) return { type, n: 5, red: false };
  return { type, n } as Tile;
}

/** `([0-9]+[mpsz])+` の牌列を入力順の牌に直す。不正なら null */
export function decodeTiles(s: string): Tile[] | null {
  if (!TILE_LIST.test(s)) return null;
  const tiles: Tile[] = [];
  let digits = '';
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') {
      digits += ch;
      continue;
    }
    for (const d of digits) {
      const tile = makeTile(d, ch);
      if (tile === null) return null;
      tiles.push(tile);
    }
    digits = '';
  }
  return tiles;
}

function decodeMelds(s: string): Meld[] | null {
  const melds: Meld[] = [];
  for (const token of s.split('.')) {
    const matched = MELD_TOKEN.exec(token);
    if (matched === null) return null;
    const kind = matched[1] as 'p' | 'k' | 'a';
    let tile: Tile | null = null;
    const tileText = matched[2];
    if (tileText !== undefined) {
      const decoded = decodeTiles(tileText);
      if (decoded === null || decoded.length !== 1) return null;
      tile = decoded[0] ?? null;
      // 槓は牌の赤を持たない
      if (kind !== 'p' && tile !== null && tile.type !== 'z' && tile.n === 5) {
        if (tile.red) return null;
      }
    }
    melds.push(
      kind === 'p'
        ? { type: 'pon', tile }
        : { type: 'kan', tile, closed: kind === 'a' }
    );
  }
  return melds;
}

/** `none` か否かに関わらず、文法違反なら null を返す */
function readGrammar(params: URLSearchParams): SharedHand | null {
  if (params.get('v') !== SHARED_HAND_VERSION) return null;
  for (const key of KNOWN_KEYS) {
    if (params.getAll(key).length > 1) return null;
  }

  const tileKey = (key: 'h' | 'd' | 'u'): Tile[] | null => {
    const raw = params.get(key);
    return raw === null ? [] : decodeTiles(raw);
  };
  const hand = tileKey('h');
  const dora = tileKey('d');
  const uradora = tileKey('u');
  if (hand === null || dora === null || uradora === null) return null;

  const rawMelds = params.get('m');
  const melds = rawMelds === null ? [] : decodeMelds(rawMelds);
  if (melds === null) return null;

  const rawNuki = params.get('n');
  if (rawNuki !== null && !NUKI.test(rawNuki)) return null;
  const nuki = rawNuki === null ? 0 : Number(rawNuki);

  const rawWinds = params.get('w');
  if (rawWinds !== null && !WINDS.test(rawWinds)) return null;
  const round = WIND_OF[rawWinds?.[0] ?? 'e'];
  const seat = WIND_OF[rawWinds?.[1] ?? 'e'];
  if (round === undefined || seat === undefined) return null;

  return { hand, melds, dora, uradora, nuki, round, seat };
}

const isRedFive = (t: Tile): boolean =>
  t.type !== 'z' && t.n === 5 && t.red === true;

/** ルールに依存しない枚数・牌の検査(§4.5)。通れば true */
function isStructurallyValid(value: SharedHand): boolean {
  const { hand, melds, dora, uradora, nuki } = value;
  if (melds.length > MAX_MELDS) return false;
  if (dora.length > MAX_INDICATORS || uradora.length > MAX_INDICATORS) {
    return false;
  }
  if (hand.length > 14 - 3 * melds.length) return false;

  const meldTiles = melds.flatMap(m => (m.tile === null ? [] : [m.tile]));
  if (![...hand, ...dora, ...uradora, ...meldTiles].every(isSanmaTile)) {
    return false;
  }

  // 同じ色の赤 5 は 2 枚まで。赤指定のポンは 1 枚と数える
  const reds = { p: 0, s: 0 };
  for (const t of [...hand, ...dora, ...uradora]) {
    if (isRedFive(t) && (t.type === 'p' || t.type === 's')) reds[t.type] += 1;
  }
  for (const m of melds) {
    if (
      m.type === 'pon' &&
      m.tile !== null &&
      isRedFive(m.tile) &&
      (m.tile.type === 'p' || m.tile.type === 's')
    ) {
      reds[m.tile.type] += 1;
    }
  }
  if (reds.p > 2 || reds.s > 2) return false;

  // 同じ牌は 4 枚まで(赤 5 と通常 5 は同じ牌)
  const counts = new Map<string, number>();
  const add = (t: Tile, times: number): void => {
    const key = `${t.type}${t.n}`;
    counts.set(key, (counts.get(key) ?? 0) + times);
  };
  for (const t of [...hand, ...dora, ...uradora]) add(t, 1);
  for (const m of melds) {
    if (m.tile !== null) add(m.tile, m.type === 'pon' ? 3 : 4);
  }
  if (nuki > 0) add({ type: 'z', n: 4 }, nuki);
  for (const c of counts.values()) {
    if (c > 4) return false;
  }
  return true;
}

/** 受け手のルールで入力できない牌姿か(§4.2) */
export function isRuleMismatch(value: SharedHand, rule: Rule): boolean {
  if (rule.north === 'yakuhai' && value.nuki > 0) return true;
  const { hand, melds, dora, uradora, nuki } = value;
  if (rule.red === 0) {
    const meldTiles = melds.flatMap(m =>
      m.type === 'pon' && m.tile !== null ? [m.tile] : []
    );
    if ([...hand, ...dora, ...uradora, ...meldTiles].some(isRedFive)) {
      return true;
    }
  }
  return !isAvailableTiles(
    rule.red,
    [],
    usedTiles({ hand, melds, dora, uradora, nuki }, rule.red)
  );
}

/** URL のハッシュ(先頭の `#` を含む)を牌姿に直す */
export function parseSharedHand(
  hash: string,
  rule: Rule
): ParseSharedHandResult {
  const body = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(body);
  if (!params.has('v')) return { kind: 'none' };

  const value = readGrammar(params);
  if (value === null || !isStructurallyValid(value)) {
    return { kind: 'invalid' };
  }
  if (isRuleMismatch(value, rule)) return { kind: 'rule-mismatch' };
  return { kind: 'ok', value };
}
