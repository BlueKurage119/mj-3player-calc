export type ThemePreference = 'auto' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export const THEME_PREFERENCES: readonly ThemePreference[] = [
  'auto',
  'light',
  'dark'
] as const;

export type TileThemePreference = 'auto' | 'light' | 'dark';
export type TileTheme = 'light' | 'dark';
export const TILE_THEME_PREFERENCES: readonly TileThemePreference[] = [
  'auto',
  'light',
  'dark'
] as const;

/** アプリ設定(ルールとは別)。v1 は theme と tileTheme を保持する */
export interface AppSettings {
  theme: ThemePreference;
  tileTheme: TileThemePreference;
}

export const DEFAULT_APP_SETTINGS: Readonly<AppSettings> = Object.freeze({
  theme: 'auto',
  tileTheme: 'light'
});

export const APP_SETTINGS_STORAGE_KEY = 'mj3calc.settings';
export const APP_SETTINGS_STORAGE_VERSION = 1;
export type AppSettingsStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function isThemePreference(v: unknown): v is ThemePreference {
  return (
    typeof v === 'string' &&
    (THEME_PREFERENCES as readonly string[]).includes(v)
  );
}

export function isTileThemePreference(v: unknown): v is TileThemePreference {
  return (
    typeof v === 'string' &&
    (TILE_THEME_PREFERENCES as readonly string[]).includes(v)
  );
}

/** 牌テーマの解決: 'auto' はアプリの解決済みテーマに従う */
export function resolveTileTheme(
  pref: TileThemePreference,
  app: ResolvedTheme
): TileTheme {
  if (pref === 'auto') {
    return app;
  }
  return pref;
}

export function serializeAppSettings(s: AppSettings): string {
  return JSON.stringify({
    version: APP_SETTINGS_STORAGE_VERSION,
    settings: {
      theme: s.theme,
      tileTheme: s.tileTheme
    }
  });
}

interface StoredAppSettings {
  version?: unknown;
  settings?: unknown;
}

interface StoredSettingsPayload {
  theme?: unknown;
  tileTheme?: unknown;
}

export function restoreAppSettings(raw: string | null): AppSettings {
  if (raw === null) {
    return { ...DEFAULT_APP_SETTINGS };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return { ...DEFAULT_APP_SETTINGS };
    }
    const stored = parsed as StoredAppSettings;
    if (stored.version !== APP_SETTINGS_STORAGE_VERSION) {
      return { ...DEFAULT_APP_SETTINGS };
    }
    const settings = stored.settings;
    if (
      typeof settings !== 'object' ||
      settings === null ||
      Array.isArray(settings)
    ) {
      return { ...DEFAULT_APP_SETTINGS };
    }
    const payload = settings as StoredSettingsPayload;
    const theme = isThemePreference(payload.theme)
      ? payload.theme
      : DEFAULT_APP_SETTINGS.theme;
    const tileTheme = isTileThemePreference(payload.tileTheme)
      ? payload.tileTheme
      : DEFAULT_APP_SETTINGS.tileTheme;
    return { theme, tileTheme };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

function getEffectiveStorage(
  storage?: AppSettingsStorage | null
): AppSettingsStorage | null {
  if (storage !== undefined) {
    return storage;
  }
  try {
    return typeof globalThis !== 'undefined'
      ? (globalThis.localStorage ?? null)
      : null;
  } catch {
    return null;
  }
}

export function loadAppSettings(
  storage?: AppSettingsStorage | null
): AppSettings {
  try {
    const target = getEffectiveStorage(storage);
    if (!target) {
      return { ...DEFAULT_APP_SETTINGS };
    }
    const raw = target.getItem(APP_SETTINGS_STORAGE_KEY);
    return restoreAppSettings(raw);
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function saveAppSettings(
  s: AppSettings,
  storage?: AppSettingsStorage | null
): boolean {
  try {
    const target = getEffectiveStorage(storage);
    if (!target) {
      return false;
    }
    target.setItem(APP_SETTINGS_STORAGE_KEY, serializeAppSettings(s));
    return true;
  } catch {
    return false;
  }
}

/** 保存済みの設定を読み、patch を重ねて保存する。保存の成否を返す */
export function updateAppSettings(
  patch: Partial<AppSettings>,
  storage?: AppSettingsStorage | null
): boolean {
  const current = loadAppSettings(storage);
  const next: AppSettings = {
    theme: patch.theme !== undefined ? patch.theme : current.theme,
    tileTheme:
      patch.tileTheme !== undefined ? patch.tileTheme : current.tileTheme
  };
  return saveAppSettings(next, storage);
}
