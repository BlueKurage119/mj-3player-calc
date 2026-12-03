import { DARK_TILE_URLS } from './tile-image';

let prefetched = false;

function scheduleIdle(task: () => void): void {
  if (typeof globalThis.requestIdleCallback === 'function') {
    globalThis.requestIdleCallback(task);
  } else {
    setTimeout(task, 0);
  }
}

/**
 * Service Worker 制御下かつオンラインのとき、ダーク牌 SVG をアイドル時に先読みする。
 * 条件を満たしてスケジュールした後は、同一セッション内で 1 回のみ実行する。
 */
export function prefetchDarkTiles(
  urls: readonly string[] = DARK_TILE_URLS
): void {
  if (prefetched) {
    return;
  }
  if (typeof navigator === 'undefined') {
    return;
  }
  if (!navigator.serviceWorker?.controller || !navigator.onLine) {
    return;
  }
  prefetched = true;
  scheduleIdle(() => {
    for (const url of urls) {
      void fetch(url).catch(() => {});
    }
  });
}
