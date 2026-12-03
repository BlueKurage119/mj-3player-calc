// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('Issue #112: prefetchDarkTiles', () => {
  const originalNavigator = globalThis.navigator;
  const originalFetch = globalThis.fetch;
  const originalRic = globalThis.requestIdleCallback;

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', {
      value: originalNavigator,
      configurable: true
    });
    globalThis.fetch = originalFetch;
    globalThis.requestIdleCallback = originalRic;
  });

  function setupEnv(options: { hasController: boolean; onLine: boolean }) {
    const fetchMock = vi.fn().mockResolvedValue(new Response());
    globalThis.fetch = fetchMock;
    globalThis.requestIdleCallback = ((cb: IdleRequestCallback) => {
      cb({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    }) as typeof requestIdleCallback;

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        onLine: options.onLine,
        serviceWorker: {
          controller: options.hasController ? ({} as ServiceWorker) : null
        }
      },
      configurable: true
    });

    return { fetchMock };
  }

  it('I112: SW 未制御やオフライン時は実行せず、後から条件が揃えば先読みし 2 回目以降は繰り返さない', async () => {
    const urls = ['/assets/dark-a.svg', '/assets/dark-b.svg'];
    const { fetchMock } = setupEnv({ hasController: false, onLine: true });
    const { prefetchDarkTiles } = await import('./prefetch-dark-tiles');

    // 未制御時は実行されない(フラグも立たない)
    prefetchDarkTiles(urls);
    expect(fetchMock).toHaveBeenCalledTimes(0);

    // オフライン時も実行されない
    setupEnv({ hasController: true, onLine: false });
    globalThis.fetch = fetchMock;
    prefetchDarkTiles(urls);
    expect(fetchMock).toHaveBeenCalledTimes(0);

    // 条件が揃うと全 URL を fetch する
    setupEnv({ hasController: true, onLine: true });
    globalThis.fetch = fetchMock;
    prefetchDarkTiles(urls);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/assets/dark-a.svg');
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/assets/dark-b.svg');

    // 同一セッション内で 2 回目は実行しない
    prefetchDarkTiles(urls);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
