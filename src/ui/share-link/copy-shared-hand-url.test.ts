import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Table } from '../../core/table';
import type { ShareInput } from '../result/hora/HoraDetail';
import { copySharedHandUrl } from './build-shared-hand-url';

const share: ShareInput = {
  hand: [{ type: 'p', n: 1 }],
  melds: [],
  dora: [{ type: 'p', n: 9 }],
  uradora: [],
  nuki: 0,
  riichi: 'none',
  red: 1,
  nukiEnabled: true
};
const table: Table = { round: 'west', seat: 'south', continue: 3, deposit: 2 };

describe('Issue #215: copySharedHandUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('AC-16: 同期に writeText を呼び、本場・供託を含まない URL を渡す。成功で true', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const promise = copySharedHandUrl(share, table);
    // await を待たずに呼ばれていること
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(
      'https://bluekurage119.github.io/mj-3player-calc/#v=1&h=1p&d=9p&w=ws'
    );
    await expect(promise).resolves.toBe(true);
  });

  it('AC-16: writeText が失敗したら false', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: () => Promise.reject(new Error('denied')) }
    });
    await expect(copySharedHandUrl(share, table)).resolves.toBe(false);
  });
});
