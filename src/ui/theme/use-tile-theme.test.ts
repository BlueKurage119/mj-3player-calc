import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { APP_SETTINGS_STORAGE_KEY } from './theme-config';

vi.mock('./use-theme', () => ({
  useTheme: () => ({
    preference: 'auto',
    resolved: 'light',
    setPreference: () => {}
  })
}));

import { createTileThemeStore, useTileTheme } from './use-tile-theme';

function createMockStorage(initialData?: Record<string, string>) {
  const map = new Map<string, string>(Object.entries(initialData ?? {}));
  return {
    map,
    storage: {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, val: string) => {
        map.set(key, val);
      }
    }
  };
}

describe('Issue #112: createTileThemeStore', () => {
  it('I112: 初期値はストレージから読み込まれ、未保存なら light になる', () => {
    const empty = createMockStorage();
    const store1 = createTileThemeStore(empty.storage);
    expect(store1.getPreference()).toBe('light');

    const withDark = createMockStorage({
      [APP_SETTINGS_STORAGE_KEY]: JSON.stringify({
        version: 1,
        settings: { theme: 'dark', tileTheme: 'auto' }
      })
    });
    const store2 = createTileThemeStore(withDark.storage);
    expect(store2.getPreference()).toBe('auto');
  });

  it('I112: setPreference で既存の theme を保ったまま保存しリスナーへ通知する', () => {
    const { map, storage } = createMockStorage({
      [APP_SETTINGS_STORAGE_KEY]: JSON.stringify({
        version: 1,
        settings: { theme: 'dark', tileTheme: 'light' }
      })
    });
    const store = createTileThemeStore(storage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setPreference('dark');

    expect(store.getPreference()).toBe('dark');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(JSON.parse(map.get(APP_SETTINGS_STORAGE_KEY) as string)).toEqual({
      version: 1,
      settings: { theme: 'dark', tileTheme: 'dark', smartMeldInput: true }
    });

    unsubscribe();
    store.setPreference('auto');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('I112: SSR (renderToStaticMarkup) でも getServerSnapshot により例外なく描画できる', () => {
    function Probe() {
      const { preference, resolved } = useTileTheme();
      return createElement('span', null, `${preference}:${resolved}`);
    }
    expect(renderToStaticMarkup(createElement(Probe))).toBe(
      '<span>light:light</span>'
    );
  });
});
