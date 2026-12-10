import type { Meld } from '../../core/input';
import type { Table, Wind } from '../../core/table';
import { type Tile, tilesToMpsz } from '../../core/tile';
import type { ShareInput } from '../result/hora/HoraDetail';
import { SHARE_URL, resolveShareUrl } from '../share/share-config';
import { SHARED_HAND_VERSION, type SharedHand } from './parse-shared-hand';

const WIND_CHAR: Record<Wind, string> = {
  east: 'e',
  south: 's',
  west: 'w'
};

/** 槓は牌の赤を持たない(赤の枚数はルールで決まる)ので、赤を外して書く */
const meldToken = (meld: Meld): string => {
  const kind = meld.type === 'pon' ? 'p' : meld.closed ? 'a' : 'k';
  if (meld.tile === null) return kind;
  const tile: Tile =
    meld.type === 'kan' && meld.tile.type !== 'z' && meld.tile.n === 5
      ? { type: meld.tile.type, n: 5, red: false }
      : meld.tile;
  return `${kind}${tilesToMpsz([tile])}`;
};

/** 牌姿 URL を作る。baseUrl を resolveShareUrl で検証し、無効なら null。baseUrl の既存ハッシュは捨てる */
export function buildSharedHandUrl(
  value: SharedHand,
  baseUrl: string | null = SHARE_URL
): string | null {
  const valid = resolveShareUrl(baseUrl);
  if (valid === null) return null;

  const parts = [`v=${SHARED_HAND_VERSION}`];
  if (value.hand.length > 0) parts.push(`h=${tilesToMpsz(value.hand)}`);
  if (value.melds.length > 0) {
    parts.push(`m=${value.melds.map(meldToken).join('.')}`);
  }
  if (value.dora.length > 0) parts.push(`d=${tilesToMpsz(value.dora)}`);
  if (value.uradora.length > 0) parts.push(`u=${tilesToMpsz(value.uradora)}`);
  if (value.nuki > 0) parts.push(`n=${value.nuki}`);
  const winds = `${WIND_CHAR[value.round]}${WIND_CHAR[value.seat]}`;
  if (winds !== 'ee') parts.push(`w=${winds}`);

  const hashIndex = valid.indexOf('#');
  const base = hashIndex < 0 ? valid : valid.slice(0, hashIndex);
  return `${base}#${parts.join('&')}`;
}

/** ShareControls の props から SharedHand を組み立てる */
export function sharedHandFromContext(
  share: ShareInput,
  table: Table
): SharedHand {
  return {
    hand: share.hand,
    melds: share.melds,
    dora: share.dora,
    uradora: share.uradora,
    nuki: share.nuki,
    round: table.round,
    seat: table.seat
  };
}

/** 牌姿 URL をクリップボードへ書く。成功なら true。呼び出しはクリック処理の同期区間内で行うこと */
export async function copySharedHandUrl(
  share: ShareInput,
  table: Table
): Promise<boolean> {
  const url = buildSharedHandUrl(sharedHandFromContext(share, table));
  if (url === null) return false;
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}
