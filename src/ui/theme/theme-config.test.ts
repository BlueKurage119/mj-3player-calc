import { describe, expect, it } from 'vitest';
import {
  APP_SETTINGS_STORAGE_KEY,
  APP_SETTINGS_STORAGE_VERSION,
  type AppSettings,
  DEFAULT_APP_SETTINGS,
  THEME_PREFERENCES,
  TILE_THEME_PREFERENCES,
  isThemePreference,
  isTileThemePreference,
  loadAppSettings,
  resolveTileTheme,
  restoreAppSettings,
  saveAppSettings,
  serializeAppSettings,
  updateAppSettings
} from './theme-config';

describe('テーマ設定の保存 (C1-S01〜S11)', () => {
  it('C1-S01: restoreAppSettings(null) は既定値(auto, light, smartMeldInput:true)を返す', () => {
    const actual = restoreAppSettings(null);
    expect(actual).toEqual({
      theme: 'auto',
      tileTheme: 'light',
      smartMeldInput: true
    });
    expect(actual).not.toBe(DEFAULT_APP_SETTINGS);
  });

  it('C1-S02: 壊れた JSON の場合は既定値を返す', () => {
    const actual = restoreAppSettings('{broken-json');
    expect(actual).toEqual({
      theme: 'auto',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('C1-S03: 配列 "[]" の場合は既定値を返す', () => {
    const actual = restoreAppSettings('[]');
    expect(actual).toEqual({
      theme: 'auto',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('C1-S04: バージョンが不一致 (version: 2) の場合は既定値を返す', () => {
    const raw = JSON.stringify({ version: 2, settings: { theme: 'dark' } });
    const actual = restoreAppSettings(raw);
    expect(actual).toEqual({
      theme: 'auto',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('C1-S05: バージョンが文字列 ("1") の場合は既定値を返す', () => {
    const raw = JSON.stringify({ version: '1', settings: { theme: 'dark' } });
    const actual = restoreAppSettings(raw);
    expect(actual).toEqual({
      theme: 'auto',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('C1-S06: 不明なテーマ値 (theme: "sepia") の場合は既定値を返す', () => {
    const raw = JSON.stringify({ version: 1, settings: { theme: 'sepia' } });
    const actual = restoreAppSettings(raw);
    expect(actual).toEqual({
      theme: 'auto',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('C1-S07: 正当なデータ (version: 1, theme: "dark") の場合は dark と既定値を返す', () => {
    const raw = JSON.stringify({ version: 1, settings: { theme: 'dark' } });
    const actual = restoreAppSettings(raw);
    expect(actual).toEqual({
      theme: 'dark',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('C1-S08: serialize と restore の往復が全組み合わせで完全一致する', () => {
    for (const theme of THEME_PREFERENCES) {
      expect(isThemePreference(theme)).toBe(true);
      for (const tileTheme of TILE_THEME_PREFERENCES) {
        expect(isTileThemePreference(tileTheme)).toBe(true);
        for (const smartMeldInput of [true, false]) {
          const original: AppSettings = { theme, tileTheme, smartMeldInput };
          const serialized = serializeAppSettings(original);
          const restored = restoreAppSettings(serialized);
          expect(restored).toEqual(original);
        }
      }
    }
    expect(isThemePreference('invalid')).toBe(false);
    expect(isTileThemePreference('invalid')).toBe(false);
  });

  it('C1-S09: storage.getItem が例外を投げる場合、loadAppSettings は既定値を返す', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('Access denied (e.g. private browsing)');
      },
      setItem: () => {}
    };
    const actual = loadAppSettings(throwingStorage);
    expect(actual).toEqual({
      theme: 'auto',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('C1-S10: storage.setItem が例外を投げる場合、saveAppSettings は false を返す', () => {
    const throwingStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      }
    };
    const actual = saveAppSettings(
      { theme: 'dark', tileTheme: 'light', smartMeldInput: true },
      throwingStorage
    );
    expect(actual).toBe(false);
  });

  it('C1-S11: 保存キーが mj3calc.settings であり mj3calc.rule に触れない', () => {
    const memory = new Map<string, string>();
    const mockStorage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      }
    };

    // ルール側のキーにあらかじめ値を設定
    memory.set('mj3calc.rule', '{"version":1,"rule":{}}');

    const saveResult = saveAppSettings(
      { theme: 'light', tileTheme: 'dark', smartMeldInput: false },
      mockStorage
    );
    expect(saveResult).toBe(true);

    // mj3calc.settings に正しく保存されている
    expect(memory.has(APP_SETTINGS_STORAGE_KEY)).toBe(true);
    expect(APP_SETTINGS_STORAGE_KEY).toBe('mj3calc.settings');
    expect(APP_SETTINGS_STORAGE_VERSION).toBe(1);

    // mj3calc.rule が変更されていない
    expect(memory.get('mj3calc.rule')).toBe('{"version":1,"rule":{}}');

    // 読み込み時も mj3calc.settings から取得される
    const loaded = loadAppSettings(mockStorage);
    expect(loaded).toEqual({
      theme: 'light',
      tileTheme: 'dark',
      smartMeldInput: false
    });
  });
});

describe('Issue #112: 牌テーマ設定・マージ保存・解決', () => {
  it('I112: tileTheme の無い v1 データでは tileTheme が既定値(light)になり theme は保存値のまま', () => {
    const raw = JSON.stringify({ version: 1, settings: { theme: 'light' } });
    expect(restoreAppSettings(raw)).toEqual({
      theme: 'light',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('I112: tileTheme が不正値のとき既定値(light)にフォールバックし theme は保存値のまま', () => {
    const raw = JSON.stringify({
      version: 1,
      settings: { theme: 'dark', tileTheme: 'auto-inverted' }
    });
    expect(restoreAppSettings(raw)).toEqual({
      theme: 'dark',
      tileTheme: 'light',
      smartMeldInput: true
    });
  });

  it('I112: updateAppSettings で片方だけ更新しても他方が残る(undefined で上書きしない)', () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, val: string) => {
        memory.set(key, val);
      }
    };

    expect(updateAppSettings({ tileTheme: 'dark' }, storage)).toBe(true);
    expect(loadAppSettings(storage)).toEqual({
      theme: 'auto',
      tileTheme: 'dark',
      smartMeldInput: true
    });

    expect(
      updateAppSettings(
        {
          theme: 'dark',
          tileTheme: undefined
        } as unknown as Partial<AppSettings>,
        storage
      )
    ).toBe(true);
    expect(loadAppSettings(storage)).toEqual({
      theme: 'dark',
      tileTheme: 'dark',
      smartMeldInput: true
    });

    expect(updateAppSettings({ tileTheme: 'auto' }, storage)).toBe(true);
    expect(loadAppSettings(storage)).toEqual({
      theme: 'dark',
      tileTheme: 'auto',
      smartMeldInput: true
    });
  });

  it('I112: resolveTileTheme の 3×2 通りがすべて設計どおりに解決される', () => {
    expect(resolveTileTheme('auto', 'light')).toBe('light');
    expect(resolveTileTheme('auto', 'dark')).toBe('dark');
    expect(resolveTileTheme('light', 'light')).toBe('light');
    expect(resolveTileTheme('light', 'dark')).toBe('light');
    expect(resolveTileTheme('dark', 'light')).toBe('dark');
    expect(resolveTileTheme('dark', 'dark')).toBe('dark');
  });
});

describe('D4-1: 副露スマート入力の設定保存 (C23)', () => {
  it('D4-1-C23: smartMeldInput の既定値・欠落/不正値の復元・false の保存復元', () => {
    expect(restoreAppSettings(null).smartMeldInput).toBe(true);

    const missing = JSON.stringify({
      version: 1,
      settings: { theme: 'dark', tileTheme: 'dark' }
    });
    expect(restoreAppSettings(missing)).toEqual({
      theme: 'dark',
      tileTheme: 'dark',
      smartMeldInput: true
    });

    const invalid = JSON.stringify({
      version: 1,
      settings: { theme: 'dark', tileTheme: 'light', smartMeldInput: 'yes' }
    });
    expect(restoreAppSettings(invalid)).toEqual({
      theme: 'dark',
      tileTheme: 'light',
      smartMeldInput: true
    });

    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, val: string) => {
        memory.set(key, val);
      }
    };
    expect(updateAppSettings({ smartMeldInput: false }, storage)).toBe(true);
    expect(loadAppSettings(storage).smartMeldInput).toBe(false);
  });
});
